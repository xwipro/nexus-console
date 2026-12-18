package cn.nexus.server.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@TableName("ai_usage_daily")
public class AiUsageDaily {

    @TableId
    private LocalDate day;

    private BigDecimal tokens;

    private BigDecimal cost;
}