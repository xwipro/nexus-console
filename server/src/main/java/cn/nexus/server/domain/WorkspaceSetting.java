package cn.nexus.server.domain;

import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@TableName("workspace_setting")
public class WorkspaceSetting {

    @TableId
    private Integer id;

    private String name;

    private String slug;

    private String timezone;

    private String locale;

    /** cn-sh / cn-bj / sg / eu / us */
    private String region;

    private Integer auditRetention;

    /** indigo / cyan / violet / emerald / amber */
    private String accent;

    private Boolean sidebarCollapsed;

    private Integer sessionHours;

    @TableField("require_2fa")
    private Boolean require2fa;

    private Boolean memberCanCreateKey;

    private LocalDateTime updatedAt;
}