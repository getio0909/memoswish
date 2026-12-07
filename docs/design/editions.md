# 发行身份与产品边界

Memoswish 是持续开发的单一 Apache-2.0 开源产品。1.0.0 固定本次发行制品与支持范围，项目继续接收功能需求。公开仓成为代码上游前，请通过 [贡献指南](../../CONTRIBUTING.md) 中的 Issues 和 Discussions 参与，代码变更由唯一可写的上游合入。

新功能在 `main` 持续开发。1.0 的发布验收和补丁在受保护的 `release/1.0` 上进行，该系列的公开发行标签均来自这条维护线。

1.0.0 Android 发行包使用 `community` flavor 和 `com.memoswish.app`。原生壳提供应用标识、回调 scheme 和存储命名空间；Flutter 在恢复会话前核对身份。用户可连接自己的服务器，也可选择构建时配置的 HTTPS 公共服务器。配置与发现行为见 [Android 指南](../../apps/mobile/docs/ANDROID.md#连接与诊断构建策略)。

服务端可分别启用 `mcp-oauth` 和 `oidc`，编译和配置示例见[服务端说明](../../server/README.md)。源码暂留 `commercial-quota` 和 `commercial-saas` 两项遗留特性，均不在 1.0.0 发行构建中启用。后续将用显式资源限额替换遗留套餐逻辑。Android 的 `commercial` flavor 和旧云端开关也将退役，该 flavor 从未发行。

Rust 宿主通过 `memoswishd` 库组装服务和扩展路由，库 API 将继续保留。当前的 [Rust 宿主夹具](../../test/fixtures/daemon-host/)和 [Flutter 宿主夹具](../../apps/mobile/example/edition_host/)使用本仓库中的路径依赖。Flutter 夹具覆盖原生身份不匹配，相关宿主夹具与发行身份专用 CI 将退役。

App 的 SQLite FFI 库使用固定的 SQLite 3.53.4 源码。构建时由 `sqlite3` hook 调用 NDK 或宿主 C 编译器。版本和校验值见[来源记录](../../apps/mobile/third_party/sqlite/origin.json)，公有领域声明见 [NOTICE](../../apps/mobile/third_party/sqlite/NOTICE)。

<a id="社区版-10-分发与支持"></a>

## 1.0.0 分发与支持

- **一级支持（Tier 1，待最终验证）**的目标范围是 Linux x86_64 服务端发行包、单实例 SQLite 或 PostgreSQL 搭配本地磁盘、配置后的 `espeak-ng` 本地合成，以及签名的 Android APK。正式发行说明将列出通过验证的制品与部署方式。
- **二级支持（Tier 2）**包括 Linux aarch64 服务端发行包，以及 GHCR 的 linux/amd64、linux/arm64 镜像。CI 按架构构建和执行冒烟测试，维护者尽力提供支持。

[下载入口](../../README.zh-CN.md#下载与镜像仓库)列出服务端和 App 的发行仓库。1.0.0 正式制品将在验收和推广后通过 GitHub Releases 与 GHCR 分发。单维护者为最新 `1.x` 版本提供尽力支持，详见[支持政策](../../SUPPORT.md)。漏洞报告渠道见[安全政策](../../SECURITY.md)。
