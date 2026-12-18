package cn.nexus.server.ai;

import cn.nexus.server.common.AuditRecorder;
import cn.nexus.server.common.BusinessException;
import cn.nexus.server.common.CurrentMember;
import cn.nexus.server.common.Digest;
import cn.nexus.server.domain.AiModel;
import cn.nexus.server.domain.AiProvider;
import cn.nexus.server.domain.AiQuota;
import cn.nexus.server.domain.AiUsageDaily;
import cn.nexus.server.mapper.AiModelMapper;
import cn.nexus.server.mapper.AiProviderMapper;
import cn.nexus.server.mapper.AiQuotaMapper;
import cn.nexus.server.mapper.AiUsageDailyMapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

@Service
public class AiService {

    private static final Set<String> PROTOCOLS = Set.of("openai", "anthropic", "ark", "custom");
    private static final Pattern BASE_URL = Pattern.compile("^https?://.+");
    private static final Pattern MODEL_NAME = Pattern.compile("^[A-Za-z0-9._:\\-/]+$");
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final List<String> CUSTOM_TONES = List.of(
            "bg-[linear-gradient(160deg,#a78bfa,#6d28d9)]",
            "bg-[linear-gradient(160deg,#22d3ee,#0e7490)]",
            "bg-[linear-gradient(160deg,#f472b6,#9d174d)]",
            "bg-[linear-gradient(160deg,#facc15,#a16207)]");

    private final AiProviderMapper providerMapper;
    private final AiModelMapper modelMapper;
    private final AiQuotaMapper quotaMapper;
    private final AiUsageDailyMapper usageMapper;
    private final CurrentMember currentMember;
    private final AuditRecorder auditRecorder;

    public AiService(AiProviderMapper providerMapper, AiModelMapper modelMapper, AiQuotaMapper quotaMapper,
                     AiUsageDailyMapper usageMapper, CurrentMember currentMember, AuditRecorder auditRecorder) {
        this.providerMapper = providerMapper;
        this.modelMapper = modelMapper;
        this.quotaMapper = quotaMapper;
        this.usageMapper = usageMapper;
        this.currentMember = currentMember;
        this.auditRecorder = auditRecorder;
    }

    /* ------------------------------ 供应商 ------------------------------ */

    @Transactional(readOnly = true)
    public List<ProviderView> listProviders() {
        currentMember.require();
        return providerMapper.selectList(Wrappers.<AiProvider>lambdaQuery()
                        .last("order by case when id in ('pr_doubao','pr_openai','pr_anthropic','pr_deepseek')"
                                + " then 0 else 1 end, field(id,'pr_doubao','pr_openai','pr_anthropic','pr_deepseek'),"
                                + " created_at, id"))
                .stream()
                .map(ProviderView::from)
                .toList();
    }

    @Transactional
    public ProviderView createProvider(CreateProviderRequest request) {
        currentMember.requireAdmin();
        String name = trim(request.name());
        String protocol = trim(request.protocol());
        String baseUrl = trim(request.baseUrl());
        String secret = request.secret() == null ? "" : request.secret().trim();
        BigDecimal budget = request.monthlyBudget() == null ? BigDecimal.ZERO : request.monthlyBudget();

        if (name.isEmpty()) {
            throw new BusinessException("请输入供应商名称", "name");
        }
        if (name.length() > 16) {
            throw new BusinessException("名称不超过 16 个字符", "name");
        }
        if (!PROTOCOLS.contains(protocol)) {
            throw new BusinessException("协议类型不合法", "protocol");
        }
        if (!BASE_URL.matcher(baseUrl).matches() || baseUrl.length() > 255) {
            throw new BusinessException("Base URL 需以 http(s):// 开头", "baseUrl");
        }
        if (secret.length() < 12) {
            throw new BusinessException("密钥长度不足 12 位", "secret");
        }
        if (budget.signum() < 0) {
            throw new BusinessException("月预算不能为负数", "monthlyBudget");
        }
        Long duplicated = providerMapper.selectCount(Wrappers.<AiProvider>lambdaQuery()
                .apply("lower(name) = {0}", name.toLowerCase()));
        if (duplicated != null && duplicated > 0) {
            throw new BusinessException("已存在同名供应商", "name", HttpStatus.CONFLICT);
        }

        long count = providerMapper.selectCount(Wrappers.<AiProvider>lambdaQuery());
        AiProvider provider = new AiProvider();
        provider.setId("pr_" + randomSuffix());
        provider.setName(name);
        provider.setVendor(protocolLabel(protocol));
        provider.setProtocol(protocol);
        provider.setBaseUrl(baseUrl);
        provider.setSecretHash(Digest.sha256Hex(secret));
        provider.setKeyPrefix(secret.substring(0, Math.min(8, secret.length() - 4)));
        provider.setLast4(secret.substring(secret.length() - 4));
        provider.setInitial(name.length() >= 2 ? name.substring(0, 2).toUpperCase() : name.toUpperCase());
        provider.setTone(CUSTOM_TONES.get((int) (count % CUSTOM_TONES.size())));
        provider.setEnabled(true);
        provider.setMonthlySpend(BigDecimal.ZERO);
        provider.setMonthlyBudget(budget);
        provider.setCustom(true);
        provider.setCreatedAt(LocalDateTime.now());
        providerMapper.insert(provider);

        auditRecorder.record("新增模型供应商", name, "workspace", "success",
                Map.of("协议", protocol, "Base URL", baseUrl));
        return ProviderView.from(provider);
    }

