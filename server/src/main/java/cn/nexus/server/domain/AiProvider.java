package cn.nexus.server.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@TableName("ai_provider")
public class AiProvider {

    @TableId
    private String id;

    private String name;

    private String vendor;

    /** openai / anthropic / ark / custom */
    private String protocol;

    private String baseUrl;

    /** 密钥的 SHA-256，明文不落库 */
    private String secretHash;

    private String keyPrefix;

    private String last4;

    private String initial;

    private String tone;

    private Boolean enabled;

    private BigDecimal monthlySpend;

    private BigDecimal monthlyBudget;

    private Boolean custom;

    private LocalDateTime createdAt;
}