package cn.nexus.server.auth;

import cn.nexus.server.auth.dto.AuthUserResponse;
import cn.nexus.server.auth.dto.LoginRequest;
import cn.nexus.server.auth.dto.RegisterRequest;
import cn.nexus.server.common.BusinessException;
import cn.nexus.server.domain.SysUser;
import cn.nexus.server.mapper.SysUserMapper;
import cn.nexus.server.security.LoginThrottle;
import cn.nexus.server.security.PasswordPolicy;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Locale;

@Slf4j
@Service
public class AuthService {

    private final SysUserMapper userMapper;
    private final PasswordEncoder passwordEncoder;
    private final LoginThrottle loginThrottle;

    /**
     * 用户不存在时也跑一次真实的口令校验，避免用响应时间判断邮箱是否注册。
     * 内容无关紧要，启动时算一次即可。
     */
    private final String dummyHash;

    public AuthService(SysUserMapper userMapper, PasswordEncoder passwordEncoder, LoginThrottle loginThrottle) {
        this.userMapper = userMapper;
        this.passwordEncoder = passwordEncoder;
        this.loginThrottle = loginThrottle;
        this.dummyHash = passwordEncoder.encode("nexus-dummy-password-for-timing");
    }

    @Transactional
    public SysUser login(LoginRequest request, String clientIp) {
        String email = normalize(request.email());
        loginThrottle.assertLoginAllowed(email, clientIp);

        SysUser user = findByEmail(email);
        if (user == null) {
            passwordEncoder.matches(request.password(), dummyHash);
            loginThrottle.onLoginFailure(email, clientIp);
            throw invalidCredentials();
        }
        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            loginThrottle.onLoginFailure(email, clientIp);
            throw invalidCredentials();
        }
        if (!Integer.valueOf(1).equals(user.getStatus())) {
            throw new BusinessException("该账号已被停用，请联系管理员", null, HttpStatus.FORBIDDEN);
        }
        loginThrottle.onLoginSuccess(email, clientIp);

        // 旧 BCrypt 哈希在登录时静默升级为 Argon2id
        if (passwordEncoder.upgradeEncoding(user.getPasswordHash())) {
            SysUser upgrade = new SysUser();
            upgrade.setId(user.getId());
            upgrade.setPasswordHash(passwordEncoder.encode(request.password()));
            upgrade.setUpdatedAt(LocalDateTime.now());
            userMapper.updateById(upgrade);
            user.setPasswordHash(upgrade.getPasswordHash());
        }
        return user;
    }

    /** 账号不存在与口令错误返回同一句话，不给枚举留口子 */
    private BusinessException invalidCredentials() {
        return new BusinessException("邮箱或密码不正确", "password");
    }

    @Transactional
    public SysUser register(RegisterRequest request) {
        String email = normalize(request.email());
        PasswordPolicy.validate(request.password(), email);
        if (findByEmail(email) != null) {
            throw new BusinessException("该邮箱已被注册，可直接登录", "email");
        }

        SysUser user = new SysUser();
        user.setName(request.name().trim());
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setCompany(request.company() == null || request.company().isBlank()
                ? "未命名组织"
                : request.company().trim());
        user.setRole("成员");
        user.setStatus(1);
        LocalDateTime now = LocalDateTime.now();
        user.setCreatedAt(now);
        user.setUpdatedAt(now);
        userMapper.insert(user);
        return user;
    }

    /** 无论邮箱是否存在都返回成功，避免被用来枚举账号；按 IP 限频，避免被当成发信机 */
    public void requestPasswordReset(String email, String clientIp) {
        loginThrottle.assertResetAllowed(clientIp);
        SysUser user = findByEmail(normalize(email));
        if (user != null) {
            log.info("收到密码重置请求：userId={}", user.getId());
        }
    }

    @Transactional(readOnly = true)
    public AuthUserResponse currentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof SysUser user)) {
            throw BusinessException.unauthorized("登录已过期，请重新登录");
        }
        SysUser latest = userMapper.selectById(user.getId());
        if (latest == null) {
            throw BusinessException.unauthorized("账号不存在");
        }
        return AuthUserResponse.from(latest);
    }

    private SysUser findByEmail(String email) {
        return userMapper.selectOne(Wrappers.<SysUser>lambdaQuery()
                .eq(SysUser::getEmail, email)
                .last("limit 1"));
    }

    private String normalize(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }
}