# Changelog

## [Unreleased]

## [1.0.3]

首个正式版本为 1.0.3（Android 1.0.3+7）。旧候选与正式标签（含 1.0.1 与 1.0.2）已归档，对应草稿从未公开。[双语发行说明](docs/release/1.0.3.md)

### 支持范围

- **Tier 1（待最终验证）**。Linux x86_64 服务端 tarball、使用 SQLite 或 PostgreSQL 与本地磁盘的单实例部署、配置后的 `espeak-ng` 本地合成，以及预填公共实例的签名 Android APK。
- **Tier 2（尽力支持）**。Linux aarch64 服务端 tarball 和 GHCR 多架构 OCI 镜像（`linux/amd64`、`linux/arm64`），由 CI 构建并逐架构进行冒烟测试。
- 1.0.3 的支持范围之外包括支付、应用商店分发、iOS、桌面 App、macOS 和 Windows 服务端归档、水平扩展与高可用、S3、Redis profile、特定身份提供者、多设备草稿合并和额外的物理音频场景。

### 新增

- App 新增默认关闭的「AI 助手」。配置 OpenAI 兼容提供方并同意后，手机直连提供解释、更多例句和句子检查。密钥保存在设备安全存储中，例句可保存为私有卡组草稿。[ADR 0089](docs/adr/0089-phone-direct-ai.md)
- 社区支持公开分享、匿名预览、登录后加入及带署名的 DeckPack。新增概念搜索与命中证据、卡组试刷三张、逐卡报告，以及 MCP 发布提案与人工确认。
- 社区副本可原地更新，先看逐卡差异，匹配的卡保留复习记录。加入前可提示在目标工作区可验证归属的重叠卡组。
- App 支持按构建预填服务器进行开户和切换。服务端支持剥离安装路径的 HTTPS 代理，包括 OAuth 发现与 OIDC 回调。
- Android 学习页和社区预览可用本机离线语音点读标记了语言的词句，学习页新增默认关闭的听读模式。iOS 社区预览可用系统语音点读。卡片语言标记随社区复制、原地更新及 DeckPack 导入导出保留。[ADR 0087](docs/adr/0087-on-device-pronunciation.md)
- 卡片标题、正文和引文可附带发音录音。点读和听读优先播放录音，缺少录音或播放失败时回退到本机文字转语音。录音随 DeckPack 和社区版本交付。[ADR 0091](docs/adr/0091-recorded-pronunciation.md)
- 社区实例可选择启用 ElevenLabs，在用户同意后为运营者批准的公开快照生成词句发音，按部署每月和账户每日限制合成字符数。App 依次尝试录音、本机文字转语音和服务端语音。[ADR 0092](docs/adr/0092-community-server-pronunciation.md)
- 开放注册的托管实例可通过 App 或网页 `/signup` 开户。服务端将当前隐私告知、条款和成年地区确认与账户一并提交。OAuth 登录页可链接到注册页。[ADR 0094](docs/adr/0094-hosted-consent-and-web-signup.md)

