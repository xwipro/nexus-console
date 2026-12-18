package cn.nexus.server.domain;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * 刷新令牌（服务端只存 SHA-256 摘要，泄露库也拿不到可用 token）。
 * family_id 标识「一次登录会话」，同一会话的轮换链共用一个 family。
 */
@Data
@TableName("auth_refresh_token")
public class AuthRefreshToken {

    @TableId(type = IdType.AUTO)
    private Long id;

    private Long userId;

    private String tokenHash;

    private String familyId;

    private LocalDateTime expiresAt;

    private LocalDateTime revokedAt;

    /** 轮换后的新令牌摘要，用于识别「已被用过」的旧令牌 */
    private String replacedBy;

    private LocalDateTime createdAt;

    private String userAgent;

    private String ip;
}