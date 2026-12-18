-- 演示数据（可重复执行）
USE nexus;

INSERT IGNORE INTO org_member (id, user_id, name, email, role, department, status, last_active_at, joined_at) VALUES
 (1, 1, '林澈', 'demo@nexus.cn', 'owner', '产品', 'active', NOW(), DATE_SUB(NOW(), INTERVAL 420 DAY)),
 (2, NULL, '周予安', 'zhou@nexus.cn', 'admin', '运营', 'active', DATE_SUB(NOW(), INTERVAL 12 MINUTE), DATE_SUB(NOW(), INTERVAL 365 DAY)),
 (3, NULL, '沈知远', 'shen@nexus.cn', 'member', '财务', 'active', DATE_SUB(NOW(), INTERVAL 125 MINUTE), DATE_SUB(NOW(), INTERVAL 310 DAY)),
 (4, NULL, '陆时雨', 'lu@nexus.cn', 'member', '客服', 'active', DATE_SUB(NOW(), INTERVAL 5 MINUTE), DATE_SUB(NOW(), INTERVAL 248 DAY)),
 (5, NULL, '顾青', 'gu@nexus.cn', 'member', '产品', 'active', DATE_SUB(NOW(), INTERVAL 58 MINUTE), DATE_SUB(NOW(), INTERVAL 196 DAY)),
 (6, NULL, '苏晚', 'su@nexus.cn', 'member', '市场', 'active', DATE_SUB(NOW(), INTERVAL 190 MINUTE), DATE_SUB(NOW(), INTERVAL 172 DAY)),
 (7, NULL, '程一念', 'cheng@nexus.cn', 'admin', '研发', 'active', DATE_SUB(NOW(), INTERVAL 34 MINUTE), DATE_SUB(NOW(), INTERVAL 160 DAY)),
 (8, NULL, '许南舟', 'xu@nexus.cn', 'member', '研发', 'active', DATE_SUB(NOW(), INTERVAL 1440 MINUTE), DATE_SUB(NOW(), INTERVAL 120 DAY)),
 (9, NULL, '叶臻', 'ye@nexus.cn', 'viewer', '市场', 'active', DATE_SUB(NOW(), INTERVAL 2880 MINUTE), DATE_SUB(NOW(), INTERVAL 96 DAY)),
 (10, NULL, '罗一', 'luo@nexus.cn', 'member', '研发', 'suspended', DATE_SUB(NOW(), INTERVAL 8640 MINUTE), DATE_SUB(NOW(), INTERVAL 300 DAY)),
 (11, NULL, '何澜', 'he@nexus.cn', 'member', '运营', 'pending', NULL, DATE_SUB(NOW(), INTERVAL 3 DAY)),
 (12, NULL, '蒋沐', 'jiang@nexus.cn', 'viewer', '财务', 'pending', NULL, DATE_SUB(NOW(), INTERVAL 1 DAY));

INSERT IGNORE INTO org_policy (role, permission_id, enabled) VALUES
 ('owner','member.view',1), ('owner','member.invite',1), ('owner','member.role',1), ('owner','member.remove',1),
 ('owner','workspace.view',1), ('owner','workspace.edit',1), ('owner','workspace.billing',1), ('owner','workspace.delete',1),
 ('owner','security.policy',1), ('owner','security.audit',1), ('owner','security.apikey',1),
 ('admin','member.view',1), ('admin','member.invite',1), ('admin','member.role',1), ('admin','member.remove',1),
 ('admin','workspace.view',1), ('admin','workspace.edit',1),
 ('admin','security.policy',1), ('admin','security.audit',1), ('admin','security.apikey',1),
 ('member','member.view',1), ('member','workspace.view',1),
 ('viewer','member.view',1), ('viewer','workspace.view',1);

