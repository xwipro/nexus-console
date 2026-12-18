package cn.nexus.server.auth;

import cn.nexus.server.auth.dto.AuthUserResponse;
import cn.nexus.server.auth.dto.LoginRequest;
import cn.nexus.server.auth.dto.PasswordResetRequest;
import cn.nexus.server.auth.dto.RegisterRequest;
import cn.nexus.server.auth.dto.TokenResponse;
import cn.nexus.server.common.ApiResponse;
import cn.nexus.server.domain.SysUser;
import cn.nexus.server.security.JwtService;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final JwtService jwtService;
    private final RefreshTokenService refreshTokenService;

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<TokenResponse>> login(@Valid @RequestBody LoginRequest request,
                                                            HttpServletRequest servletRequest) {
        SysUser user = authService.login(request, clientIp(servletRequest));
        boolean remember = Boolean.TRUE.equals(request.remember());
        return issueTokens(user, remember, servletRequest);
    }

    @PostMapping("/register")
    public ApiResponse<AuthUserResponse> register(@Valid @RequestBody RegisterRequest request) {
        // 自助注册在 UI 上已关闭；开放时再决定是否直接发令牌
        SysUser user = authService.register(request);
        return ApiResponse.ok(AuthUserResponse.from(user));
    }

    /** 用 HttpOnly Cookie 里的刷新令牌换一对新令牌（旧刷新令牌立即作废） */
    @PostMapping("/refresh")
    public ResponseEntity<ApiResponse<TokenResponse>> refresh(HttpServletRequest servletRequest) {
        String raw = readRefreshCookie(servletRequest);
        RefreshTokenService.Issued rotated = refreshTokenService.rotate(
                raw, servletRequest.getHeader("User-Agent"), clientIp(servletRequest));

        String accessToken = jwtService.issueAccessToken(rotated.userId(), null);
        ResponseCookie cookie = refreshCookie(rotated.rawToken(), jwtService.properties().getRefreshTtl());

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookie.toString())
                .body(ApiResponse.ok(TokenResponse.bearer(accessToken, jwtService.accessTtlSeconds())));
    }

    @PostMapping("/password/reset")
    public ApiResponse<Void> requestPasswordReset(@Valid @RequestBody PasswordResetRequest request,
                                                  HttpServletRequest servletRequest) {
        authService.requestPasswordReset(request.email(), clientIp(servletRequest));
        return ApiResponse.ok();
    }

    @GetMapping("/me")
    public ApiResponse<AuthUserResponse> me() {
        return ApiResponse.ok(authService.currentUser());
    }

    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<Void>> logout(HttpServletRequest servletRequest) {
        refreshTokenService.revoke(readRefreshCookie(servletRequest));
        ResponseCookie cleared = refreshCookie("", Duration.ZERO);
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cleared.toString())
                .body(ApiResponse.ok());
    }

    private ResponseEntity<ApiResponse<TokenResponse>> issueTokens(SysUser user, boolean remember,
                                                                   HttpServletRequest servletRequest) {
        String accessToken = jwtService.issueAccessToken(user.getId(), user.getEmail());
        RefreshTokenService.Issued refresh = refreshTokenService.issue(
                user.getId(), servletRequest.getHeader("User-Agent"), clientIp(servletRequest));

        // 记住我：30 天持久 Cookie；否则会话 Cookie，关浏览器即失效
        Duration maxAge = remember ? jwtService.properties().getRefreshTtl() : null;
        ResponseCookie cookie = refreshCookie(refresh.rawToken(), maxAge);

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookie.toString())
                .body(ApiResponse.ok(TokenResponse.bearer(accessToken, jwtService.accessTtlSeconds())));
    }

    private ResponseCookie refreshCookie(String value, Duration maxAge) {
        ResponseCookie.ResponseCookieBuilder builder = ResponseCookie
                .from(jwtService.refreshCookieName(), value)
                .httpOnly(true)
                .secure(jwtService.cookieSecure())
                // 只发给认证接口，普通业务请求不带这个令牌
                .path("/api/auth")
                .sameSite("Lax");
        if (maxAge != null) {
            builder.maxAge(maxAge);
        }
        return builder.build();
    }

    private String readRefreshCookie(HttpServletRequest request) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) {
            return null;
        }
        for (Cookie cookie : cookies) {
            if (jwtService.refreshCookieName().equals(cookie.getName())) {
                return cookie.getValue();
            }
        }
        return null;
    }

    /** 开发期走 Vite 代理，remoteAddr 就是本机；上线在反代后面时按 X-Forwarded-For 取第一个 */
    private String clientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}