- [Docker Compose 快速安装](deploy/compose/README.zh-CN.md)使用 Tier 2 服务端镜像，提供本机体验、Caddy 自动 HTTPS、可选 PostgreSQL 17 和维护模式。配套脚本可初始化部署、引导创建所有者、执行冷备份与恢复。
- [服务端发布](README.md#downloads-and-mirrors)通过 CI 构建和验证双架构 tarball，提供各架构的 CycloneDX SBOM、部署与恢复工具包、校验和和 Sigstore 构建来源证明，并生成包含各平台 Debian 软件包及其对应源码材料的 OCI 镜像。正式推广使用预先暂存并验证的发布文件和镜像，不重新构建。

### 变更

- 服务端为 `1.0.3`，App 为 `1.0.3+7`（Android versionCode 7），HTTP JSON 协议为 `2.36.0`。
- 忆刷采用 Apache-2.0 许可，作为单一开源产品持续开发。运行时资源策略见[开源与支持范围](docs/design/editions.md)。
- App 新安装默认跟随系统语言，可改选中文或英文。升级保留可识别的旧选择。诊断等低频项目移至折叠的「高级」设置，「关于」显示当前服务器版本，离线时标注缓存时间。
- 社区、我的、设置和卡组预览采用更紧凑的布局。学习偏好可独立调整卡片文字大小。内置解释入口显示「要点整理」，模型响应显示 AI 来源。
- 学习卡正反面在竖屏共用底部「重点 · 翻转 · 更多」操作栏，支持轻扫换卡、正文优先滚动和回看翻面。冷启动可先显示账户范围内的本地卡，再等服务器策略与学习流确认。
- 学习卡背面顶部显示标题和阅读进度，全部内容和示例在同一滚动区。细滚动条在滚动停止后自动隐藏，文末显示署名，若有下一张卡则提示轻扫换卡。
- 未登录的新用户体验重做：社区首屏卡片改用与学习页一致的底部「加入 · 翻转 · 更多」操作栏，「关注卡组」移入「更多」；长卡滚到底后可继续上滑换卡。访客刷流按界面语言优先显示同语言卡组（协议 2.36）。登录与注册表单统一左缘对齐，注册确认项移到账户信息之后，未完成时说明原因，错误显示在提交按钮旁。学习页与「我的」页在未登录时给出说明和入口，「我的」页可切换界面语言。设置与未登录页显示 App 版本。选择工作区页先列工作区，「重试」仅在出错后显示。
- 登录后，学习流中的社区预览沿用学习卡布局，可加入、继续学习或更新已有副本。新推荐优先匹配当前界面语言，也会推荐其他符合条件的卡组。

- 继续使用 `MEMOSWISH_*` 环境变量。服务启动时会拒绝旧的 `LEARNTOK_*` 变量，即使变量为空。升级前请按[冷备份与恢复指南](docs/operations/backup-restore.md)保存数据库、本地资产、有效配置、原密钥和原二进制文件，再按[部署指南](docs/operations/deployment.md)迁移并检查就绪状态。
- Linux x86_64 原生服务端使用固定摘要的 Rust 1.100.0 Debian 12 Bookworm 镜像构建，预检允许的最高 glibc 符号版本为 2.36。公开候选版和发布演练中的 x86_64 归档实际最高符号需求为 `GLIBC_2.34`，已在 Debian 12 Bookworm 做冒烟测试、在 Ubuntu 22.04 验证加载。最终 tarball 仍需逐架构复测。
- Android 发行包的应用 ID 为 `com.memoswish.app`。不同 ID 的会话、缓存和待同步数据不会自动迁移。同一 ID 的后续覆盖升级需要保留签名证书并递增 versionCode。完成验收与推广后，[正式发行](README.md#downloads-and-mirrors)将通过 GitHub Releases 提供签名 APK、校验和与构建来源证明。签名证书的 SHA-256 指纹为 `02d225adfd0e613904aa73a0838c281b535e87e288c7aa31575fc76a6c5a331b`。
- Flutter App 的 SQLite 原生资产改用固定的上游 SQLite 3.53.4 amalgamation 源码编译。构建校验源码的 SHA3-256，许可清单与 APK 发布材料记录相应散列。
- 更新首批兼容的 Flutter 和 Rust 依赖。Chrono 的供应链例外移除了 `rmcp` 父依赖。`flutter_web_auth_2`、`base64`、`prost`、`quick-xml` 和 `http-range-header` 的下一轮不兼容升级延至 1.0.1 之后。

### 安全

- 将服务端邮件依赖 `lettre` 升级至 `0.11.26`，纳入 RUSTSEC-2026-0665 至 RUSTSEC-2026-0669 的上游修复。
- 更新服务端锁文件中的 `ecdsa` 至 `0.17.1`，并将 `serde`、`serde_core` 和 `serde_derive` 同步更新至 `1.0.230`，替换 crates.io 已撤回的版本。
- OIDC 验签使用 AWS-LC，出站 TLS 优先混合密钥交换。[供应链与 TLS](docs/security/supply-chain.md)
- 将 `serde_json` 升级到 `1.0.157` 以修复安全公告涉及的问题。完善公共注册防滥用与相关资源控制。

### 修复

- 移动端导入 DeckPack 或 APKG 后立即显示新卡组的第一页并重置滚动位置。加载失败时提供支持无障碍的中英文提示，用户可以重试加载该页，无需再次导入。
- 修复依赖安全公告涉及的版本，将 `curve25519-dalek` 升至 `5.1.0`（RUSTSEC-2026-0620）、MCP 互操作测试使用的 `cross-spawn` 升至 `7.1.2`（GHSA-ghv9-86vm-4v8m）、测试用 MCP Inspector 升至 `2.17.0`（GHSA-v2gx-m79c-pvxj）。服务端锁文件也将已撤回的 `pin-project-lite 0.2.17` 更新为 `0.2.19`。

### 维护与安全

项目由一位维护者为最新 `1.x` 版本提供尽力支持。支持随最新次版本推进，旧次版本没有回补承诺，响应时间和支持期限见[支持政策](SUPPORT.md)。请通过[安全政策](SECURITY.md)列出的 GitHub 私密漏洞报告渠道提交安全问题。

## [1.0.0]

归档，草稿未公开。[发行说明](docs/release/1.0.0.md)
