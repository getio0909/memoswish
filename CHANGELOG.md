# Changelog

## [Unreleased]

- 主线服务端进入 `1.1.0-dev`，App 进入 `1.1.0-dev+3`。社区 1.0 的发布与维护在 `release/1.0` 分支继续。
- 主线新增社区卡组目录、版本分享与复制、匿名及登录刷流和账户刷流偏好。HTTP JSON 线协议为 `2.24.0`。DeckPack 和便携包的 `content` 可携带卡组级 `community_notice`，记录公开作品版本来源和完整署名，空卡组也会保留这些信息。
- 忆刷采用 Apache-2.0 许可，作为单一开源产品持续开发。1.0.0 固定本次交付的制品与验收范围，后续版本继续接收功能需求。
- 请通过 [贡献指南](CONTRIBUTING.md) 中的 Issues 和 Discussions 报告问题或提出建议。公开仓成为代码上游前，代码变更统一由唯一可写的上游合入。贡献按 Apache-2.0 接收，DCO 签署自愿。
- Android 构建可通过 `MEMOSWISH_DEFAULT_SERVER_URL` 提供公共服务器入口。留空或使用无效地址时，应用显示自托管地址输入框。[Android 构建指南](apps/mobile/docs/ANDROID.md#连接与诊断构建策略)

## [1.0.0]

1.0.0 仍处于发布准备阶段。服务端版本为 `1.0.0`，Android App 版本为 `1.0.0+2`（versionName `1.0.0`、versionCode `2`），HTTP JSON 协议为 `2.23.0`。

### 支持范围

- **Tier 1（待最终验证）**。Linux x86_64 服务端 tarball、使用 SQLite 或 PostgreSQL 与本地磁盘的单实例部署、配置后的 `espeak-ng` 本地合成，以及签名的 Android APK。
- **Tier 2（尽力支持）**。Linux aarch64 服务端 tarball 和 GHCR 多架构 OCI 镜像（`linux/amd64`、`linux/arm64`），由 CI 构建并逐架构进行冒烟测试。
- 1.0.0 的支持范围之外包括托管服务、支付、应用商店分发、iOS、桌面 App、macOS 和 Windows 服务端归档、水平扩展与高可用、S3、Redis profile、特定身份提供者、多设备草稿合并和额外的物理音频场景。

### 新增

- [Docker Compose 快速安装](deploy/compose/README.zh-CN.md)使用 Tier 2 服务端镜像，提供本机体验、Caddy 自动 HTTPS、可选 PostgreSQL 17 和维护模式。配套脚本可初始化部署、引导创建所有者、执行冷备份与恢复。
- [服务端发布](README.md#downloads-and-mirrors)通过 CI 构建和验证双架构 tarball，提供各架构的 CycloneDX SBOM、部署与恢复工具包、校验和和 Sigstore 构建来源证明，并生成包含各平台 Debian 软件包及其对应源码材料的 OCI 镜像。正式推广使用预先暂存并验证的发布文件和镜像，不重新构建。

### 变更

- 继续使用 `MEMOSWISH_*` 环境变量。服务启动时会拒绝旧的 `LEARNTOK_*` 变量，即使变量为空。升级前请按[冷备份与恢复指南](docs/operations/backup-restore.md)保存数据库、本地资产、有效配置、原密钥和原二进制文件，再按[部署指南](docs/operations/deployment.md)迁移并检查就绪状态。
- Linux x86_64 原生服务端使用固定摘要的 Rust 1.99.1 Debian 12 Bookworm 镜像构建，预检允许的最高 glibc 符号版本为 2.36。公开候选版和发布演练中的 x86_64 归档实际最高符号需求为 `GLIBC_2.34`，已在 Debian 12 Bookworm 做冒烟测试、在 Ubuntu 22.04 验证加载。最终 tarball 仍需逐架构复测。
- Android 发行包的应用 ID 为 `com.memoswish.app`。不同 ID 的会话、缓存和待同步数据不会自动迁移。同一 ID 的后续覆盖升级需要保留签名证书并递增 versionCode。完成验收与推广后，[正式发行](README.md#downloads-and-mirrors)将通过 GitHub Releases 提供签名 APK、校验和与构建来源证明。签名证书的 SHA-256 指纹为 `02d225adfd0e613904aa73a0838c281b535e87e288c7aa31575fc76a6c5a331b`。
- Flutter App 的 SQLite 原生资产改用固定的上游 SQLite 3.53.4 amalgamation 源码编译。构建校验源码的 SHA3-256，许可清单与 APK 发布材料记录相应散列。
- 更新首批兼容的 Flutter 和 Rust 依赖。Chrono 的供应链例外移除了 `rmcp` 父依赖。`flutter_web_auth_2`、`base64`、`prost`、`quick-xml` 和 `http-range-header` 的下一轮不兼容升级延至 1.0.0 之后。

### 修复

- 移动端导入 DeckPack 或 APKG 后立即显示新卡组的第一页并重置滚动位置。加载失败时提供支持无障碍的中英文提示，用户可以重试加载该页，无需再次导入。
- 修复依赖安全公告涉及的版本，将 `curve25519-dalek` 升至 `5.1.0`（RUSTSEC-2026-0620）、MCP 互操作测试使用的 `cross-spawn` 升至 `7.1.2`（GHSA-ghv9-86vm-4v8m）、测试用 MCP Inspector 升至 `2.17.0`（GHSA-v2gx-m79c-pvxj）。服务端锁文件也将已撤回的 `pin-project-lite 0.2.17` 更新为 `0.2.19`。

### 维护与安全

项目由一位维护者为最新 `1.x` 版本提供尽力支持。支持随最新次版本推进，旧次版本没有回补承诺，响应时间和支持期限见[支持政策](SUPPORT.md)。请通过[安全政策](SECURITY.md)列出的 GitHub 私密漏洞报告渠道提交安全问题。
