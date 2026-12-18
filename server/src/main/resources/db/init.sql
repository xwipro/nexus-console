-- Nexus 控制台后端初始化脚本
-- 只管结构，演示账号由 DataSeeder 启动时写入（密码走 BCrypt，不在 SQL 里硬编码哈希）

CREATE DATABASE IF NOT EXISTS nexus
    DEFAULT CHARACTER SET utf8mb4
    COLLATE utf8mb4_general_ci;

USE nexus;

CREATE TABLE IF NOT EXISTS sys_user
(
    id            BIGINT       NOT NULL AUTO_INCREMENT COMMENT '主键',
    name          VARCHAR(64)  NOT NULL COMMENT '姓名',
    email         VARCHAR(128) NOT NULL COMMENT '登录邮箱',
    password_hash VARCHAR(255) NOT NULL COMMENT '口令哈希（Argon2id，兼容历史 BCrypt）',
    company       VARCHAR(128) NOT NULL DEFAULT '未命名组织' COMMENT '所属组织',
    role          VARCHAR(32)  NOT NULL DEFAULT '成员' COMMENT '角色',
    status        TINYINT      NOT NULL DEFAULT 1 COMMENT '1 正常，0 停用',
    created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_sys_user_email (email)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4 COMMENT '控制台用户';

-- 刷新令牌：只存 SHA-256 摘要；同一登录会话的轮换链共用一个 family_id
CREATE TABLE IF NOT EXISTS auth_refresh_token
(
    id          BIGINT      NOT NULL AUTO_INCREMENT,
    user_id     BIGINT      NOT NULL COMMENT '所属用户',
    token_hash  CHAR(64)    NOT NULL COMMENT '令牌 SHA-256',
    family_id   CHAR(36)    NOT NULL COMMENT '一次登录会话的标识',
    expires_at  DATETIME    NOT NULL,
    revoked_at  DATETIME    NULL COMMENT '吊销时间',
    replaced_by CHAR(64)    NULL COMMENT '轮换后的新令牌摘要，非空即表示已被使用过',
    created_at  DATETIME    NOT NULL,
    user_agent  VARCHAR(255) NULL,
    ip          VARCHAR(64) NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_refresh_hash (token_hash),
    KEY idx_refresh_user (user_id),
    KEY idx_refresh_family (family_id)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4 COMMENT '刷新令牌';