package cn.nexus.server.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@TableName("integration")
public class Integration {

    @TableId
    private String id;

    private String name;

    private String vendor;

    /** collab / notify / dev / storage */
    private String category;

    private Boolean connected;

    private Integer accounts;

    private LocalDateTime lastSyncAt;

    private String initial;

    private String tone;
}