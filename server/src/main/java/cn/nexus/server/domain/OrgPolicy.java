package cn.nexus.server.domain;

import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@TableName("org_policy")
public class OrgPolicy {

    private String role;

    private String permissionId;

    private Integer enabled;

    private LocalDateTime updatedAt;
}