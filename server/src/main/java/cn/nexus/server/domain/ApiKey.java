package cn.nexus.server.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@TableName("api_key")
public class ApiKey {

    @TableId
    private String id;

    private String name;

    /** 展示用前缀，如 nx_live_8f21c4 */
    private String prefix;

    private String last4;

    /** 完整密钥的 SHA-256，明文只在创建时返回一次 */
    private String secretHash;

    /** read / write / admin */
    private String scope;

    private String owner;

    private LocalDateTime createdAt;

    private LocalDateTime lastUsedAt;

    private LocalDateTime expiresAt;

    private Integer revoked;
}