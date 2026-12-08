# 全栈架构

Memoswish 由一个 Rust 模块化单体和独立构建的 Flutter 客户端组成。两端通过 HTTP JSON 通信。Rust 线模型生成 `protocol/` 的 Schema 和 fixtures，Dart 维护镜像模型并运行契约测试。[通信契约](protocol.md) · [App 架构](../apps/mobile/docs/ARCHITECTURE.md)

## 1. Monorepo 结构

| 目录 | 职责 |
| --- | --- |
| [server/](../server/) | 守护进程、共享应用编排、业务领域、持久化和 MCP。 |
| [apps/mobile/](../apps/mobile/) | 学习流、卡片、社区、账户、离线缓存、音频和设置。 |
| [protocol/](../protocol/) | 从 Rust 导出的线协议 Schema 和确定性样例。 |
| [deploy/](../deploy/) | 安装、容器与发布配置。 |
| [docs/](./) | 设计、协议、运维与发行说明。 |

## 2. 服务端模块依赖

| 模块 | 职责 |
| --- | --- |
| `memoswish-protocol`、`memoswish-core` | 线模型、应用错误、主体与权限、仓储/对象存储/语音抽象。 |
| `memoswishd` | 组装服务、读取配置、提供 REST、公开页面、管理端及运行入口。 |
| `memoswish-application` | 类型化业务命令与查询，供 REST 和 MCP 调用，并提供可选的卡片解释。 |
| `memoswish-auth` | 密码、会话和令牌相关规则、准入与资源策略。 |
| `memoswish-content`、`memoswish-media` | 卡组与卡片写入、媒体处理，包括 TTS 和 BGM。 |
| `memoswish-feed` | 学习信号解释、FSRS-6、发卡与统计。 |
| `memoswish-storage` | SQLite/PostgreSQL 仓储、迁移、对象存储及事务约束。社区仓储包含目录、搜索、发布、报告、更新差异和重叠检查。 |
| `memoswish-mcp` | MCP 工具/资源与 stdio、Streamable HTTP 传输，使用共享业务方法并映射 MCP 授权和错误。 |

服务端在 [app.rs](../server/crates/memoswishd/src/app.rs) 组装具体实现。HTTP 社区入口在 [community.rs](../server/crates/memoswishd/src/community.rs)，由[应用层](../server/crates/memoswish-application/src/community.rs)和[持久化模块](../server/crates/memoswish-storage/src/community/)处理快照、搜索、审核与更新。[社区设计](design/community.md)

## 3. 自托管与可选后端

单实例可使用 SQLite 或 PostgreSQL。本地磁盘提供默认对象存储，可选 S3。准入默认使用本地 governor，可选 Redis 用于跨进程协调，业务持久状态由 SQL 负责。语音按配置选择命令或 HTTP 提供方，部署者可设置资源用量和上限。[配置示例](../server/config/memoswishd.example.toml) · [部署](operations/deployment.md) · [集群边界](design/cluster-deployment.md)

社区公共实例沿用同一服务器和 App。运营者配置公开 URL、分享、注册、治理与可选的站点路径。预填有效公共地址的 App 可以打开访客学习流，也可连接自托管服务器。[公共实例运行说明](operations/public-instance.md) · [代理安装路径](operations/self-hosted.md)

## 4. 多租户与权限

单用户模式可免登，多租户模式按账户会话和工作区成员资格授权。第一方 App 使用可撤销会话。工具可使用受限 API Token 或 MCP OAuth。业务仓储显式传入 `tenant_id`，学习记录还按学习者隔离。认证前全局索引按窄例外访问。[身份与会话](design/identity-session-membership.md) · [隐私状态](design/privacy-state.md)

## 5. 推荐引擎（memoswish-feed）

学习流把信号、发卡决策和持久学习历史分开。服务端把停留、翻面、滑动等信号转成复习输入，按学习者与卡片更新 FSRS。个人投递带回执，可重放及幂等接受反馈。访客和登录态社区预览没有个人学习回执，因而不会更新 FSRS。[投递与反馈](design/learning-events-feed.md)

## 6. 全链路时序：一次滑动

卡面停稳后，App 更新显示、预取和音频。离开个人学习卡时，将该次曝光的反馈交给当前账户的持久 outbox；连接可用时提交给服务端验证并入账，影响后续排程。启动或断网可以先读范围匹配的本地快照，并继续遵循会话与服务器策略。[App 架构](../apps/mobile/docs/ARCHITECTURE.md) · [移动 UI 规范](design/ui-standards.md)

## 7. AI Agent 内容生产链路（MCP）

授权客户端可调用内容、媒体与查询工具。社区发布提案经过人工确认才发布。个人学习中的可选外部解释使用独立预算与同意约束。[MCP](mcp.md) · [AI 解释](design/ai-explanations.md)

## 8. 关键非功能指标

交互、音频、性能和实机验收规则见[移动端验收标准](design/ui-standards.md#7-acceptance-and-performance-budgets)。验证入口见[测试指南](testing.md)。

## 9. Anki 内容包导入边界

[APKG 导入说明](protocol.md#5-anki-二进制导入)和[便携 DeckPack](protocol.md#便携-deckpack-20)分别说明格式与媒体能力。两种路径使用[持久提交流程](protocol.md#导入重试身份)处理重试和回执。

## 10. MCP OAuth 授权边界

见 [MCP OAuth 协议](protocol.md#6-mcp-oauth-与应用认证边界)及 [MCP 连接指南](mcp.md)。

## 11. OIDC 与账户生命周期

见 [OIDC 协议](protocol.md#7-oidc-第三方登录oidc)、[会话设计](design/identity-session-membership.md)及[账户生命周期](design/account-lifecycle-erasure-object-writes.md)。