    @Transactional
    public ProviderView setProviderEnabled(String id, boolean enabled) {
        currentMember.requireAdmin();
        AiProvider provider = requireProvider(id);

        AiProvider patch = new AiProvider();
        patch.setId(id);
        patch.setEnabled(enabled);
        providerMapper.updateById(patch);

        auditRecorder.record(enabled ? "启用模型供应商" : "停用模型供应商", provider.getName(), "workspace", "success", null);
        return ProviderView.from(providerMapper.selectById(id));
    }

    @Transactional
    public ProviderView updateProviderKey(String id, String secret) {
        currentMember.requireAdmin();
        AiProvider provider = requireProvider(id);
        String value = secret == null ? "" : secret.trim();
        if (value.length() < 12) {
            throw new BusinessException("密钥长度不足 12 位", "key");
        }

        AiProvider patch = new AiProvider();
        patch.setId(id);
        patch.setSecretHash(Digest.sha256Hex(value));
        patch.setKeyPrefix(value.substring(0, Math.min(8, value.length() - 4)));
        patch.setLast4(value.substring(value.length() - 4));
        providerMapper.updateById(patch);

        auditRecorder.success("轮换供应商密钥", provider.getName(), "security");
        return ProviderView.from(providerMapper.selectById(id));
    }

    @Transactional
    public void deleteProvider(String id) {
        currentMember.requireAdmin();
        AiProvider provider = requireProvider(id);
        modelMapper.delete(Wrappers.<AiModel>lambdaQuery().eq(AiModel::getProviderId, id));
        providerMapper.deleteById(id);
        auditRecorder.record("删除模型供应商", provider.getName(), "workspace", "success",
                Map.of("级联删除模型", "是"));
    }

    /* ------------------------------ 模型 ------------------------------ */

    @Transactional(readOnly = true)
    public List<ModelView> listModels() {
        currentMember.require();
        return modelMapper.selectList(Wrappers.<AiModel>lambdaQuery()
                        .last("order by case when custom = 1 then 1 else 0 end,"
                                + " field(id,'md_doubao_seed','md_doubao_flash','md_gpt_5','md_gpt_5_mini','md_claude','md_deepseek'), id"))
                .stream()
                .map(ModelView::from)
                .toList();
    }

