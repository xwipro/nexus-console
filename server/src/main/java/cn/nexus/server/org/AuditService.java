package cn.nexus.server.org;

import cn.nexus.server.common.CurrentMember;
import cn.nexus.server.common.JsonText;
import cn.nexus.server.common.TimeText;
import cn.nexus.server.domain.AuditEvent;
import cn.nexus.server.mapper.AuditEventMapper;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

@Service
public class AuditService {

    private final AuditEventMapper auditEventMapper;
    private final CurrentMember currentMember;

    public AuditService(AuditEventMapper auditEventMapper, CurrentMember currentMember) {
        this.auditEventMapper = auditEventMapper;
        this.currentMember = currentMember;
    }

    @Transactional(readOnly = true)
    public List<AuditView> list(String category, String result, String keyword, Integer limit) {
        currentMember.require();

        LambdaQueryWrapper<AuditEvent> query = Wrappers.<AuditEvent>lambdaQuery()
                .eq(notBlank(category), AuditEvent::getCategory, category)
                .eq(notBlank(result), AuditEvent::getResult, result)
                .and(notBlank(keyword), wrapper -> wrapper
                        .like(AuditEvent::getActor, keyword)
                        .or().like(AuditEvent::getAction, keyword)
                        .or().like(AuditEvent::getTarget, keyword)
                        .or().like(AuditEvent::getEmail, keyword))
                .orderByDesc(AuditEvent::getCreatedAt)
                .orderByDesc(AuditEvent::getId)
                .last("limit " + pageSize(limit));

        return auditEventMapper.selectList(query).stream().map(AuditView::from).toList();
    }

    private int pageSize(Integer limit) {
        if (limit == null || limit < 1) {
            return 200;
        }
        return Math.min(limit, 500);
    }

    private boolean notBlank(String value) {
        return value != null && !value.isBlank();
    }

    public record AuditView(String id, String actor, String email, String action, String target,
                            String category, String result, String ip, String location, String device,
                            String createdAt, Map<String, String> extra) {

        static AuditView from(AuditEvent event) {
            Map<String, String> extra = JsonText.toStringMap(event.getExtra());
            return new AuditView(
                    "a_" + event.getId(),
                    event.getActor(),
                    event.getEmail(),
                    event.getAction(),
                    event.getTarget(),
                    event.getCategory(),
                    event.getResult(),
                    event.getIp(),
                    event.getLocation(),
                    event.getDevice(),
                    TimeText.iso(event.getCreatedAt()),
                    extra.isEmpty() ? null : extra);
        }
    }
}