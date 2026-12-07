# 单实例升级、恢复与排障

## 协调升级

在隔离验收实例核对新二进制与发布材料，记录旧二进制摘要、配置、密钥和 schema。关闭外部准入后停止全部写入者，等待正常排空。新二进制启动 embedded 时自动执行规范迁移。更完整的调度规则见[维护升级](maintenance-scheduling.md)，安装恢复沿用 [冷备份](backup-restore.md)。

升级到包含迁移 0043 的版本时，默认构建可沿用原配置，继续记录月度用量。旧版若曾从源码启用商业配额特性，请在升级前通过 `[resource_policy]` 配置之前生效的月度限额。具体步骤见[服务端资源策略](../../server/README.md#资源策略)。

以下变量均为操作者核对后的绝对路径。`LT_INSTALL` 是原实例目录，`LT_DATA` 是实际数据目录，`LT_BACKUP`、`LT_RESTORE` 是不存在的独立目的目录，`LT_BINARY` 是原精确二进制，`LT_CONFIG` 是原配置。快照必须使用相同工作目录和有效配置环境。配套 unit 清空继承的产品环境，只使用 TOML。其他部署若有环境注入，备份必须恢复同样的有效值。

```bash
set -euo pipefail
systemctl --user stop "memoswish-self-host@$LT_INSTANCE.service"
LT_MAIN_PID=$(systemctl --user show "memoswish-self-host@$LT_INSTANCE.service" -p MainPID --value)
test "$LT_MAIN_PID" = 0
```

```bash
set -euo pipefail
umask 077
scripts/backup-embedded "$LT_DATA" "$LT_BACKUP" --memoswishd "$LT_BINARY" --config "$LT_CONFIG"
(cd "$LT_BACKUP" && sha256sum --check --strict SHA256SUMS)
```

备份含明文秘密，放在私有目录并交既有加密备份系统。禁止打印配置和内容。新版本无法运行时保留失败现场与外部未决责任，通过旧精确二进制恢复完整旧快照。旧程序不能读取已经升级的新库，禁止手改已发布迁移或自动降级。

```bash
set -euo pipefail
install -m 700 "$LT_NEW_BINARY" "$LT_INSTALL/memoswishd.new"
mv "$LT_INSTALL/memoswishd.new" "$LT_INSTALL/memoswishd"
systemctl --user start "memoswish-self-host@$LT_INSTANCE.service"
```

夹具以同一构建执行受控替换/重启，schema 升级、旧记录与故障回滚由既有服务端迁移回归提供。

## 隔离恢复

```bash
set -euo pipefail
scripts/restore-embedded "$LT_BACKUP" "$LT_RESTORE" --memoswishd "$LT_BINARY"
(cd "$LT_RESTORE" && sha256sum --check --strict SHA256SUMS)
```

恢复仅发布新目录。首次运行前保持回环和关闭外部 provider，对照快照后独立删除/撤销日志重放[恢复抑制](../privacy/recovery-runbook.md)。缺覆盖证明时保持隔离。核对源数据、原密钥、登录、Token、媒体、学习投影/去重、墓碑和 pending 清理；冷备份 回归执行这些真实路径及坏摘要、错二进制、缺密钥、旧 migration、已有目的保护。PostgreSQL 恢复还要求同主版本客户端、空目的库和基础设施授权，PG 与文件系统没有跨资源原子提交。

需要手动启动恢复副本时，直接使用其原生安装锁，并显式指定新数据目录、快照配置和隔离监听地址。恢复副本绝不能使用源服务的有效环境覆盖。冷备份 的旧外部共享 flock 启动示例已更正。

## 排障

`LT_HEALTH` 为内部探针 URL。下面命令只输出探针状态，不读取密钥或配置。

```bash
set -euo pipefail
curl --fail --silent --show-error "$LT_HEALTH/livez"
curl --fail --silent --show-error "$LT_HEALTH/readyz"
systemctl --user show "memoswish-self-host@$LT_INSTANCE.service" -p ActiveState -p SubState -p MainPID -p Result
```

| 现象 | 检查和恢复 |
| --- | --- |
| live 200、ready 503 | 内部依赖采样、数据库访问/权限、role 所需能力；readiness 不以可选 AI/TTS 成败决定 |
| 安装目录锁冲突 | 查明同目录 serve、seed、token、stdio 或备份持有者，正常停机；不要删除/替换运行目录 |
| 配置/密钥预检失败 | 未知 TOML/环境键、secret 文件权限/链接、路径所有权；不删除旧 key 以触发新身份 |
| 公网仍为本地 owner | 立即关闭外部准入，改用 multi_tenant，确认匿名请求 401 后再开放 |
| OAuth challenge/Origin/Host 错误 | 固定 public URLs、hosts/origins 与证书域名一致，检查单一直接可信代理及覆盖的规范 IP 头 |
| 密码/邮件恢复不可用 | 核对 legacy/disabled/enabled 与 SMTP 配置，申请成功不能证明投递 |
| 无人声或 provider 失败 | 检查显式 eSpeak 引擎、程序可执行权限、任务原回执与 provider 告警 |
| backlog 显示低值但样本陈旧 | 先查 sample success/timestamp、unknown/future，NaN 保留未知；不据此宣布完成 |
| 恢复拒绝 | 保留源与失败证据，核对精确 binary、完整迁移/摘要/原 key/空目的和抑制日志，禁止覆盖重试 |

本地告警查询仅在 Prometheus 回环 listener 执行。日志检查只查看必要的英文错误类别，禁止将 TOML、Bearer、provider 请求正文或备份内容贴入公共 issue。
