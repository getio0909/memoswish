# 忆刷 Memoswish

[English](README.md)

[![Server CI](https://github.com/getio0909/memoswish/actions/workflows/server.yml/badge.svg)](https://github.com/getio0909/memoswish/actions/workflows/server.yml) [![App CI](https://github.com/getio0909/memoswish/actions/workflows/mobile.yml/badge.svg)](https://github.com/getio0909/memoswish/actions/workflows/mobile.yml) [![Hosts CI](https://github.com/getio0909/memoswish/actions/workflows/hosts.yml/badge.svg)](https://github.com/getio0909/memoswish/actions/workflows/hosts.yml) [![License](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)

官网与文档：<https://getio0909.github.io/memoswish-website/zh-cn/>

忆刷是一款单一的 Apache-2.0 开源闪卡微学习应用，目前处于 1.0 候选版阶段，并将持续公开开发。它把复习卡片排成可上下滑动的信息流，卡片可以自己做，也可以从 Anki 卡组导入。你读卡、听朗读、提交反馈，服务端据此安排复习。设备断网时，客户端把待发送的学习记录存在本机。除了 Flutter 客户端，其他程序也能通过 HTTP 或 MCP 访问服务端。

本仓库是忆刷公开源码、Issue、变更讨论和产品安全报告的**公开主仓库**。在完成单一公开上游切换（OPEN7）前，所有代码变更均经由唯一可写上游合入后再同步至公开仓库；请在本仓库提交 [Issue](https://github.com/getio0909/memoswish/issues) 或参与 [Discussions](https://github.com/getio0909/memoswish/discussions)，暂不接收直接的 Pull Request。拆分的 [`getio0909/memoswish-server`](https://github.com/getio0909/memoswish-server) 和 [`getio0909/memoswish-app`](https://github.com/getio0909/memoswish-app) 是只读组件镜像，其 GitHub Releases 作为服务端和 Android 发行包的下载位置（当前仅服务端已公开 `v1.0.0-rc.1`，客户端发行版列表为空；最终 `1.0.0` 二进制文件与签名 Android APK 将在资格验证并推广后发布）。

忆刷采用 Apache-2.0 许可，作为单一开源产品持续维护。Flutter 客户端可连接自托管服务端，也可通过[构建配置](apps/mobile/docs/ANDROID.md#连接与诊断构建策略)提供公共服务器入口。服务端默认使用 SQLite 和本地文件，也支持 PostgreSQL、兼容 S3 的对象存储和多租户认证。详见[官网文档](https://getio0909.github.io/memoswish-website/zh-cn/)。

## 下载与镜像仓库

当前公开的服务端下载为 `v1.0.0-rc.1`，客户端发行版列表目前为空。最终 `1.0.0` 官方二进制文件与签名 Android APK 将在资格验证并推广后仅通过 GitHub Releases 与 GHCR 发布，不上架 Google Play、F-Droid、App Store 或其他应用商店：

- [官网下载页](https://getio0909.github.io/memoswish-website/zh-cn/download/) — 当前 RC 状态、发行包下载链接与签名验证命令
- [服务端发行版](https://github.com/getio0909/memoswish-server/releases) — 当前提供 `v1.0.0-rc.1`；最终 `1.0.0` Linux 压缩包（`x86_64` 为 Tier 1，资格待验；`aarch64` 为 Tier 2，尽力支持）、CycloneDX SBOM、校验和及 GHCR 多架构容器镜像文档（Tier 2，尽力支持）将在资格验证并推广后发布（只读镜像：[`getio0909/memoswish-server`](https://github.com/getio0909/memoswish-server)）
- [客户端发行版](https://github.com/getio0909/memoswish-app/releases) — 尚无公开版本；最终 `1.0.0` 单一签名 Android APK（`com.memoswish.app`，Tier 1，资格待验）将在资格验证并推广后发布（只读镜像：[`getio0909/memoswish-app`](https://github.com/getio0909/memoswish-app)）

## 在本机试用

准备好 Rust、Cargo、C/C++ 编译工具、CMake 和 GNU Make，然后在仓库根目录启动服务端，让终端保持运行。

```sh
make run-server
```

另开一个终端，运行 `curl --fail http://127.0.0.1:8787/v1/server-info` 查看服务信息。单用户服务默认只监听本机回环地址，无需登录。要让其他人访问，请按[自托管指南](docs/operations/self-hosted.md)配置认证和访问入口。

客户端使用 Flutter 3.47.9。在有图形桌面的 Linux 机器上，先安装 Flutter 桌面编译工具和 libsecret 开发包，再运行以下命令。

```sh
cd apps/mobile
flutter pub get
flutter run -d linux
```

如果客户端和服务端在同一台机器上，在连接页填入 `http://127.0.0.1:8787`。Android 客户端也可以从源码构建，步骤见 [Android 指南](apps/mobile/docs/ANDROID.md)。

## 仓库目录

| 目录 | 内容 |
| --- | --- |
| [server/](server/) | Rust 服务端、配置示例与数据库迁移 |
| [apps/mobile/](apps/mobile/) | Flutter 客户端与各平台的原生入口 |
| [protocol/](protocol/) 和 [compatibility/](compatibility/) | 接口数据结构、请求示例和兼容性测试样本 |
| [deploy/](deploy/) | 系统服务、反向代理和监控配置 |
| [test/](test/)、[scripts/](scripts/) 和 [brand/](brand/) | 独立服务端宿主、开发工具和共用品牌信息 |
| [docs/](docs/) | 部署运维、隐私政策模板和开发参考 |

运行 `make help` 可查看开发命令。

## 贡献、支持与安全

- 请在本仓库提交产品相关的 [Issue](https://github.com/getio0909/memoswish/issues) 或参与 [Discussions](https://github.com/getio0909/memoswish/discussions)，参与前请阅读[贡献指南](CONTRIBUTING.md)。在完成单一公开上游切换（OPEN7）前，代码变更经由唯一可写上游合入，暂不接收直接的 Pull Request（仅涉及网站的 Pull Request 欢迎提交至 [`getio0909/memoswish-website`](https://github.com/getio0909/memoswish-website)）。贡献按 Apache-2.0 接收，DCO sign-off 自愿，无需签署 CLA。
- 查阅[支持说明](SUPPORT.md)了解求助渠道，查阅[维护者说明](MAINTAINERS.md)了解维护范围（单维护者对最新 `1.x` 版本尽力维护）。
- 参与社区讨论与协作请遵守[行为准则](CODE_OF_CONDUCT.md)（[官方简体中文译本](https://www.contributor-covenant.org/zh-cn/version/2/1/code_of_conduct/)）。
- 发现安全漏洞请按[安全政策](SECURITY.md)私下报告。

## 许可证

忆刷按 [Apache License 2.0](LICENSE) 授权。依赖组件的许可与署名见[第三方声明](THIRD_PARTY_NOTICES.txt)。仓库中的品牌图稿同样采用该许可证。根据其第 6 条，该许可证不授予将 Memoswish 名称或标志用作商标的权利。
