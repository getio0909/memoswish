# 社区版与商业版

社区版和商业版由同一个 Flutter 包和 Rust 工作区构建。社区版连接自己的服务器；商业版还支持通过 `MEMOSWISH_CLOUD_URL` 配置托管入口。原生壳提供应用标识、回调 scheme 和存储命名空间；Flutter 在恢复会话之前核对这组值，防止一个版本读取另一个版本的凭据。

Flutter 宿主从 `package:memoswish/memoswish.dart` 导入启动接口。Rust 宿主通过 `memoswishd` 库组装服务和扩展路由。[Rust 示例](../../test/fixtures/daemon-host/)和 [Flutter 示例](../../apps/mobile/example/edition_host/)都使用本仓库中的路径依赖。Flutter 示例覆盖两种版本和原生身份不匹配的情况。

服务端可分别启用 `mcp-oauth`、`oidc` 和 `commercial-quota`。多租户套餐策略由 `commercial-quota` 选择。两种认证都能独立使用。编译和配置示例见[服务端说明](../../server/README.md)。

社区版和商业版的 SQLite FFI 库使用相同的 SQLite 3.53.4 源码。构建时由 `sqlite3` hook 调用 NDK 或宿主 C 编译器。版本和校验值见[来源记录](../../apps/mobile/third_party/sqlite/origin.json)，公有领域声明见 [NOTICE](../../apps/mobile/third_party/sqlite/NOTICE)。