INSERT IGNORE INTO integration (id, name, vendor, category, connected, accounts, last_sync_at, initial, tone) VALUES
 ('int_lark','飞书','Lark Suite','collab',1,128,DATE_SUB(NOW(), INTERVAL 7 MINUTE),'飞','bg-[linear-gradient(160deg,#60a5fa,#2563eb)]'),
 ('int_wecom','企业微信','WeCom','notify',1,96,DATE_SUB(NOW(), INTERVAL 14 MINUTE),'企','bg-[linear-gradient(160deg,#34d399,#059669)]'),
 ('int_github','GitHub','GitHub Enterprise','dev',1,42,DATE_SUB(NOW(), INTERVAL 21 MINUTE),'G','bg-[linear-gradient(160deg,#94a3b8,#475569)]'),
 ('int_jira','Jira','Atlassian','dev',0,0,NULL,'J','bg-[linear-gradient(160deg,#818cf8,#4338ca)]'),
 ('int_oss','阿里云 OSS','Object Storage','storage',1,6,DATE_SUB(NOW(), INTERVAL 35 MINUTE),'OS','bg-[linear-gradient(160deg,#fb923c,#ea580c)]'),
 ('int_slack','Slack','Slack','notify',0,0,NULL,'S','bg-[linear-gradient(160deg,#f472b6,#be185d)]');

INSERT IGNORE INTO api_key (id, name, prefix, last4, secret_hash, scope, owner, created_at, last_used_at, expires_at) VALUES
 ('key_8f21c4','线上服务','nx_live_8f21c4','3a91',SHA2('nx_live_8f21c4-demo-seed',256),'write','周予安',DATE_SUB(NOW(), INTERVAL 46 DAY),DATE_SUB(NOW(), INTERVAL 3 MINUTE),DATE_ADD(NOW(), INTERVAL 207 DAY)),
 ('key_a71e02','CI 流水线','nx_live_a71e02','7f0c',SHA2('nx_live_a71e02-demo-seed',256),'read','林澈',DATE_SUB(NOW(), INTERVAL 18 DAY),DATE_SUB(NOW(), INTERVAL 128 MINUTE),NULL),
 ('key_5c81aa','数据同步','nx_live_5c81aa','b24d',SHA2('nx_live_5c81aa-demo-seed',256),'read','系统',DATE_SUB(NOW(), INTERVAL 121 DAY),DATE_SUB(NOW(), INTERVAL 26 HOUR),DATE_ADD(NOW(), INTERVAL 15 DAY)),
 ('key_3d90ba','报表导出','nx_live_3d90ba','6e58',SHA2('nx_live_3d90ba-demo-seed',256),'admin','陆时雨',DATE_SUB(NOW(), INTERVAL 92 DAY),DATE_SUB(NOW(), INTERVAL 31 DAY),DATE_ADD(NOW(), INTERVAL 24 DAY));

INSERT IGNORE INTO message (id, kind, title, body, created_at, read_flag, actor, link_label, link_to) VALUES
 ('msg_login_sg','security','检测到来自新加坡的登录尝试',JSON_ARRAY('账号 lin.chen@nexus.cn 于 12 分钟前在新加坡节点尝试登录，已通过设备二次校验放行。','如果这不是你本人的操作，请立即重置密码并撤销该会话。'),DATE_SUB(NOW(), INTERVAL 12 MINUTE),0,NULL,'查看审计日志','/audit'),
 ('msg_travel','approval','周予安提交的差旅报销待审批',JSON_ARRAY('华东区差旅报销单已提交，金额 ¥4,280，包含交通、住宿与餐补明细 6 条。','审批时限为 48 小时，超时将自动升级至上级审批人。'),DATE_SUB(NOW(), INTERVAL 26 MINUTE),0,'周予安','打开审批列表','/dashboard'),
 ('msg_dir_sync','system','企业目录同步完成',JSON_ARRAY('本次同步新增 12 人、更新 116 条资料、停用 3 人，共处理 128 条记录。','同步来源为飞书通讯录，下次同步将在 6 小时后自动执行。'),DATE_SUB(NOW(), INTERVAL 62 MINUTE),1,NULL,'查看成员','/organization'),
 ('msg_budget','billing','本月 API 用量已达预算 82%',JSON_ARRAY('截至今日，模型服务本月累计花费 ¥412，预算上限 ¥500。按当前速率预计在本月 26 日触达上限。','可以在模型服务页调整配额或提高预算上限。'),DATE_SUB(NOW(), INTERVAL 128 MINUTE),0,NULL,'调整配额','/ai'),
 ('msg_admin_apply','approval','陆时雨申请新增子管理员权限',JSON_ARRAY('申请人：陆时雨（客服组），目标角色：管理员，申请原因：接管工单分配与成员入职流程。','该变更会同时开放成员管理与权限策略的编辑权。'),DATE_SUB(NOW(), INTERVAL 186 MINUTE),0,'陆时雨','查看权限策略','/permissions'),
 ('msg_key_expire','security','API 密钥将在 7 天后过期',JSON_ARRAY('密钥 nx_live_8f21c4••••c4e1（读写权限，创建人 林澈）将于 7 天后到期。','到期后调用会返回 401，请在集成与 API 页轮换密钥。'),DATE_SUB(NOW(), INTERVAL 25 HOUR),1,NULL,'轮换密钥','/integrations'),
 ('msg_release','system','控制台 v2.8 已发布',JSON_ARRAY('本次更新：审计日志支持按时间范围导出、模型服务支持自定义供应商、侧栏收起状态按工作空间记忆。','无需操作，刷新页面即可使用新版本。'),DATE_SUB(NOW(), INTERVAL 30 HOUR),1,NULL,NULL,NULL),
 ('msg_invoice','billing','11 月账单已生成',JSON_ARRAY('本期应付 ¥12,480，包含席位费 ¥9,600 与模型调用费 ¥2,880。','发票将在 3 个工作日内开具并发送至财务邮箱。'),DATE_SUB(NOW(), INTERVAL 74 HOUR),1,NULL,NULL,NULL),
 ('msg_model_new','system','模型服务新增可用模型',JSON_ARRAY('doubao-seed-1.6-flash 已接入，上下文 128K，输入 ¥0.15 / 百万 token。','可在模型服务页直接启用，历史调用量不受影响。'),DATE_SUB(NOW(), INTERVAL 96 HOUR),0,NULL,'查看模型','/ai'),
 ('msg_2fa','security','沈知远已启用两步验证',JSON_ARRAY('成员沈知远完成了两步验证绑定，登录将额外校验动态口令。'),DATE_SUB(NOW(), INTERVAL 120 HOUR),1,'沈知远',NULL,NULL);

