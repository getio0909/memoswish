# MCP OAuth 部署

编译包含 `mcp-oauth`（默认已包含），运行配置要求 `mode="multi_tenant"`、`mcp.http_enabled=true` 和 `oauth.enabled=true`。完整字段与预注册客户端例子见 [`../config/memoswishd.example.toml`](../config/memoswishd.example.toml)。默认配置不开启 OAuth 路由；显式最小构建缺失能力时拒绝启用。MCP OAuth 由独立的编译特性和运行开关控制。

通过反向代理提供 HTTPS 根路径，将 `/.well-known/*`、`/oauth/*`、`/mcp` 和已有 API 路由转发到同一服务。issuer/public_base_url 必须相同，resource 为其加 `/mcp`；不支持路径前缀。公共 URL 使用固定配置，不信任 Host/Forwarded。TLS 可在代理终止，浏览器 Cookie 始终使用 Secure，因此用户必须通过 HTTPS 访问登录和同意页面。

不要缓存 `/oauth/*` 响应或移除 Cache-Control、CSP、Set-Cookie、WWW-Authenticate。为浏览器客户端同时配置 `mcp.allowed_origins` 与 `cors_origins`，避免生产环境通配 Origin。代理日志应记录路径而省略查询串，且不得记录授权表单、密码、Cookie、Authorization 或凭据响应。应用 HTTP tracing 只记录方法和路径。

JWT 签名密钥保持服务端私密，数据库备份也应按认证数据保护。OAuth 只存新凭据的摘要，DCR 客户端机密仅在注册响应出现一次。多副本共享同一数据库，码消费、refresh 轮换和撤销由数据库事务保证；进程令牌桶不能代替入口共享限流。客户端/浏览器会话各有 10,000 行容量上限，serve 每 60 秒清理到期状态。监控容量拒绝和清理失败日志。

DCR 可通过 `dynamic_registration=false` 关闭；预注册公开客户端仍可使用。仅移除预注册配置不会撤销数据库中的既有客户端；应撤销相关令牌，或由管理员在维护窗口删除该客户端行（外键级联删除授权）。客户端有效期 90 天，过期预注册客户端在清理后的启动时重新安装。

对象存储默认使用本地磁盘。使用 S3 时需在构建中启用 `s3` 特性，再通过 `MEMOSWISH_OBJECT_STORE=s3` 和 `MEMOSWISH_S3_*` 设置后端。配置、凭据注入和擦除权限见[服务端说明](../README.md#对象存储选择)。

源码容器构建默认包含 SQLite、PostgreSQL、MCP OAuth 和 OIDC，可用 `--build-arg FEATURES=s3` 添加 S3。部署后的限额见[资源策略](../README.md#资源策略)。
