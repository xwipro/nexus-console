package cn.nexus.server.domain;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@TableName("audit_event")
public class AuditEvent {

    @TableId(type = IdType.AUTO)
    private Long id;

    private String actor;

    private String email;

    private String action;

    private String target;

    private String category;

    private String result;

    private String ip;

    private String location;

    private String device;

    /** JSON 文本，形如 {"原因":"密码错误"} */
    private String extra;

    private LocalDateTime createdAt;
}