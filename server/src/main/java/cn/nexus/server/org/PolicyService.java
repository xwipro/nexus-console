package cn.nexus.server.org;

import cn.nexus.server.common.AuditRecorder;
import cn.nexus.server.common.BusinessException;
import cn.nexus.server.common.CurrentMember;
import cn.nexus.server.domain.OrgPolicy;
import cn.nexus.server.mapper.OrgPolicyMapper;
import com.baomidou.mybatisplus.core.conditions.query.QueryWrapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class PolicyService {

    /** 与前端权限矩阵一一对应，服务端只认这 11 个键 */
    public static final List<String> PERMISSIONS = List.of(
            "member.view", "member.invite", "member.role", "member.remove",
            "workspace.view", "workspace.edit", "workspace.billing", "workspace.delete",
            "security.policy", "security.audit", "security.apikey");

    public static final List<String> ROLES = List.of("owner", "admin", "member", "viewer");

    private final OrgPolicyMapper policyMapper;
    private final CurrentMember currentMember;
    private final AuditRecorder auditRecorder;

    public PolicyService(OrgPolicyMapper policyMapper, CurrentMember currentMember, AuditRecorder auditRecorder) {
        this.policyMapper = policyMapper;
        this.currentMember = currentMember;
        this.auditRecorder = auditRecorder;
    }

    @Transactional(readOnly = true)
    public Map<String, Map<String, Boolean>> get() {
        currentMember.require();
        Map<String, Map<String, Boolean>> matrix = new LinkedHashMap<>();
        ROLES.forEach(role -> {
            Map<String, Boolean> row = new LinkedHashMap<>();
            PERMISSIONS.forEach(permission -> row.put(permission, false));
            matrix.put(role, row);
        });

        for (OrgPolicy policy : policyMapper.selectList(null)) {
            Map<String, Boolean> row = matrix.get(policy.getRole());
            if (row != null && row.containsKey(policy.getPermissionId())) {
                row.put(policy.getPermissionId(), Integer.valueOf(1).equals(policy.getEnabled()));
            }
        }
        // 所有者始终拥有全部权限，不受矩阵存储影响
        matrix.get("owner").replaceAll((key, value) -> true);
        return matrix;
    }

    @Transactional
    public Map<String, Map<String, Boolean>> save(Map<String, Map<String, Boolean>> input) {
        currentMember.requireAdmin();
        if (input == null || input.isEmpty()) {
            throw new BusinessException("权限矩阵不能为空");
        }
        for (String role : input.keySet()) {
            if (!ROLES.contains(role)) {
                throw new BusinessException("未知角色：" + role, "role");
            }
        }

        List<OrgPolicy> rows = new ArrayList<>();
        LocalDateTime now = LocalDateTime.now();
        for (String role : ROLES) {
            Map<String, Boolean> row = input.getOrDefault(role, Map.of());
            for (String permission : PERMISSIONS) {
                boolean enabled = "owner".equals(role) || Boolean.TRUE.equals(row.get(permission));
                if (!enabled) {
                    continue;
                }
                OrgPolicy policy = new OrgPolicy();
                policy.setRole(role);
                policy.setPermissionId(permission);
                policy.setEnabled(1);
                policy.setUpdatedAt(now);
                rows.add(policy);
            }
        }

        policyMapper.delete(new QueryWrapper<>());
        rows.forEach(policyMapper::insert);

        long enabledCount = rows.size();
        auditRecorder.record("更新权限策略", "共 " + enabledCount + " 项权限开启", "permission", "success",
                Map.of("角色数", String.valueOf(ROLES.size()), "权限项", String.valueOf(PERMISSIONS.size())));
        return get();
    }
}