INSERT IGNORE INTO audit_event (id, actor, email, action, target, category, result, ip, location, device, extra, created_at) VALUES
 (1,'林澈','demo@nexus.cn','邀请成员','周予安 · zhou@nexus.cn','member','success','10.12.3.8','成都','Chrome 141 · macOS',JSON_OBJECT('角色','管理员','部门','运营'),DATE_SUB(NOW(), INTERVAL 3 MINUTE)),
 (2,'系统','system@nexus.cn','拦截异地登录','shen@nexus.cn','security','failed','103.44.18.92','上海','未知设备',JSON_OBJECT('原因','登录地距常用地 1,600 公里'),DATE_SUB(NOW(), INTERVAL 12 MINUTE)),
 (3,'周予安','zhou@nexus.cn','修改成员角色','沈知远 · 成员 → 管理员','permission','success','10.12.3.24','成都','Edge 141 · Windows',NULL,DATE_SUB(NOW(), INTERVAL 26 MINUTE)),
 (4,'林澈','demo@nexus.cn','登录控制台',NULL,'auth','success','10.12.3.8','成都','Chrome 141 · macOS',NULL,DATE_SUB(NOW(), INTERVAL 41 MINUTE)),
 (5,'沈知远','shen@nexus.cn','登录控制台',NULL,'auth','failed','10.12.4.51','成都','Chrome 140 · Windows',JSON_OBJECT('原因','密码错误 1 次'),DATE_SUB(NOW(), INTERVAL 58 MINUTE)),
 (6,'林澈','demo@nexus.cn','更新权限策略','管理员','permission','success','10.12.3.8','成都','Chrome 141 · macOS',JSON_OBJECT('变更','关闭 账单与发票','影响成员','3'),DATE_SUB(NOW(), INTERVAL 96 MINUTE)),
 (7,'周予安','zhou@nexus.cn','创建 API 密钥','key_8f21c4','security','success','10.12.3.24','成都','Edge 141 · Windows',JSON_OBJECT('权限范围','只读','过期时间','2027-06-30'),DATE_SUB(NOW(), INTERVAL 143 MINUTE)),
 (8,'系统','system@nexus.cn','吊销 API 密钥','key_3d90ba','security','success','—','—','系统任务',JSON_OBJECT('原因','90 天未使用'),DATE_SUB(NOW(), INTERVAL 240 MINUTE)),
 (9,'顾青','gu@nexus.cn','邀请成员','已存在邮箱 · shen@nexus.cn','member','failed','10.12.7.34','成都','Chrome 141 · Windows',JSON_OBJECT('原因','邮箱已在组织中'),DATE_SUB(NOW(), INTERVAL 268 MINUTE)),
 (10,'周予安','zhou@nexus.cn','修改工作空间名称','星尘科技 → 星尘科技（华东）','workspace','success','10.12.3.24','成都','Edge 141 · Windows',NULL,DATE_SUB(NOW(), INTERVAL 305 MINUTE)),
 (11,'未知账号','—','登录控制台','admin@nexus.cn','auth','failed','45.61.203.11','境外','脚本请求',JSON_OBJECT('原因','账号不存在 · 连续 12 次'),DATE_SUB(NOW(), INTERVAL 610 MINUTE)),
 (12,'系统','system@nexus.cn','封禁可疑 IP','45.61.203.11','security','success','—','—','系统任务',NULL,DATE_SUB(NOW(), INTERVAL 720 MINUTE)),
 (13,'林澈','demo@nexus.cn','导出成员列表','12 条记录','member','success','10.12.3.8','成都','Chrome 141 · macOS',NULL,DATE_SUB(NOW(), INTERVAL 1450 MINUTE)),
 (14,'苏晓','su@nexus.cn','登录控制台',NULL,'auth','success','10.12.6.77','重庆','Safari 18 · macOS',NULL,DATE_SUB(NOW(), INTERVAL 205 MINUTE)),
 (15,'林澈','demo@nexus.cn','归档审计日志','2026-10','security','success','10.12.3.8','成都','Chrome 141 · macOS',NULL,DATE_SUB(NOW(), INTERVAL 7200 MINUTE));

