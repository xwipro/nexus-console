package cn.nexus.server.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.UUID;

/**
 * 访问令牌：短期 JWT，只放在 Authorization 头里（不再写 Cookie，避免被 CSRF 借道）。
 * 长时间的身份凭据交给 RefreshTokenService 的不透明令牌。
 */
@Component
public class JwtService {

    private final JwtProperties properties;
    private final SecretKey key;

    public JwtService(JwtProperties properties) {
        this.properties = properties;
        byte[] raw = properties.getSecret().getBytes(StandardCharsets.UTF_8);
        if (raw.length < 32) {
            throw new IllegalStateException("nexus.jwt.secret 至少需要 32 字节");
        }
        this.key = Keys.hmacShaKeyFor(raw);
    }

    public String issueAccessToken(Long userId, String email) {
        Instant now = Instant.now();
        Instant expiry = now.plus(properties.getAccessTtl());
        return Jwts.builder()
                .subject(String.valueOf(userId))
                .id(UUID.randomUUID().toString())
                .claim("email", email)
                .claim("typ", "access")
                .issuedAt(Date.from(now))
                .expiration(Date.from(expiry))
                .signWith(key)
                .compact();
    }

    /** 解析失败（过期、篡改、类型不对）一律返回 null，由过滤器当作未登录处理 */
    public Long parseAccessToken(String token) {
        try {
            Claims claims = Jwts.parser()
                    .verifyWith(key)
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();
            if (!"access".equals(claims.get("typ", String.class))) {
                return null;
            }
            return Long.valueOf(claims.getSubject());
        } catch (Exception ex) {
            return null;
        }
    }

    public long accessTtlSeconds() {
        return properties.getAccessTtl().toSeconds();
    }

    public String refreshCookieName() {
        return properties.getRefreshCookieName();
    }

    public boolean cookieSecure() {
        return properties.isCookieSecure();
    }

    public JwtProperties properties() {
        return properties;
    }
}