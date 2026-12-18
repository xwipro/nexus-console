package cn.nexus.server.domain;

import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.math.BigDecimal;

@Data
@TableName("ai_model")
public class AiModel {

    @TableId
    private String id;

    private String name;

    private String providerId;

    @TableField("context_size")
    private Integer context;

    private BigDecimal inputPrice;

    private BigDecimal outputPrice;

    private Boolean enabled;

    private Boolean custom;
}