package cn.nexus.server.common;

import cn.nexus.server.domain.AuditEvent;
import cn.nexus.server.domain.OrgMember;
import cn.nexus.server.mapper.AuditEventMapper;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.time.LocalDateTime;
import java.util.Map;

/** 业务写操作留痕，审计页直接读这张表 */
@Component
public class AuditRecorder {

    private final AuditEventMapper auditEventMapper;
    private final CurrentMember currentMember;

    public AuditRecorder(AuditEventMapper auditEventMapper, CurrentMember currentMember) {
        this.auditEventMapper = auditEventMapper;
        this.currentMember = currentMember;
    }

    public void record(String action, String target, String category, String result, Map<String, String> extra) {
        OrgMember member = null;
        try {
            member = currentMember.peek();
        } catch (RuntimeException ignored) {
            // 记录日志不应该反过来阻断业务
        }

        AuditEvent event = new AuditEvent();
        event.setActor(member != null ? member.getName() : "系统");
        event.setEmail(member != null ? member.getEmail() : "system@nexus.cn");
        event.setAction(action);
        event.setTarget(target);
        event.setCategory(category);
        event.setResult(result);
        event.setIp(clientIp());
        event.setLocation("内网");
        event.setDevice(userAgent());
        event.setExtra(extra == null || extra.isEmpty() ? null : JsonText.write(extra));
        event.setCreatedAt(LocalDateTime.now());
        auditEventMapper.insert(event);
    }

    public void success(String action, String target, String category) {
        record(action, target, category, "success", null);
    }

    private String clientIp() {
        HttpServletRequest request = currentRequest();
        if (request == null) {
            return "—";
        }
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }

    private String userAgent() {
        HttpServletRequest request = currentRequest();
        String agent = request == null ? null : request.getHeader("User-Agent");
        if (agent == null || agent.isBlank()) {
            return "未知设备";
        }
        return agent.length() > 120 ? agent.substring(0, 120) : agent;
    }

    private HttpServletRequest currentRequest() {
        if (RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attributes) {
            return attributes.getRequest();
        }
        return null;
    }
}