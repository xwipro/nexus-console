package cn.nexus.server.org;

import cn.nexus.server.common.AuditRecorder;
import cn.nexus.server.common.BusinessException;
import cn.nexus.server.common.CurrentMember;
import cn.nexus.server.domain.WorkspaceSetting;
import cn.nexus.server.mapper.WorkspaceSettingMapper;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

@Service
public class WorkspaceService {

    private static final Set<String> REGIONS = Set.of("cn-sh", "cn-bj", "sg", "eu", "us");
    private static final Set<String> ACCENTS = Set.of("indigo", "cyan", "violet", "emerald", "amber");
    private static final Pattern SLUG = Pattern.compile("^[a-z0-9][a-z0-9-]{2,23}$");

    private final WorkspaceSettingMapper workspaceMapper;
    private final CurrentMember currentMember;
    private final AuditRecorder auditRecorder;

    public WorkspaceService(WorkspaceSettingMapper workspaceMapper, CurrentMember currentMember,
                            AuditRecorder auditRecorder) {
        this.workspaceMapper = workspaceMapper;
        this.currentMember = currentMember;
        this.auditRecorder = auditRecorder;
    }

    @Transactional(readOnly = true)
    public WorkspaceView get() {
        currentMember.require();
        return WorkspaceView.from(requireSetting());
    }

    @Transactional
    public WorkspaceView save(SaveRequest request) {
        currentMember.requireAdmin();
        WorkspaceSetting current = requireSetting();

        String name = trim(request.name());
        String slug = trim(request.slug()).toLowerCase();
        String timezone = trim(request.timezone());
        String locale = trim(request.locale());
        String region = trim(request.region());
        String accent = trim(request.accent());

        if (name.length() < 2 || name.length() > 32) {
            throw new BusinessException("工作空间名称需在 2 – 32 个字符之间", "name");
        }
        if (!SLUG.matcher(slug).matches()) {
            throw new BusinessException("标识只能包含小写字母、数字与连字符，长度 3 – 24", "slug");
        }
        if (timezone.isEmpty() || timezone.length() > 48) {
            throw new BusinessException("请选择有效的时区", "timezone");
        }
        if (locale.isEmpty() || locale.length() > 16) {
            throw new BusinessException("请选择有效的语言", "locale");
        }
        if (!REGIONS.contains(region)) {
            throw new BusinessException("数据驻留区域不合法", "region");
        }
        if (!ACCENTS.contains(accent)) {
            throw new BusinessException("主题色不合法", "accent");
        }
        int retention = request.auditRetention() == null ? current.getAuditRetention() : request.auditRetention();
        if (retention < 7 || retention > 3650) {
            throw new BusinessException("日志保留天数需在 7 – 3650 天之间", "auditRetention");
        }
        int sessionHours = request.sessionHours() == null ? current.getSessionHours() : request.sessionHours();
        if (sessionHours < 1 || sessionHours > 168) {
            throw new BusinessException("会话有效期需在 1 – 168 小时之间", "sessionHours");
        }

        WorkspaceSetting patch = new WorkspaceSetting();
        patch.setId(current.getId());
        patch.setName(name);
        patch.setSlug(slug);
        patch.setTimezone(timezone);
        patch.setLocale(locale);
        patch.setRegion(region);
        patch.setAuditRetention(retention);
        patch.setAccent(accent);
        patch.setSidebarCollapsed(Boolean.TRUE.equals(request.sidebarCollapsed()));
        patch.setSessionHours(sessionHours);
        patch.setRequire2fa(Boolean.TRUE.equals(request.require2fa()));
        patch.setMemberCanCreateKey(Boolean.TRUE.equals(request.memberCanCreateKeys()));
        patch.setUpdatedAt(LocalDateTime.now());
        workspaceMapper.updateById(patch);

        auditRecorder.record("更新工作空间设置", name, "workspace", "success",
                Map.of("区域", region, "会话有效期", sessionHours + " 小时",
                        "两步验证", Boolean.TRUE.equals(request.require2fa()) ? "强制" : "可选"));
        return WorkspaceView.from(requireSetting());
    }

    private WorkspaceSetting requireSetting() {
        WorkspaceSetting setting = workspaceMapper.selectById(1);
        if (setting == null) {
            throw new BusinessException("工作空间还未初始化", null, HttpStatus.INTERNAL_SERVER_ERROR);
        }
        return setting;
    }

    private String trim(String value) {
        return value == null ? "" : value.trim();
    }

    public record SaveRequest(String name, String slug, String timezone, String locale, String region,
                              Integer auditRetention, String accent, Boolean sidebarCollapsed,
                              Integer sessionHours, Boolean require2fa, Boolean memberCanCreateKeys) {
    }

    public record WorkspaceView(String name, String slug, String timezone, String locale, String region,
                                int auditRetention, String accent, boolean sidebarCollapsed, int sessionHours,
                                boolean require2fa, boolean memberCanCreateKeys) {

        static WorkspaceView from(WorkspaceSetting setting) {
            return new WorkspaceView(
                    setting.getName(),
                    setting.getSlug(),
                    setting.getTimezone(),
                    setting.getLocale(),
                    setting.getRegion(),
                    setting.getAuditRetention() == null ? 90 : setting.getAuditRetention(),
                    setting.getAccent(),
                    Boolean.TRUE.equals(setting.getSidebarCollapsed()),
                    setting.getSessionHours() == null ? 24 : setting.getSessionHours(),
                    Boolean.TRUE.equals(setting.getRequire2fa()),
                    Boolean.TRUE.equals(setting.getMemberCanCreateKey()));
        }
    }
}