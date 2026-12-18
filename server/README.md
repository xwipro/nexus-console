# nexus-server

Nexus 控制台后端：**Spring Boot 4.2 + MyBatis-Plus 3.5.19 + Spring Security（JWT）+ MySQL**，JDK 21。

## 目录

```
server/
├─ src/main/java/cn/nexus/server
│  ├─ NexusServerApplication.java
│  ├─ auth/            登录、刷新、找回密码、当前用户、退出
│  ├─ org/             成员、权限矩阵、审计、集成、API 密钥、消息、工作空间
│  ├─ ai/              供应商、模型、配额、用量
│  ├─ common/          统一响应、业务异常、全局异常处理、健康检查
│  ├─ config/          SecurityConfig、MybatisPlusConfig、PasswordPolicy、DataSeeder
│  ├─ domain/          11 张业务表的实体
│  ├─ mapper/          MyBatis-Plus BaseMapper
│  └─ security/        JwtService、JwtAuthenticationFilter、LoginThrottle
└─ src/main/resources
   ├─ application.yml
   └─ db/              init.sql（库表）、modules.sql（业务表）、seed.sql / seed-usage.sql（虚构演示数据）
```

## 启动

```bash
# 1. 建库建表（首次）
mysql -uroot -p < src/main/resources/db/init.sql
mysql -uroot -p nexus < src/main/resources/db/modules.sql   # 业务表
mysql -uroot -p nexus < src/main/resources/db/seed.sql      # 演示数据
mysql -uroot -p nexus < src/main/resources/db/seed-usage.sql

# 2. 起服务（默认 8080）
./mvnw spring-boot:run
```

管理员账号由 `DataSeeder` 在首次启动时按 `NEXUS_ADMIN_EMAIL` / `NEXUS_ADMIN_PASSWORD` 创建，二者留空则不初始化，已存在则跳过。仓库与默认配置里不含任何可用账号或口令。

连接信息全部走环境变量：

```bash
NEXUS_DB_USER=root
NEXUS_DB_PASSWORD=你的密码
NEXUS_JWT_SECRET=至少32字节的随机串
NEXUS_ADMIN_EMAIL=you@example.com
NEXUS_ADMIN_PASSWORD=首次启动时设一个强口令
```

## 接口

统一响应体 `{ "code": 0, "message": "ok", "data": ... }`；出错时 HTTP 状态码即错误码，并返回 `{ code, message, field? }`，`field` 用于前端把提示挂到具体输入框。

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| POST | `/api/auth/login` | 入参 `{ email, password, remember? }`，返回 `{ accessToken, tokenType, expiresIn }`（**不含用户资料**），同时下发刷新 Cookie |
| POST | `/api/auth/refresh` | 用 Cookie 里的刷新令牌换新令牌，旧令牌立即作废 |
| POST | `/api/auth/register` | 入参 `{ name, email, password, company? }`，返回用户资料；自助注册在 UI 上已关闭 |
| POST | `/api/auth/password/reset` | 入参 `{ email }`，无论邮箱是否存在都返回成功（防枚举） |
| GET | `/api/auth/me` | 返回当前登录用户，需要 Bearer 头 |
| POST | `/api/auth/logout` | 吊销当前刷新令牌并清 Cookie |
| GET | `/api/health` | 健康检查，免登录 |

### 业务接口（均需 Bearer）

除查询外，写操作都要求当前账号在 `org_member` 里是 `owner` 或 `admin`，并自动写入一条审计事件。

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET / POST | `/api/org/members` | 成员列表 / 邀请成员 `{ name?, email, role, department }`（姓名缺省取邮箱前缀） |
| PATCH / DELETE | `/api/org/members/{id}` | 改角色、部门、状态 / 软删除；不能改自己角色、不能只剩 0 个所有者 |
| GET / PUT | `/api/org/policy` | 角色 × 11 项权限矩阵；所有者恒为全开，服务端强制 |
| GET | `/api/org/audit` | 审计事件，支持 `category`、`result`、`keyword`、`limit`（默认 200，上限 500） |
| GET | `/api/org/integrations` | 集成列表 |
| PATCH | `/api/org/integrations/{id}` | `{ connected }`，接入时更新时间戳 |
| GET / POST | `/api/org/api-keys` | 密钥列表 / 创建；**明文 `secret` 只在创建响应里出现一次**，库中仅存 SHA-256 |
| DELETE | `/api/org/api-keys/{id}` | 吊销（置 `revoked=1`，历史记录保留） |
| GET | `/api/org/messages` | 消息列表，支持 `kind`、`unreadOnly` |
| PATCH / DELETE | `/api/org/messages/{id}` | 已读切换（`{ read }`）/ 软删除 |
| POST | `/api/org/messages/read-all` | 全部标记已读 |
| GET / PUT | `/api/org/workspace` | 工作空间设置（名称、标识、区域、强调色、会话时长、2FA 等） |
| GET / POST | `/api/org/ai/providers` | 供应商列表 / 新建（协议、Base URL、密钥、月预算） |
| PATCH / DELETE | `/api/org/ai/providers/{id}` | 启停 / 删除（仅自定义可删） |
| PUT | `/api/org/ai/providers/{id}/key` | 轮换供应商密钥 `{ secret }` |
| GET / POST | `/api/org/ai/models` | 模型列表 / 新建 |
| PATCH / DELETE | `/api/org/ai/models/{id}` | 启停（返回完整列表）/ 删除（仅自定义可删） |
| GET / PUT | `/api/org/ai/quota` | 配额：每日上限、单成员上限、并发、告警阈值、控制台调试 |
| GET | `/api/org/ai/usage?range=14d` | 近 N 天用量与花费（1 – 90 天） |