    @Transactional
    public ModelView createModel(CreateModelRequest request) {
        currentMember.requireAdmin();
        String name = trim(request.name());
        String providerId = trim(request.providerId());
        Integer context = request.context();
        BigDecimal inputPrice = request.inputPrice();
        BigDecimal outputPrice = request.outputPrice();

        if (name.isEmpty()) {
            throw new BusinessException("请输入模型 ID", "name");
        }
        if (!MODEL_NAME.matcher(name).matches()) {
            throw new BusinessException("模型 ID 只能包含字母、数字与 . _ : - /", "name");
        }
        if (providerId.isEmpty()) {
            throw new BusinessException("请选择供应商", "providerId");
        }
        requireProvider(providerId);
        if (context == null || context < 1 || context > 2_000_000) {
            throw new BusinessException("上下文需在 1 – 2000000 之间", "context");
        }
        if (inputPrice == null || inputPrice.signum() < 0) {
            throw new BusinessException("输入单价不能为负数", "inputPrice");
        }
        if (outputPrice == null || outputPrice.signum() < 0) {
            throw new BusinessException("输出单价不能为负数", "outputPrice");
        }
        Long duplicated = modelMapper.selectCount(Wrappers.<AiModel>lambdaQuery()
                .apply("lower(name) = {0}", name.toLowerCase()));
        if (duplicated != null && duplicated > 0) {
            throw new BusinessException("该模型已存在", "name", HttpStatus.CONFLICT);
        }

        AiModel model = new AiModel();
        model.setId("md_" + randomSuffix());
        model.setName(name);
        model.setProviderId(providerId);
        model.setContext(context);
        model.setInputPrice(inputPrice);
        model.setOutputPrice(outputPrice);
        model.setEnabled(true);
        model.setCustom(true);
        modelMapper.insert(model);

        auditRecorder.success("新增模型", name, "workspace");
        return ModelView.from(model);
    }

    @Transactional
    public List<ModelView> setModelEnabled(String id, boolean enabled) {
        currentMember.requireAdmin();
        AiModel model = modelMapper.selectById(id);
        if (model == null) {
            throw new BusinessException("模型不存在", null, HttpStatus.NOT_FOUND);
        }

        AiModel patch = new AiModel();
        patch.setId(id);
        patch.setEnabled(enabled);
        modelMapper.updateById(patch);

        auditRecorder.record(enabled ? "启用模型" : "停用模型", model.getName(), "workspace", "success", null);
        return listModels();
    }

    @Transactional
    public void deleteModel(String id) {
        currentMember.requireAdmin();
        AiModel model = modelMapper.selectById(id);
        if (model == null) {
            throw new BusinessException("模型不存在", null, HttpStatus.NOT_FOUND);
        }
        modelMapper.deleteById(id);
        auditRecorder.success("删除模型", model.getName(), "workspace");
    }

    /* ------------------------------ 配额 ------------------------------ */

    @Transactional(readOnly = true)
    public QuotaView getQuota() {
        currentMember.require();
        return QuotaView.from(requireQuota());
    }

    @Transactional
    public QuotaView saveQuota(QuotaView request) {
        currentMember.requireAdmin();
        AiQuota current = requireQuota();

        int daily = request.dailyTokens();
        int member = request.memberTokens();
        int concurrency = request.concurrency();
        int alert = request.alertPercent();

        if (daily < 1 || daily > 10_000) {
            throw new BusinessException("每日上限需在 1 – 10000 万之间", "dailyTokens");
        }
        if (member < 0 || member > daily) {
            throw new BusinessException("单成员上限不能超过每日上限", "memberTokens");
        }
        if (concurrency < 1 || concurrency > 200) {
            throw new BusinessException("并发需在 1 – 200 之间", "concurrency");
        }
        if (alert < 10 || alert > 100) {
            throw new BusinessException("告警阈值需在 10 – 100 之间", "alertPercent");
        }

        AiQuota patch = new AiQuota();
        patch.setId(current.getId());
        patch.setDailyTokens(daily);
        patch.setMemberTokens(member);
        patch.setConcurrency(concurrency);
        patch.setAlertPercent(alert);
        patch.setConsoleTest(request.consoleTest());
        patch.setUpdatedAt(LocalDateTime.now());
        quotaMapper.updateById(patch);

        auditRecorder.record("更新模型配额", "每日 " + daily + " 万 token", "workspace", "success",
                Map.of("并发", String.valueOf(concurrency), "告警阈值", alert + "%"));
        return QuotaView.from(requireQuota());
    }

    /* ------------------------------ 用量 ------------------------------ */

