# 契约、版本与兼容

## 当前规则

线协议版本由 `PROTOCOL_VERSION` 和 server-info 暴露，当前 2.36.0。HTTP 路径仍使用 `/v1`，路径前缀不等同于能力版本。App 连接检查只接受支持的主版本。新增可选字段提升次版本，破坏性语义提升主版本并新增 ADR、同步客户端，步骤以[协议演进](../protocol.md#4-版本演进规则)为准。

`make contracts` 显式重写生成物。`make contracts-check` 不重写，Rust 比较生成内容并拒绝过期多余文件，Dart 双向核对 fixture/codec，只编码请求检查实际编码器，其余模型往返并核对 schema 顶层 required/properties。Rust 类型 codec 全覆盖和离线递归 Schema 验证，固定 Draft 2020-12、启用 format、拒绝外部引用。make 检查入口清除继承的 MEMOSWISH_BLESS，避免校验变成生成。Dart 解码镜像 serde defaults，对约定的未知字段/枚举保留兼容行为。

已发布数据库迁移不可修改，新增版本须同时提供 SQLite/PostgreSQL 文件，保持已有用户、身份、Token 与学习数据。线兼容、存储升级兼容、部署版本组合是分别验收的维度。生成物一致只说明当前模型及样例一致。

REST 领域错误通过 CoreError/ApiError 编码，MCP 仍有自己 JSON-RPC/工具错误与 OAuth challenge 边界，OAuth 端点遵循其协议错误。新增路径应检查 extractor、授权、下游失败的所有错误出口。可选后端由 Cargo feature 和运行配置选择，日志/错误用英文，代码及文档注释用简体中文。

## 社区副本更新

协议 2.29 增加第一方工作区的差异预览与加入预检。预览与原地更新共用身份匹配和条件写入。见[协议](../protocol.md#更新差异与加入重叠预检229)及 [ADR 0086](../adr/0086-community-update-previews-and-overlap-alerts.md)。

[ADR 0083](../adr/0083-in-place-community-fork-updates.md)说明 2.26 如何在同一工作区副本中保留学习历史和逐版署名。请求、回执与旧版复制语义见[协议指南](../protocol.md)。