## 认证方式

两段式令牌，短凭据 + 长凭据分离：

- **访问令牌**：HS256 JWT，15 分钟，只放在 `Authorization: Bearer` 头里，**不写 Cookie**（Cookie 鉴权会被 CSRF 借道）。
- **刷新令牌**：32 字节随机串（不是 JWT），写在 `HttpOnly + SameSite=Lax + Path=/api/auth` 的 Cookie 里，JS 读不到，也只发给认证接口。
- 每次刷新都轮换：旧令牌置 `revoked_at` 并记录 `replaced_by`；旧令牌再次出现即判定泄露，整个 `family_id` 全链吊销，强制重新登录。
- 服务端只存刷新令牌的 SHA-256 摘要，库被拖走也拼不出可用令牌。
- `remember=true` → 刷新 Cookie 30 天持久；否则为会话 Cookie，关浏览器即失效。
- 退出登录只吊销当前这条链，其他设备的登录不受影响。
- 前端开发期走 Vite 代理（`/api` → `http://127.0.0.1:8080`），Cookie 同源直接生效。

## 口令存储

- 新口令统一用 **Argon2id**（`NexusPasswordEncoder`）：salt 16B、hash 32B、并行度 1、内存 16MB、迭代 2 次，
  实测登录 33~36ms，足够挡住 GPU 暴力破解，也不会让用户明显等待。
- 历史 BCrypt 哈希仍能校验；用户下次登录成功时自动重写成 Argon2id（`upgradeEncoding`），不需要强制重置密码。
- `password_hash` 列宽 255（Argon2id 串 97 字符，BCrypt 60 字符）。
- 需要换成 BCrypt（比如合规只认 bcrypt）时，只改 `SecurityConfig#passwordEncoder` 一行即可，其余代码不感知。

## 安全基线

| 面 | 做法 |
| --- | --- |
| 账号枚举 | 登录失败一律返回「邮箱或密码不正确」；用户不存在时也跑一次 Argon2 校验，响应时间与大分类似（实测都在 28~34ms） |
| 暴力破解 | `LoginThrottle`：单账号 5 次 / 15 分钟、单 IP 20 次 / 15 分钟，超限 429；「忘记密码」单 IP 5 次 / 小时 |
| 口令强度 | `PasswordPolicy`：8~64 位、拦常见弱口令、禁止包含邮箱前缀、禁止单字符重复与 `12345678`/`abcdefgh` 这类连续串、至少两类字符 |
| 令牌滥用 | 访问令牌 15 分钟；刷新令牌一次性使用、每次轮换，重放即吊销整条会话链；只存摘要；退出即吊销 |
| 传输 | 访问令牌只走 `Authorization` 头，不进 Cookie，跨站请求天然带不上；刷新 Cookie 为 `HttpOnly + SameSite=Lax + Path=/api/auth`；生产必须 HTTPS，HSTS 头已配（http 下浏览器自动忽略） |
| 响应头 | `X-Content-Type-Options`、`X-Frame-Options: DENY`、`Referrer-Policy: no-referrer`、CSP `default-src 'none'` |
| 缓存 | `/api/auth/**` 统一 `Cache-Control: no-store` + `Pragma: no-cache`，token 与用户信息不进任何缓存 |
| 口令升级 | 旧 BCrypt 哈希在登录成功时静默重写为 Argon2id |

**待办（部署形态确定后再做）**：前后端分域名时，刷新接口需要补 CSRF 双提交校验（现在靠 `SameSite=Lax` + 同源代理）。

## 关于 Redis

**当前还没有接入**：限流用的是进程内 Map，单实例够用。
多实例部署时把 `LoginThrottle` 的三个 Map 换成 Redis 的 `INCR` + `EXPIRE` 即可，对外方法签名不变。

## 配置项

| 配置 | 默认值 | 说明 |
| --- | --- | --- |
| `server.port` | 8080 | |
| `spring.datasource.url` | `jdbc:mysql://127.0.0.1:3306/nexus` | |
| `spring.datasource.username` | `root`（`NEXUS_DB_USER`） | |
| `spring.datasource.password` | `root`（`NEXUS_DB_PASSWORD`） | |
| `nexus.jwt.secret` | 开发用固定串（`NEXUS_JWT_SECRET`） | 生产必须换 |
| `nexus.jwt.access-ttl` | `15m` | 访问令牌有效期 |
| `nexus.jwt.refresh-ttl` | `30d` | 刷新令牌有效期 |
| `nexus.admin.email` / `nexus.admin.password` | 空 | 首次启动创建的管理员，留空则不创建 |
| `nexus.cors.allowed-origins` | `http://127.0.0.1:5173,http://localhost:5173` | 直连后端时生效 |