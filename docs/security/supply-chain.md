# 依赖与安全例外

在仓库根运行 `make supply-chain-check`。第一步核对[结构化例外](exceptions.json)的截止时间、锁定版本、直接依赖和对应的 [cargo-deny 配置](../../deny.toml)。第二步使用 cargo-deny 0.20.2 检查整个 Rust 工作区的安全公告、重复依赖、许可和来源。

发布维护者负责台账中的三项公告例外（RSA、SQLite、Chrono）与两项许可例外（xxhash-rust、libfuzzer-sys）。到达 `expires_at` 的 UTC 时刻，检查即失败。Chrono 例外只覆盖台账所列的停止维护公告、版本和依赖关系，其他公告仍按默认规则检查。

审查例外时，记录实际受影响的路径、缓解措施、上游状态和移除条件。过期或依赖关系变化时重新审查。[第三方清单](../licensing/README.md)另列 Dart 包及原生库的分发义务。

服务端发布工作流按架构执行冒烟测试，并核验容器镜像的 SBOM 和来源证明。镜像属于[二级支持](../design/editions.md#社区版-10-分发与支持)。
