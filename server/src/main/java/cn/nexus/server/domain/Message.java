package cn.nexus.server.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@TableName("message")
public class Message {

    @TableId
    private String id;

    /** system / approval / security / billing */
    private String kind;

    private String title;

    /** JSON 数组文本 */
    private String body;

    private LocalDateTime createdAt;

    private Boolean readFlag;

    private String actor;

    private String linkLabel;

    private String linkTo;

    private Integer deleted;
}