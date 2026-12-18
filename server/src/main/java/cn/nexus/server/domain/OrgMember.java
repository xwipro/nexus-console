package cn.nexus.server.domain;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@TableName("org_member")
public class OrgMember {

    @TableId(type = IdType.AUTO)
    private Long id;

    /** 关联登录账号，未接受邀请时为空 */
    private Long userId;

    private String name;

    private String email;

    /** owner / admin / member / viewer */
    private String role;

    private String department;

    /** active / pending / suspended */
    private String status;

    private LocalDateTime lastActiveAt;

    private LocalDateTime joinedAt;

    /** 1 已删除 */
    private Integer deleted;
}