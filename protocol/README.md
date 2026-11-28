# protocol/ — 前后端契约（生成物）

**不要手改本目录。** 所有文件由 [`server/crates/memoswish-protocol`](../server/crates/memoswish-protocol/src) 生成：

```bash
make contracts
```

在仓库根运行上述命令可同时刷新 JSON 和本页。单独导出 Schema 和 fixture JSON 时，使用 `memoswishd schema export --out <目录>`。

| 目录 | 内容 | 使用方 |
| --- | --- | --- |
| `schemas/` | JSON Schema（Draft 2020-12），每个公开类型一份 | 文档、第三方客户端、AI Agent |
| `fixtures/` | 确定性示例载荷 | 服务端 `committed_contracts_are_up_to_date` 测试；App `test/contract/` 契约测试 |

协议说明与演进规则见 [docs/protocol.md](../docs/protocol.md)。
