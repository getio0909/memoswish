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

两种认证能力可独立启用。1.0.0 发行构建使用计量型 `Unlimited` 策略，并保留准入和安全限制。源码暂留的 `commercial-quota` 和 `commercial-saas` 均未在发行构建中启用，后续将用显式资源限额替换这些遗留特性对应的套餐逻辑。配置入口见[服务端说明](../server/README.md)，发行政策见[发行身份说明](design/editions.md)。
