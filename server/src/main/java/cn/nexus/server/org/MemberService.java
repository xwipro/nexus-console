package cn.nexus.server.org;

import cn.nexus.server.common.AuditRecorder;
import cn.nexus.server.common.BusinessException;
import cn.nexus.server.common.CurrentMember;
import cn.nexus.server.common.TimeText;
import cn.nexus.server.domain.OrgMember;
import cn.nexus.server.mapper.OrgMemberMapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

@Service
public class MemberService {

    private static final Set<String> ROLES = Set.of("owner", "admin", "member", "viewer");
    private static final Set<String> STATUSES = Set.of("active", "pending", "suspended");
    private static final Pattern EMAIL = Pattern.compile("^[\\w.+-]+@[\\w-]+(\\.[\\w-]+)+$");

    private final OrgMemberMapper memberMapper;
    private final CurrentMember currentMember;
    private final AuditRecorder auditRecorder;

    public MemberService(OrgMemberMapper memberMapper, CurrentMember currentMember, AuditRecorder auditRecorder) {
        this.memberMapper = memberMapper;
        this.currentMember = currentMember;
        this.auditRecorder = auditRecorder;
    }

    @Transactional(readOnly = true)
    public List<MemberView> list() {
        currentMember.require();
        return memberMapper.selectList(Wrappers.<OrgMember>lambdaQuery()
                        .eq(OrgMember::getDeleted, 0)
                        .orderByAsc(OrgMember::getId))
                .stream()
                .map(MemberView::from)
                .toList();
    }

    @Transactional
    public MemberView create(CreateRequest request) {
        currentMember.requireAdmin();
        String name = text(request.name());
        String email = text(request.email()).toLowerCase(Locale.ROOT);
        String role = text(request.role()).isEmpty() ? "member" : text(request.role());
        String department = text(request.department());

        if (name.isEmpty()) {
            // 邀请表单里姓名是可选项，缺省用邮箱前缀补上
            name = email.contains("@") ? email.substring(0, email.indexOf('@')) : email;
        }
        if (name.length() > 32) {
            throw new BusinessException("姓名不超过 32 个字符", "name");
        }
        if (!EMAIL.matcher(email).matches()) {
            throw new BusinessException("邮箱格式不正确", "email");
        }
        if (!ROLES.contains(role)) {
            throw new BusinessException("成员角色不合法", "role");
        }
        if (department.length() > 16) {
            throw new BusinessException("部门名称不超过 16 个字符", "department");
        }
        if (findByEmail(email) != null) {
            throw new BusinessException("该邮箱已存在成员", "email", HttpStatus.CONFLICT);
        }

        OrgMember member = new OrgMember();
        member.setName(name);
        member.setEmail(email);
        member.setRole(role);
        member.setDepartment(department);
        member.setStatus("pending");
        member.setJoinedAt(LocalDateTime.now());
        member.setDeleted(0);
        memberMapper.insert(member);

        auditRecorder.record("邀请成员", name + " · " + email, "member", "success",
                Map.of("角色", roleLabel(role), "部门", department.isEmpty() ? "未分配" : department));
        return MemberView.from(member);
    }

