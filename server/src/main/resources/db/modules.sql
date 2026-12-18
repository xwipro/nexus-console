-- 业务模块表结构与演示数据（可重复执行）

USE nexus;

/* ------------------------------ 成员 ------------------------------ */
CREATE TABLE IF NOT EXISTS org_member
(
    id             BIGINT      NOT NULL AUTO_INCREMENT,
    user_id        BIGINT      NULL COMMENT '关联登录账号，未接受邀请时为空',
    name           VARCHAR(64) NOT NULL,
    email          VARCHAR(128) NOT NULL,
    role           VARCHAR(16) NOT NULL DEFAULT 'member' COMMENT 'owner/admin/member/viewer',
    department     VARCHAR(32) NOT NULL DEFAULT '',
    status         VARCHAR(16) NOT NULL DEFAULT 'pending' COMMENT 'active/pending/suspended',
    last_active_at DATETIME    NULL,
    joined_at      DATETIME    NOT NULL,
    deleted        TINYINT     NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    UNIQUE KEY uk_org_member_email (email)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT '组织成员';

/* ------------------------------ 权限策略 ------------------------------ */
CREATE TABLE IF NOT EXISTS org_policy
(
    role          VARCHAR(16) NOT NULL,
    permission_id VARCHAR(48) NOT NULL,
    enabled       TINYINT     NOT NULL DEFAULT 0,
    updated_at    DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (role, permission_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT '角色权限矩阵';

/* ------------------------------ 审计日志 ------------------------------ */
CREATE TABLE IF NOT EXISTS audit_event
(
    id         BIGINT       NOT NULL AUTO_INCREMENT,
    actor      VARCHAR(64)  NOT NULL,
    email      VARCHAR(128) NOT NULL,
    action     VARCHAR(64)  NOT NULL,
    target     VARCHAR(255) NULL,
    category   VARCHAR(16)  NOT NULL COMMENT 'auth/member/permission/workspace/security',
    result     VARCHAR(16)  NOT NULL COMMENT 'success/failed',
    ip         VARCHAR(64)  NOT NULL DEFAULT '—',
    location   VARCHAR(64)  NOT NULL DEFAULT '—',
    device     VARCHAR(128) NOT NULL DEFAULT '未知设备',
    extra      JSON         NULL,
    created_at DATETIME     NOT NULL,
    PRIMARY KEY (id),
    KEY idx_audit_created (created_at),
    KEY idx_audit_category (category)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT '审计事件';

/* ------------------------------ 集成 ------------------------------ */
CREATE TABLE IF NOT EXISTS integration
(
    id           VARCHAR(32)  NOT NULL,
    name         VARCHAR(64)  NOT NULL,
    vendor       VARCHAR(64)  NOT NULL,
    category     VARCHAR(16)  NOT NULL COMMENT 'collab/notify/dev/storage',
    connected    TINYINT      NOT NULL DEFAULT 0,
    accounts     INT          NOT NULL DEFAULT 0,
    last_sync_at DATETIME     NULL,
    initial      VARCHAR(8)   NOT NULL,
    tone         VARCHAR(160) NOT NULL DEFAULT '',
    PRIMARY KEY (id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT '第三方集成';

/* ------------------------------ API 密钥 ------------------------------ */
CREATE TABLE IF NOT EXISTS api_key
(
    id           VARCHAR(40)  NOT NULL,
    name         VARCHAR(64)  NOT NULL,
    prefix       VARCHAR(40)  NOT NULL,
    last4        VARCHAR(8)   NOT NULL,
    secret_hash  CHAR(64)     NOT NULL COMMENT '完整密钥的 SHA-256，明文只在创建时返回一次',
    scope        VARCHAR(16)  NOT NULL COMMENT 'read/write/admin',
    owner        VARCHAR(64)  NOT NULL,
    created_at   DATETIME     NOT NULL,
    last_used_at DATETIME     NULL,
    expires_at   DATETIME     NULL,
    revoked      TINYINT      NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    UNIQUE KEY uk_api_key_name (name)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT 'API 密钥';

/* ------------------------------ 消息中心 ------------------------------ */
CREATE TABLE IF NOT EXISTS message
(
    id         VARCHAR(48)  NOT NULL,
    kind       VARCHAR(16)  NOT NULL COMMENT 'system/approval/security/billing',
    title      VARCHAR(160) NOT NULL,
    body       JSON         NOT NULL,
    created_at DATETIME     NOT NULL,
    read_flag  TINYINT      NOT NULL DEFAULT 0,
    actor      VARCHAR(64)  NULL,
    link_label VARCHAR(64)  NULL,
    link_to    VARCHAR(128) NULL,
    deleted    TINYINT      NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    KEY idx_message_created (created_at)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT '站内消息';

/* ------------------------------ 工作空间设置 ------------------------------ */
CREATE TABLE IF NOT EXISTS workspace_setting
(
    id                    TINYINT      NOT NULL DEFAULT 1,
    name                  VARCHAR(64)  NOT NULL,
    slug                  VARCHAR(32)  NOT NULL,
    timezone              VARCHAR(48)  NOT NULL,
    locale                VARCHAR(16)  NOT NULL,
    region                VARCHAR(16)  NOT NULL,
    audit_retention       INT          NOT NULL DEFAULT 90,
    accent                VARCHAR(16)  NOT NULL DEFAULT 'indigo',
    sidebar_collapsed     TINYINT      NOT NULL DEFAULT 0,
    session_hours         INT          NOT NULL DEFAULT 24,
    require_2fa           TINYINT      NOT NULL DEFAULT 0,
    member_can_create_key TINYINT      NOT NULL DEFAULT 1,
    updated_at            DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT '工作空间设置';

/* ------------------------------ 模型服务 ------------------------------ */
CREATE TABLE IF NOT EXISTS ai_provider
(
    id             VARCHAR(32)  NOT NULL,
    name           VARCHAR(64)  NOT NULL,
    vendor         VARCHAR(64)  NOT NULL,
    protocol       VARCHAR(16)  NOT NULL COMMENT 'openai/anthropic/ark/custom',
    base_url       VARCHAR(255) NOT NULL,
    secret_hash    CHAR(64)     NOT NULL,
    key_prefix     VARCHAR(32)  NOT NULL,
    last4          VARCHAR(8)   NOT NULL,
    initial        VARCHAR(8)   NOT NULL,
    tone           VARCHAR(160) NOT NULL DEFAULT '',
    enabled        TINYINT      NOT NULL DEFAULT 1,
    monthly_spend  DECIMAL(12, 2) NOT NULL DEFAULT 0,
    monthly_budget DECIMAL(12, 2) NOT NULL DEFAULT 0,
    custom         TINYINT      NOT NULL DEFAULT 0,
    created_at     DATETIME     NOT NULL,
    PRIMARY KEY (id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT '模型供应商';

CREATE TABLE IF NOT EXISTS ai_model
(
    id           VARCHAR(48)  NOT NULL,
    name         VARCHAR(96)  NOT NULL,
    provider_id  VARCHAR(32)  NOT NULL,
    context_size INT          NOT NULL,
    input_price  DECIMAL(12, 4) NOT NULL DEFAULT 0,
    output_price DECIMAL(12, 4) NOT NULL DEFAULT 0,
    enabled      TINYINT      NOT NULL DEFAULT 1,
    custom       TINYINT      NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    UNIQUE KEY uk_ai_model_name (name),
    KEY idx_ai_model_provider (provider_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT '模型';

CREATE TABLE IF NOT EXISTS ai_quota
(
    id            TINYINT NOT NULL DEFAULT 1,
    daily_tokens  INT     NOT NULL,
    member_tokens INT     NOT NULL,
    concurrency   INT     NOT NULL,
    alert_percent INT     NOT NULL,
    console_test  TINYINT NOT NULL DEFAULT 1,
    updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT '模型服务配额';

CREATE TABLE IF NOT EXISTS ai_usage_daily
(
    day    DATE           NOT NULL,
    tokens DECIMAL(12, 2) NOT NULL,
    cost   DECIMAL(12, 2) NOT NULL,
    PRIMARY KEY (day)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT '模型每日用量';