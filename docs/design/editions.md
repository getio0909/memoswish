# 发行身份与产品边界

Memoswish 是持续开发的单一 Apache-2.0 开源产品。1.0.0 固定本次发行制品与支持范围，项目继续接收功能需求。公开仓成为代码上游前，请通过 [贡献指南](../../CONTRIBUTING.md) 中的 Issues 和 Discussions 参与，代码变更由唯一可写的上游合入。

新功能在 `main` 持续开发。每个次版本的发布验收和补丁在各自的维护线 `release/1.x` 上进行，例如 1.9 使用 `release/1.9`，该系列的公开发行标签均来自这条维护线。支持随最新次版本推进，1.0 线停在 1.0.4，1.1 线停在 1.1.0，1.2 线停在 1.2.0，1.3 线停在 1.3.0，1.4 线停在 1.4.0，1.5 线停在 1.5.1，1.6 线停在 1.6.0，1.7 线停在 1.7.0，1.8 线停在 1.8.0。停止支持的维护线不再保留分支，已发布的代码由版本标签保存。确需补丁时，先从该线最后一个标签重建同名分支。

Android 只保留 `community` flavor，沿用发行构建任务和 APK 文件名。iOS 的 `Runner` 和 `community` scheme 构建同一个应用。两端沿用应用标识 `com.memoswish.app`、OIDC 回调 `com.memoswish.app:/auth/callback` 和空存储命名空间。Flutter 在恢复会话前核对原生身份。同一 Android 应用可用相同签名和更高的 versionCode 覆盖升级。用户可连接自己的服务器，也可通过 `MEMOSWISH_DEFAULT_SERVER_URL` 为新安装配置 HTTPS 公共服务器。配置与发现行为见 [Android 指南](../../apps/mobile/docs/ANDROID.md#连接与诊断构建策略)。

服务端可分别启用 `mcp-oauth` 和 `oidc`，认证功能由编译特性和运行开关控制。部署方通过统一的[资源策略](../../server/README.md#资源策略)为各租户设定月度限额，默认只计量用量。

Rust 宿主通过 `memoswishd` 库组装服务和扩展路由。公开入口见 [crate 文档](../../server/crates/memoswishd/src/lib.rs)。工作区 doctest 检查宿主无法导入私有应用状态。

App 的 SQLite FFI 库使用固定的 SQLite 3.53.4 源码。构建时由 `sqlite3` hook 调用 NDK 或宿主 C 编译器。版本和校验值见[来源记录](../../apps/mobile/third_party/sqlite/origin.json)，公有领域声明见 [NOTICE](../../apps/mobile/third_party/sqlite/NOTICE)。

<a id="社区版-10-分发与支持"></a>

## 1.0.0 分发与支持

- **一级支持（Tier 1，待最终验证）**的目标范围是 Linux x86_64 服务端发行包、单实例 SQLite 或 PostgreSQL 搭配本地磁盘、配置后的 `espeak-ng` 本地合成，以及签名的 Android APK。正式发行说明将列出通过验证的制品与部署方式。
- **二级支持（Tier 2）**包括 Linux aarch64 服务端发行包，以及 GHCR 的 linux/amd64、linux/arm64 镜像。CI 按架构构建和执行冒烟测试，维护者尽力提供支持。

[下载入口](../../README.zh-CN.md#下载与镜像仓库)列出服务端和 App 的发行仓库。1.0.0 正式制品将在验收和推广后通过 GitHub Releases 与 GHCR 分发。单维护者为最新 `1.x` 版本提供尽力支持，详见[支持政策](../../SUPPORT.md)。漏洞报告渠道见[安全政策](../../SECURITY.md)。

[ADR 0093](../adr/0093-recut-stable-release.md)将预填公共实例的 Android APK 与自托管服务器纳入同一次 1.0.0 交付。新版 App 也可连接自选服务器。公开制品的支持范围、升级步骤与来源核验见[发行说明](../release/1.0.0.md)。