    @Transactional(readOnly = true)
    public List<UsageView> usage(String range) {
        currentMember.require();
        int days = parseRange(range);
        LocalDate from = LocalDate.now().minusDays(days - 1L);
        return usageMapper.selectList(Wrappers.<AiUsageDaily>lambdaQuery()
                        .ge(AiUsageDaily::getDay, from)
                        .orderByAsc(AiUsageDaily::getDay))
                .stream()
                .map(point -> new UsageView(
                        point.getDay().getMonthValue() + "/" + point.getDay().getDayOfMonth(),
                        point.getTokens() == null ? 0d : point.getTokens().doubleValue(),
                        point.getCost() == null ? 0d : point.getCost().doubleValue()))
                .toList();
    }

    private int parseRange(String range) {
        if (range == null || range.isBlank()) {
            return 14;
        }
        String digits = range.replaceAll("[^0-9]", "");
        if (digits.isEmpty()) {
            return 14;
        }
        try {
            return Math.min(Math.max(Integer.parseInt(digits), 1), 90);
        } catch (NumberFormatException ex) {
            return 14;
        }
    }

    /* ------------------------------ 内部工具 ------------------------------ */

    private AiProvider requireProvider(String id) {
        AiProvider provider = providerMapper.selectById(id);
        if (provider == null) {
            throw new BusinessException("供应商不存在", "providerId", HttpStatus.NOT_FOUND);
        }
        return provider;
    }

    private AiQuota requireQuota() {
        AiQuota quota = quotaMapper.selectById(1);
        if (quota == null) {
            throw new BusinessException("模型配额未初始化", null, HttpStatus.INTERNAL_SERVER_ERROR);
        }
        return quota;
    }

    private String randomSuffix() {
        byte[] bytes = new byte[3];
        RANDOM.nextBytes(bytes);
        return HexFormat.of().formatHex(bytes);
    }

    private String trim(String value) {
        return value == null ? "" : value.trim();
    }

    private String protocolLabel(String protocol) {
        return switch (protocol) {
            case "openai" -> "OpenAI 兼容";
            case "anthropic" -> "Anthropic";
            case "ark" -> "火山方舟";
            default -> "自定义";
        };
    }

    public record CreateProviderRequest(String name, String protocol, String baseUrl, String secret,
                                       BigDecimal monthlyBudget) {
    }

    public record CreateModelRequest(String name, String providerId, Integer context, BigDecimal inputPrice,
                                     BigDecimal outputPrice) {
    }

    public record ProviderView(String id, String name, String vendor, String protocol, String baseUrl,
                               String initial, String tone, boolean enabled, String keyPrefix, String last4,
                               double monthlySpend, double monthlyBudget, boolean custom) {

        static ProviderView from(AiProvider provider) {
            return new ProviderView(
                    provider.getId(),
                    provider.getName(),
                    provider.getVendor(),
                    provider.getProtocol(),
                    provider.getBaseUrl(),
                    provider.getInitial(),
                    provider.getTone(),
                    Boolean.TRUE.equals(provider.getEnabled()),
                    provider.getKeyPrefix(),
                    provider.getLast4(),
                    provider.getMonthlySpend() == null ? 0d : provider.getMonthlySpend().doubleValue(),
                    provider.getMonthlyBudget() == null ? 0d : provider.getMonthlyBudget().doubleValue(),
                    Boolean.TRUE.equals(provider.getCustom()));
        }
    }

    public record ModelView(String id, String name, String providerId, int context, double inputPrice,
                            double outputPrice, boolean enabled, boolean custom) {

        static ModelView from(AiModel model) {
            return new ModelView(
                    model.getId(),
                    model.getName(),
                    model.getProviderId(),
                    model.getContext() == null ? 0 : model.getContext(),
                    model.getInputPrice() == null ? 0d : model.getInputPrice().doubleValue(),
                    model.getOutputPrice() == null ? 0d : model.getOutputPrice().doubleValue(),
                    Boolean.TRUE.equals(model.getEnabled()),
                    Boolean.TRUE.equals(model.getCustom()));
        }
    }

    public record QuotaView(int dailyTokens, int memberTokens, int concurrency, int alertPercent,
                            boolean consoleTest) {

        static QuotaView from(AiQuota quota) {
            return new QuotaView(quota.getDailyTokens(), quota.getMemberTokens(), quota.getConcurrency(),
                    quota.getAlertPercent(), Boolean.TRUE.equals(quota.getConsoleTest()));
        }
    }

    public record UsageView(String day, double tokens, double cost) {
    }
}