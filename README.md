# Nexus Console

企业级管理面板：玻璃质感后台壳层 + 一套可用的业务后端。前端 React 19，后端 Spring Boot 4，同一仓库两个工程。

![概览](docs/preview-dashboard.png)

## 用途

给团队内部用的运营控制台：管成员与角色、审事件、接第三方服务、配 AI 供应商与模型、看管理面板自身的请求流量（含攻击判定）。流量大屏只统计打到本面板的请求，不是全网流量。

## 功能

| 模块 | 路径 | 内容 |
| --- | --- | --- |
| 概览 | `/dashboard` | 关键指标、趋势、最近事件 |
| 消息 | `/inbox` | 站内消息、已读状态 |
| 成员 | `/organization` | 成员列表、邀请、角色与状态 |
| 权限 | `/permissions` | 角色 × 权限矩阵 |
| 审计 | `/audit` | 事件检索、按类别与结果筛选 |
| 集成 | `/integrations` | 第三方服务接入状态、API 密钥 |
| 模型 | `/ai` | 供应商、模型、配额、用量 |
| 设置 | `/settings` | 工作空间、安全策略 |
| 流量大屏 | `/traffic` | 请求态势地图、四色分类、流星光束、被攻击接口列表 |

流量大屏四色约定：正常请求绿、可疑黄、确认可拦截红、代理出口蓝。入口在顶栏右侧，不占侧栏。

## 技术栈

| 层 | 选型 |
| --- | --- |
| 构建 | Vite + TypeScript（strict） |
| 视图 | React 19、React Router 7、Tailwind CSS v4 |
| 图表 | ECharts 6（canvas 渲染，按需注册） |
| 后端 | Spring Boot 4、Spring Security 6、MyBatis-Plus |
| 存储 | MySQL 8 |

## 快速开始

```bash
# 1. 数据库（一次）
mysql -uroot -p < server/src/main/resources/db/init.sql
mysql -uroot -p nexus < server/src/main/resources/db/modules.sql
mysql -uroot -p nexus < server/src/main/resources/db/seed.sql
mysql -uroot -p nexus < server/src/main/resources/db/seed-usage.sql

# 2. 后端（默认 8080）
cd server && ./run-dev.ps1        # 或 mvnw spring-boot:run

# 3. 前端（默认 5173，/api 代理到 8080）
npm install && npm run dev
```

`run-dev.ps1` 会读取 `server/.local.env`（已忽略），缺 `JAVA_HOME` 或数据库口令时直接报错退出。

## 环境变量

| 变量 | 说明 |
| --- | --- |
| `NEXUS_DB_USER` / `NEXUS_DB_PASSWORD` | MySQL 账号与口令 |
| `NEXUS_JWT_SECRET` | 访问令牌签名密钥，至少 32 字节，生产必换 |
| `NEXUS_ADMIN_EMAIL` / `NEXUS_ADMIN_PASSWORD` | 首次启动创建的管理员，留空则不创建 |

仓库不含任何真实凭据；`server/.local.env`、`.env`、`redis/`、`server/target`、`dist`、`node_modules` 均已忽略。

## 项目架构

```
dashboard/
├─ src/
│  ├─ main.tsx            入口
│  ├─ App.tsx             路由表
│  ├─ layouts/            AppShell（侧栏 + 顶栏）、AuthLayout
│  ├─ routes/             RequireAuth / PublicOnly 守卫
│  ├─ pages/              按模块分目录，一个页面一个文件夹
│  ├─ components/
│  │  ├─ ui/              Button、TextField、Select、Modal、Toast、ContextMenu…
│  │  ├─ charts/          ECharts 封装
│  │  ├─ dashboard/       概览页卡片
│  │  └─ visuals/         极光背景等纯装饰层
│  ├─ lib/                API 客户端（auth / members / audit / ai …）、工具函数
│  ├─ assets/             世界地图几何数据
│  └─ index.css           设计令牌与全局样式
└─ server/
   ├─ src/main/java/cn/nexus/server/
   │  ├─ auth/            登录、刷新、找回密码、当前用户、退出
   │  ├─ org/             成员、权限、审计、集成、API 密钥、消息、工作空间
   │  ├─ ai/              供应商、模型、配额、用量
   │  ├─ security/        JWT 过滤器、令牌服务、登录限流
   │  ├─ config/          Security、MyBatis-Plus、口令策略、初始化
   │  └─ common/          统一响应、异常处理、健康检查
   └─ src/main/resources/db/   init / modules / seed 脚本
```