INSERT IGNORE INTO workspace_setting (id, name, slug, timezone, locale, region, audit_retention, accent, sidebar_collapsed, session_hours, require_2fa, member_can_create_key)
VALUES (1, '星尘科技', 'xingchen', 'Asia/Shanghai', 'zh-CN', 'cn-sh', 90, 'indigo', 0, 24, 0, 1);

INSERT IGNORE INTO ai_provider (id, name, vendor, protocol, base_url, secret_hash, key_prefix, last4, initial, tone, enabled, monthly_spend, monthly_budget, custom, created_at) VALUES
 ('pr_doubao','豆包','火山方舟','ark','https://ark.cn-beijing.volces.com/api/v3',SHA2('ark_demo_seed_1',256),'ark_8c41','7f3a','豆','bg-[linear-gradient(160deg,#818cf8,#4f46e5)]',1,186,500,0,NOW()),
 ('pr_openai','OpenAI','Azure 中转','openai','https://nexus-openai.openai.azure.com/openai/v1',SHA2('sk_demo_seed_2',256),'sk-proj-2a09','c4e1','O','bg-[linear-gradient(160deg,#34d399,#047857)]',1,612,800,0,NOW()),
 ('pr_anthropic','Anthropic','Claude','anthropic','https://api.anthropic.com/v1',SHA2('sk_ant_demo_seed_3',256),'sk-ant-9f13','b8d2','A','bg-[linear-gradient(160deg,#fb923c,#c2410c)]',1,268,600,0,NOW()),
 ('pr_deepseek','DeepSeek','深度求索','openai','https://api.deepseek.com/v1',SHA2('sk_ds_demo_seed_4',256),'sk-ds-4b77','1a05','D','bg-[linear-gradient(160deg,#38bdf8,#0369a1)]',0,0,300,0,NOW());

INSERT IGNORE INTO ai_model (id, name, provider_id, context_size, input_price, output_price, enabled, custom) VALUES
 ('md_doubao_seed','doubao-seed-1.6','pr_doubao',256000,0.8,2,1,0),
 ('md_doubao_flash','doubao-seed-1.6-flash','pr_doubao',128000,0.15,0.3,1,0),
 ('md_gpt_5','gpt-5.1','pr_openai',400000,18,72,1,0),
 ('md_gpt_5_mini','gpt-5.1-mini','pr_openai',400000,1.8,7.2,1,0),
 ('md_claude','claude-sonnet-4.5','pr_anthropic',200000,21,105,1,0),
 ('md_deepseek','deepseek-v3.2','pr_deepseek',128000,2,3,0,0);

INSERT IGNORE INTO ai_quota (id, daily_tokens, member_tokens, concurrency, alert_percent, console_test) VALUES (1, 300, 20, 8, 80, 1);