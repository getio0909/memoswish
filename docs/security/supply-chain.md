# 依赖与安全例外

在仓库根运行 `make supply-chain-check`。第一步核对[结构化例外](exceptions.json)的截止时间、锁定版本、直接依赖和对应的 [cargo-deny 配置](../../deny.toml)。第二步使用 cargo-deny 0.20.2 检查整个 Rust 工作区的安全公告、重复依赖、许可和来源。

审查例外时，记录实际受影响的路径、缓解措施、上游状态和移除条件。过期或依赖关系变化时重新审查。[第三方清单](../licensing/README.md)另列 Dart 包及原生库的分发义务。
