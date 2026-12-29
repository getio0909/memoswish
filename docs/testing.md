# 测试指南

在仓库根目录运行 `make check`，依次检查 Rust 格式、Clippy、工作区测试以及 Flutter 格式、静态分析、测试和资源包。

| 命令 | 检查内容 |
| --- | --- |
| `make contracts-check` | 对比 Rust 生成的协议与仓库中的模式和示例，并运行 Flutter 契约测试 |
| `make mobile-android` | 用 JDK 21 和 Android SDK 编译 `community` 的 debug 和 profile APK |
| `cargo test --locked --manifest-path server/Cargo.toml --workspace --doc` | 运行 doctest，包括服务端库的私有 API 编译失败用例 |
| `make e2e-local` | 构建本地 daemon，通过实际 HTTP 连接运行客户端场景 |
| `ONNXRUNTIME_LIBRARY=…/libonnxruntime.so flutter test test/engine/practice_judge_test.dart` | 用真正的模型核对手写和录音；没有设置这个变量时跳过。CI 从 ONNX Runtime 的发布页下载 Linux 版并核对摘要 |
| `make supply-chain-check` | 核对依赖例外、来源、许可和公告 |

公开 CI 使用 nextest 的 `ci` 档位运行 Rust 工作区分片，普通用例每 30 秒报告慢测，120 秒终止。协议回放、OIDC JWKS 和 stdio 启动用例保留同一提示周期，180 秒终止。CI 另行运行工作区 doctest。

`make server-integration` 还需专用 PostgreSQL 测试库和 Redis 实例。设置 `MEMOSWISH_TEST_POSTGRES_URL` 和 `MEMOSWISH_TEST_REDIS_URL`。数据库用户需要建库权限，Redis 使用回环地址上的独立端口。测试会创建和清理数据库夹具并清空 Redis 脚本缓存。请安装与服务器主版本匹配的 PostgreSQL 客户端、sqlite3、espeak-ng、Node 24、GNU coreutils、binutils、Git 和 flock。CI 使用 PostgreSQL 17 和 Redis 7。服务端集成覆盖 SQLite 和 PostgreSQL 的资源策略，包括月度上限、在途预留和旧套餐迁移。
