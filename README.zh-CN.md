# 忆刷 Memoswish

[English](README.md)

[![Server CI](https://github.com/getio0909/memoswish/actions/workflows/server.yml/badge.svg)](https://github.com/getio0909/memoswish/actions/workflows/server.yml) [![App CI](https://github.com/getio0909/memoswish/actions/workflows/mobile.yml/badge.svg)](https://github.com/getio0909/memoswish/actions/workflows/mobile.yml) [![License](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)

忆刷把复习卡片排成可上下滑动的信息流。卡片可以自己做，也可以从 Anki 卡组导入。你读卡、听朗读、提交反馈，服务端据此安排复习。设备断网时，客户端把待发送的学习记录存在本机。除了 Flutter 客户端，其他程序也能通过 HTTP 或 MCP 访问服务端。

社区版和商业版的源码都在这里。社区版连接自托管服务器，商业版还能连接配置好的托管服务。两个版本的应用标识、登录回调和本地存储各自独立，可以并排安装。服务端默认使用 SQLite 和本地文件，也支持 PostgreSQL、兼容 S3 的对象存储和多租户认证。详见[版本说明](docs/design/editions.md)。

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

如果客户端和服务端在同一台机器上，在连接页填入 `http://127.0.0.1:8787`。Android 的两个版本都可以从源码构建，步骤见 [Android 指南](apps/mobile/docs/ANDROID.md)。

## 仓库目录

| 目录 | 内容 |
| --- | --- |
| [server/](server/) | Rust 服务端、配置示例与数据库迁移 |
| [apps/mobile/](apps/mobile/) | Flutter 客户端、各平台的原生入口和独立宿主示例 |
| [protocol/](protocol/) 和 [compatibility/](compatibility/) | 接口数据结构、请求示例和兼容性测试样本 |
| [deploy/](deploy/) | 系统服务、反向代理和监控配置 |
| [test/](test/)、[scripts/](scripts/) 和 [brand/](brand/) | 独立服务端宿主、开发工具和共用品牌信息 |
| [docs/](docs/) | 部署运维、隐私政策模板和开发参考 |

运行 `make help` 可查看开发命令。修改服务端、客户端或协议前，请先阅读[贡献指南](CONTRIBUTING.md)。

## 项目主页与下载

[项目网站](https://getio0909.github.io/memoswish-website/)上有产品介绍。[服务端镜像仓库](https://github.com/getio0909/memoswish-server)提供[服务端发行包](https://github.com/getio0909/memoswish-server/releases)和容器镜像，[客户端镜像仓库](https://github.com/getio0909/memoswish-app)同步 Flutter 客户端源码。

两个版本均按 [Apache License 2.0](LICENSE) 授权。依赖组件的许可与署名见[第三方声明](THIRD_PARTY_NOTICES.txt)。