前端只通过 `src/lib/*-api.ts` 访问后端，页面不直接 `fetch`；后端按 `controller → service → mapper` 分层，实体在 `domain`，SQL 走 MyBatis-Plus。

## 接口

统一响应 `{ "code": 0, "message": "ok", "data": … }`，出错时 HTTP 状态码即错误码并返回 `{ code, message, field? }`。

### 认证

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| POST | `/api/auth/login` | 返回 `{ accessToken, tokenType, expiresIn }`，不含用户资料；同时下发刷新 Cookie |
| POST | `/api/auth/refresh` | 刷新令牌换新令牌，旧令牌作废 |
| POST | `/api/auth/register` | 建账号（界面不开放自助注册） |
| POST | `/api/auth/password/reset` | 发起重置，邮箱不存在也返回成功（防枚举） |
| GET | `/api/auth/me` | 当前用户 |
| POST | `/api/auth/logout` | 吊销刷新令牌并清 Cookie |
| GET | `/api/health` | 健康检查，免登录 |

### 业务（需 `Authorization: Bearer`）

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET / POST | `/api/org/members` | 成员列表 / 邀请 |
| PATCH / DELETE | `/api/org/members/{id}` | 改角色、部门、状态 / 软删除 |
| GET / PUT | `/api/org/policy` | 角色 × 权限矩阵 |
| GET | `/api/org/audit` | 审计事件，支持 `category`、`result`、`keyword`、`limit` |
| GET | `/api/org/integrations` | 集成列表 |
| PATCH | `/api/org/integrations/{id}` | 接入 / 断开 |
| GET / POST | `/api/org/api-keys` | 密钥列表 / 创建（明文只返回一次，库中存 SHA-256） |
| DELETE | `/api/org/api-keys/{id}` | 吊销 |
| GET | `/api/org/messages` | 消息列表，支持 `kind`、`unreadOnly` |
| PATCH / DELETE | `/api/org/messages/{id}` | 已读切换 / 软删除 |
| POST | `/api/org/messages/read-all` | 全部已读 |
| GET / PUT | `/api/org/workspace` | 工作空间与会话策略 |
| GET / POST | `/api/org/ai/providers` | 供应商列表 / 新建 |
| PATCH / DELETE | `/api/org/ai/providers/{id}` | 启停 / 删除（仅自定义） |
| PUT | `/api/org/ai/providers/{id}/key` | 轮换密钥 |
| GET / POST | `/api/org/ai/models` | 模型列表 / 新建 |
| PATCH / DELETE | `/api/org/ai/models/{id}` | 启停 / 删除（仅自定义） |
| GET / PUT | `/api/org/ai/quota` | 配额 |
| GET | `/api/org/ai/usage?range=14d` | 近 N 天用量与花费 |

## 安全设计

- 两段式令牌：15 分钟 HS256 访问令牌只放 `Authorization` 头；刷新令牌是随机串，走 `HttpOnly + SameSite=Lax + Path=/api/auth` Cookie，服务端只存 SHA-256。
- 刷新即轮换：旧令牌重放判定泄露，整条会话链吊销。
- 口令 Argon2id 存储（16B salt / 32B hash / 16MB 内存 / 迭代 2），历史 BCrypt 在登录成功时静默升级。
- 登录限流按账号与 IP 双维度计数；登录失败文案统一，用户不存在也跑一次哈希，避免枚举与时序差异。
- 响应头带 CSP、`X-Frame-Options: DENY`、`Referrer-Policy: no-referrer`；`/api/auth/**` 全部 `no-store`。
- 写操作要求 `owner` / `admin`，并自动落审计事件。

后端细节见 [server/README.md](server/README.md)。

## 脚本

| 命令 | 作用 |
| --- | --- |
| `npm run dev` | 前端开发服务器 |
| `npm run build` | 类型检查 + 打包 |
| `npm run lint` | ESLint |
| `server/run-dev.ps1 -Rebuild` | 重新打包并重启后端 |
