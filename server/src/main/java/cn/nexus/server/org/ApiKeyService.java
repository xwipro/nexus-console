package cn.nexus.server.org;

import cn.nexus.server.common.AuditRecorder;
import cn.nexus.server.common.BusinessException;
import cn.nexus.server.common.CurrentMember;
import cn.nexus.server.common.Digest;
import cn.nexus.server.common.TimeText;
import cn.nexus.server.domain.ApiKey;
import cn.nexus.server.mapper.ApiKeyMapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class ApiKeyService {

    private static final Set<String> SCOPES = Set.of("read", "write", "admin");
    private static final SecureRandom RANDOM = new SecureRandom();

    private final ApiKeyMapper apiKeyMapper;
    private final CurrentMember currentMember;
    private final AuditRecorder auditRecorder;

    public ApiKeyService(ApiKeyMapper apiKeyMapper, CurrentMember currentMember, AuditRecorder auditRecorder) {
        this.apiKeyMapper = apiKeyMapper;
        this.currentMember = currentMember;
        this.auditRecorder = auditRecorder;
    }

    @Transactional(readOnly = true)
    public List<KeyView> list() {
        currentMember.require();
        return apiKeyMapper.selectList(Wrappers.<ApiKey>lambdaQuery()
                        .eq(ApiKey::getRevoked, 0)
                        .orderByDesc(ApiKey::getCreatedAt))
                .stream()
                .map(KeyView::from)
                .toList();
    }

    @Transactional
    public CreatedKeyView create(CreateRequest request) {
        var operator = currentMember.requireAdmin();
        String name = request.name() == null ? "" : request.name().trim();
        String scope = request.scope() == null ? "" : request.scope().trim();
        Integer days = request.expiresInDays();

        if (name.isEmpty()) {
            throw new BusinessException("请输入密钥名称", "name");
        }
        if (name.length() > 32) {
            throw new BusinessException("名称不超过 32 个字符", "name");
        }
        if (!SCOPES.contains(scope)) {
            throw new BusinessException("权限范围不合法", "scope");
        }
        if (days != null && (days < 1 || days > 3650)) {
            throw new BusinessException("有效期需在 1 – 3650 天之间", "expiresInDays");
        }
        Long duplicated = apiKeyMapper.selectCount(Wrappers.<ApiKey>lambdaQuery()
                .eq(ApiKey::getName, name)
                .eq(ApiKey::getRevoked, 0));
        if (duplicated != null && duplicated > 0) {
            throw new BusinessException("已存在同名密钥", "name", HttpStatus.CONFLICT);
        }

        byte[] bytes = new byte[24];
        RANDOM.nextBytes(bytes);
        String body = HexFormat.of().formatHex(bytes);
        String secret = "nx_live_" + body;

        ApiKey key = new ApiKey();
        key.setId("key_" + body.substring(0, 6));
        key.setName(name);
        key.setPrefix("nx_live_" + body.substring(0, 6));
        key.setLast4(secret.substring(secret.length() - 4));
        key.setSecretHash(Digest.sha256Hex(secret));
        key.setScope(scope);
        key.setOwner(operator.getName());
        key.setCreatedAt(LocalDateTime.now());
        key.setExpiresAt(days == null ? null : LocalDateTime.now().plusDays(days));
        key.setRevoked(0);
        apiKeyMapper.insert(key);

        auditRecorder.record("创建 API 密钥", key.getId(), "security", "success",
                Map.of("权限范围", scope, "有效期", days == null ? "长期" : days + " 天"));
        return new CreatedKeyView(KeyView.from(key), secret);
    }

    @Transactional
    public void revoke(String id) {
        currentMember.requireAdmin();
        ApiKey key = apiKeyMapper.selectById(id);
        if (key == null || Integer.valueOf(1).equals(key.getRevoked())) {
            throw new BusinessException("密钥不存在或已吊销", null, HttpStatus.NOT_FOUND);
        }
        ApiKey patch = new ApiKey();
        patch.setId(id);
        patch.setRevoked(1);
        apiKeyMapper.updateById(patch);

        auditRecorder.success("吊销 API 密钥", key.getId(), "security");
    }

    public record CreateRequest(String name, String scope, Integer expiresInDays) {
    }

    public record KeyView(String id, String name, String prefix, String last4, String scope, String owner,
                          String createdAt, String lastUsedAt, String expiresAt) {

        static KeyView from(ApiKey key) {
            return new KeyView(key.getId(), key.getName(), key.getPrefix(), key.getLast4(), key.getScope(),
                    key.getOwner(), TimeText.iso(key.getCreatedAt()), TimeText.iso(key.getLastUsedAt()),
                    TimeText.iso(key.getExpiresAt()));
        }
    }

    /** secret 只在创建响应里出现一次，之后任何接口都不再返回 */
    public record CreatedKeyView(String id, String name, String prefix, String last4, String scope, String owner,
                                 String createdAt, String lastUsedAt, String expiresAt, String secret) {

        CreatedKeyView(KeyView view, String secret) {
            this(view.id(), view.name(), view.prefix(), view.last4(), view.scope(), view.owner(),
                    view.createdAt(), view.lastUsedAt(), view.expiresAt(), secret);
        }
    }
}