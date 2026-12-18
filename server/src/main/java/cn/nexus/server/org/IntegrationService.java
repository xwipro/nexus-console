package cn.nexus.server.org;

import cn.nexus.server.common.AuditRecorder;
import cn.nexus.server.common.BusinessException;
import cn.nexus.server.common.CurrentMember;
import cn.nexus.server.common.TimeText;
import cn.nexus.server.domain.Integration;
import cn.nexus.server.mapper.IntegrationMapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Service
public class IntegrationService {

    private final IntegrationMapper integrationMapper;
    private final CurrentMember currentMember;
    private final AuditRecorder auditRecorder;

    public IntegrationService(IntegrationMapper integrationMapper, CurrentMember currentMember,
                              AuditRecorder auditRecorder) {
        this.integrationMapper = integrationMapper;
        this.currentMember = currentMember;
        this.auditRecorder = auditRecorder;
    }

    @Transactional(readOnly = true)
    public List<IntegrationView> list() {
        currentMember.require();
        return integrationMapper.selectList(Wrappers.<Integration>lambdaQuery()
                        .last("order by field(id,'int_lark','int_wecom','int_github','int_jira','int_oss','int_slack')"))
                .stream()
                .map(IntegrationView::from)
                .toList();
    }

    @Transactional
    public IntegrationView setConnected(String id, boolean connected) {
        currentMember.requireAdmin();
        Integration integration = integrationMapper.selectById(id);
        if (integration == null) {
            throw new BusinessException("集成不存在", null, HttpStatus.NOT_FOUND);
        }

        Integration patch = new Integration();
        patch.setId(id);
        patch.setConnected(connected);
        if (connected) {
            patch.setLastSyncAt(LocalDateTime.now());
            patch.setAccounts(integration.getAccounts() != null && integration.getAccounts() > 0
                    ? integration.getAccounts() : 1);
        } else {
            patch.setLastSyncAt(null);
        }
        integrationMapper.updateById(patch);
        // updateById 默认忽略 null，断开连接时单独清空同步时间
        if (!connected) {
            integrationMapper.update(null, Wrappers.<Integration>lambdaUpdate()
                    .eq(Integration::getId, id)
                    .set(Integration::getLastSyncAt, null));
        }

        Integration latest = integrationMapper.selectById(id);
        auditRecorder.record(connected ? "启用集成" : "停用集成", integration.getName(), "workspace", "success",
                Map.of("集成类型", integration.getCategory()));
        return IntegrationView.from(latest);
    }

    public record IntegrationView(String id, String name, String vendor, String category, boolean connected,
                                 int accounts, String lastSyncAt, String initial, String tone) {

        static IntegrationView from(Integration integration) {
            return new IntegrationView(
                    integration.getId(),
                    integration.getName(),
                    integration.getVendor(),
                    integration.getCategory(),
                    Boolean.TRUE.equals(integration.getConnected()),
                    integration.getAccounts() == null ? 0 : integration.getAccounts(),
                    TimeText.iso(integration.getLastSyncAt()),
                    integration.getInitial(),
                    integration.getTone());
        }
    }
}