    @Transactional
    public MemberView update(String rawId, UpdateRequest request) {
        OrgMember operator = currentMember.requireAdmin();
        OrgMember member = findById(parseId(rawId));

        String role = request.role() == null ? null : text(request.role());
        String status = request.status() == null ? null : text(request.status());
        String name = request.name() == null ? null : text(request.name());
        String department = request.department() == null ? null : text(request.department());

        if (role != null && !ROLES.contains(role)) {
            throw new BusinessException("成员角色不合法", "role");
        }
        if (status != null && !STATUSES.contains(status)) {
            throw new BusinessException("成员状态不合法", "status");
        }
        if (name != null && (name.isEmpty() || name.length() > 32)) {
            throw new BusinessException("姓名需在 1 – 32 个字符之间", "name");
        }
        if (department != null && department.length() > 16) {
            throw new BusinessException("部门名称不超过 16 个字符", "department");
        }

        boolean self = member.getId().equals(operator.getId());
        if (self && role != null && !role.equals(member.getRole())) {
            throw new BusinessException("不能修改自己的角色", "role");
        }
        if (self && status != null && !"active".equals(status)) {
            throw new BusinessException("不能停用或移除自己的账号", "status");
        }
        if ("owner".equals(member.getRole()) && role != null && !"owner".equals(role) && ownerCount() <= 1) {
            throw new BusinessException("组织至少需要保留一名所有者", "role");
        }

        OrgMember patch = new OrgMember();
        patch.setId(member.getId());
        patch.setRole(role);
        patch.setStatus(status);
        patch.setName(name);
        patch.setDepartment(department);
        memberMapper.updateById(patch);

        OrgMember latest = findById(member.getId());
        auditRecorder.record("修改成员资料", latest.getName() + " · " + latest.getEmail(), "member", "success",
                Map.of("角色", roleLabel(latest.getRole()), "状态", statusLabel(latest.getStatus())));
        return MemberView.from(latest);
    }

    @Transactional
    public void remove(String rawId) {
        OrgMember operator = currentMember.requireAdmin();
        OrgMember member = findById(parseId(rawId));
        if (member.getId().equals(operator.getId())) {
            throw new BusinessException("不能移除自己", null, HttpStatus.CONFLICT);
        }
        if ("owner".equals(member.getRole()) && ownerCount() <= 1) {
            throw new BusinessException("组织至少需要保留一名所有者", null, HttpStatus.CONFLICT);
        }

        OrgMember patch = new OrgMember();
        patch.setId(member.getId());
        patch.setDeleted(1);
        memberMapper.updateById(patch);

        auditRecorder.success("移出成员", member.getName() + " · " + member.getEmail(), "member");
    }

    private OrgMember findById(Long id) {
        OrgMember member = memberMapper.selectById(id);
        if (member == null || Integer.valueOf(1).equals(member.getDeleted())) {
            throw new BusinessException("成员不存在或已移除", null, HttpStatus.NOT_FOUND);
        }
        return member;
    }

    private OrgMember findByEmail(String email) {
        return memberMapper.selectOne(Wrappers.<OrgMember>lambdaQuery()
                .eq(OrgMember::getEmail, email)
                .eq(OrgMember::getDeleted, 0)
                .last("limit 1"));
    }

    private long ownerCount() {
        return memberMapper.selectCount(Wrappers.<OrgMember>lambdaQuery()
                .eq(OrgMember::getRole, "owner")
                .eq(OrgMember::getDeleted, 0));
    }

    private Long parseId(String rawId) {
        String value = rawId == null ? "" : rawId.trim();
        if (value.startsWith("m_")) {
            value = value.substring(2);
        }
        try {
            return Long.parseLong(value);
        } catch (NumberFormatException ex) {
            throw new BusinessException("成员标识不合法", null, HttpStatus.BAD_REQUEST);
        }
    }

    private String text(String value) {
        return value == null ? "" : value.trim();
    }

    private String roleLabel(String role) {
        return switch (role) {
            case "owner" -> "所有者";
            case "admin" -> "管理员";
            case "viewer" -> "只读";
            default -> "成员";
        };
    }

    private String statusLabel(String status) {
        return switch (status) {
            case "pending" -> "待接受";
            case "suspended" -> "已停用";
            default -> "正常";
        };
    }

    public record CreateRequest(String name, String email, String role, String department) {
    }

    public record UpdateRequest(String name, String role, String department, String status) {
    }

    public record MemberView(String id, String name, String email, String role, String department,
                             String status, String lastActiveAt, String joinedAt) {

        static MemberView from(OrgMember member) {
            return new MemberView(
                    "m_" + String.format("%02d", member.getId()),
                    member.getName(),
                    member.getEmail(),
                    member.getRole(),
                    member.getDepartment(),
                    member.getStatus(),
                    TimeText.iso(member.getLastActiveAt()),
                    TimeText.iso(member.getJoinedAt()));
        }
    }
}