# 全栈架构

HTTP 和 MCP 适配器共用 Rust 应用服务。Flutter 客户端通过 HTTP 访问这些服务，用[协议模式和样本](../protocol/)验证自己的 Dart 模型。客户端内部的依赖关系见[分层说明](../apps/mobile/docs/ARCHITECTURE.md)。

```mermaid
flowchart LR
    protocol["memoswish-protocol"]
    core["memoswish-core"]
    storage["memoswish-storage"]
    auth["memoswish-auth"]
    content["memoswish-content"]
    media["memoswish-media"]
    feed["memoswish-feed"]
    application["memoswish-application"]
    mcp["memoswish-mcp"]
    d["memoswishd"]
    core --> protocol
    storage --> core
    auth --> core
    content --> core
    media --> content
    media --> auth
    feed --> core
    application --> media
    application --> feed
    application --> auth
    application --> content
    mcp --> application
    mcp --> auth
    d --> application
    d --> mcp
    d --> storage
```

业务 crate 只依赖 `memoswish-core` 中的 Trait；`memoswishd/src/app.rs` 是唯一把具体实现（SQLite/PostgreSQL、本地磁盘、TTS 引擎、配额策略）注入服务的地方。

## 自托管与可选后端

默认构建包含 `self-hosted`、`sqlite`、`postgres`、`mcp-oauth` 和 `oidc`。运行时按数据库 URL 选择 SQLite 或 PostgreSQL。对象存储默认使用本地磁盘，编译时可启用 `s3`，两种存储均使用同一租户隔离层。准入默认由本地实现处理，`redis` 特性提供共享准入适配器。

两种认证能力可独立启用。SQLite 和 PostgreSQL 共用资源策略的预留与结算逻辑。默认记录月度用量，也可通过 `[resource_policy]` 为每个租户设置 TTS 字符数、MCP 调用数和卡片写入上限。准入和安全限制仍然适用。配置与升级步骤见[服务端资源策略](../server/README.md#资源策略)。
