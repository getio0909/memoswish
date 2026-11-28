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
