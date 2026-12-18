package cn.nexus.server.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@TableName("ai_quota")
public class AiQuota {

    @TableId
    private Integer id;

    /** 单位：万 token */
    private Integer dailyTokens;

    private Integer memberTokens;

    private Integer concurrency;

    private Integer alertPercent;

    private Boolean consoleTest;

    private LocalDateTime updatedAt;
}