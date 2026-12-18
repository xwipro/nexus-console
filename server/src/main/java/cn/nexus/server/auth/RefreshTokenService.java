package cn.nexus.server.auth;

import cn.nexus.server.common.BusinessException;
import cn.nexus.server.domain.AuthRefreshToken;
import cn.nexus.server.mapper.AuthRefreshTokenMapper;
import cn.nexus.server.security.JwtProperties;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.UUID;

/**
 * 刷新令牌：不透明随机串（不是 JWT），服务端只存 SHA-256 摘要。
 *
 * 每次刷新都轮换：旧令牌立即作废并记录 replaced_by。
 * 如果旧令牌再次出现（说明被复制/重放），把整个 family 全部吊销，强制重新登录。
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class RefreshTokenService {

    private static final SecureRandom RANDOM = new SecureRandom();

    private final AuthRefreshTokenMapper tokenMapper;
    private final JwtProperties jwtProperties;

    /** 登录时开启一次新的登录会话 */
    @Transactional
    public Issued issue(Long userId, String userAgent, String ip) {
        return issueInFamily(userId, UUID.randomUUID().toString(), userAgent, ip);
    }

    @Transactional
    public Issued rotate(String rawToken, String userAgent, String ip) {
        if (rawToken == null || rawToken.isBlank()) {
            throw invalid();
        }
        String hash = sha256(rawToken);
        AuthRefreshToken current = tokenMapper.selectOne(Wrappers.<AuthRefreshToken>lambdaQuery()
                .eq(AuthRefreshToken::getTokenHash, hash)
                .last("limit 1"));

        if (current == null) {
            throw invalid();
        }
        // 被轮换过/已吊销的令牌再次出现 → 判定为令牌泄露，整条会话链作废
        if (current.getRevokedAt() != null || current.getReplacedBy() != null) {
            log.warn("检测到刷新令牌重放：userId={}, family={}, ip={}", current.getUserId(), current.getFamilyId(), ip);
            revokeFamily(current.getFamilyId());
            throw invalid();
        }
        if (current.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw invalid();
        }

        Issued next = issueInFamily(current.getUserId(), current.getFamilyId(), userAgent, ip);

        AuthRefreshToken used = new AuthRefreshToken();
        used.setId(current.getId());
        used.setRevokedAt(LocalDateTime.now());
        used.setReplacedBy(sha256(next.rawToken()));
        tokenMapper.updateById(used);

        return next;
    }

    /** 退出登录：只作废当前这条会话链，其他设备的登录不受影响 */
    @Transactional
    public void revoke(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            return;
        }
        AuthRefreshToken current = tokenMapper.selectOne(Wrappers.<AuthRefreshToken>lambdaQuery()
                .eq(AuthRefreshToken::getTokenHash, sha256(rawToken))
                .last("limit 1"));
        if (current != null) {
            revokeFamily(current.getFamilyId());
        }
    }

    @Transactional
    public void revokeAll(Long userId) {
        AuthRefreshToken patch = new AuthRefreshToken();
        patch.setRevokedAt(LocalDateTime.now());
        tokenMapper.update(patch, Wrappers.<AuthRefreshToken>lambdaUpdate()
                .eq(AuthRefreshToken::getUserId, userId)
                .isNull(AuthRefreshToken::getRevokedAt));
    }

    private Issued issueInFamily(Long userId, String familyId, String userAgent, String ip) {
        String raw = randomToken();
        AuthRefreshToken token = new AuthRefreshToken();
        token.setUserId(userId);
        token.setFamilyId(familyId);
        token.setTokenHash(sha256(raw));
        token.setCreatedAt(LocalDateTime.now());
        token.setExpiresAt(LocalDateTime.now().plus(jwtProperties.getRefreshTtl()));
        token.setUserAgent(truncate(userAgent, 255));
        token.setIp(truncate(ip, 64));
        tokenMapper.insert(token);
        return new Issued(raw, userId, jwtProperties.getRefreshTtl().toSeconds());
    }

    private void revokeFamily(String familyId) {
        AuthRefreshToken patch = new AuthRefreshToken();
        patch.setRevokedAt(LocalDateTime.now());
        tokenMapper.update(patch, Wrappers.<AuthRefreshToken>lambdaUpdate()
                .eq(AuthRefreshToken::getFamilyId, familyId)
                .isNull(AuthRefreshToken::getRevokedAt));
    }

    private BusinessException invalid() {
        return new BusinessException("登录状态已失效，请重新登录", null, HttpStatus.UNAUTHORIZED);
    }

    private String randomToken() {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    public static String sha256(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 不可用", ex);
        }
    }

    private String truncate(String value, int max) {
        if (value == null) {
            return null;
        }
        return value.length() <= max ? value : value.substring(0, max);
    }

    public record Issued(String rawToken, Long userId, long expiresInSeconds) {
    }
}