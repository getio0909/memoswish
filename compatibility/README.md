# 兼容性测试

冻结的协议示例、JSON Schema、数据库迁移和客户端解码器用于回归测试。数据库测试按 [matrix.json](matrix.json) 读取 SQLite 与 PostgreSQL 迁移，App 从[历史协议样本](history/)读取测试输入。添加迁移时应保留已有 SQL 的字节和校验和。

运行 `make server-check` 和 `make mobile-check` 检查当前实现；数据库升级还需运行 `make server-integration`。

每个检查点列出保留的文件路径和 SHA-256，包括协议样本、冻结的 Dart 消费端以及迁移 SQL。产品二进制的支持范围需要单独核对发行说明。

协议 2.16 的往返基线和协议 2.13 的导入身份基线均记录 `fixture_inputs_sha256`。往返基线的每个 `版本/名称` 对应 `compatibility/history/版本/protocol/fixtures/名称.json`；导入身份基线使用 2.13.0 的 `deck-pack.json` 和 `portable-deck-pack.json`。将仓库相对路径按字节排序，从仓库根目录依次执行 `sha256sum`，再对拼接后的输出（含每行末尾的换行）执行一次 `sha256sum`，即可复核输入摘要。
