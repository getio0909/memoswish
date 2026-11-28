# 维护调度与协调升级

## 升级步骤

1. 记录当前精确 binary/schema/配置组合及 PostgreSQL direct endpoint，关闭流量准入；向所有 API、worker、maintenance 和 embedded 实例发送正常关闭信号。等待 角色生命周期 原有排空期限与进程退出，核验没有旧 writer、恢复脚本或定时 CLI。不要只等待一个租约或看到瞬时空队列就继续。
2. 在无 writer 的状态按[备份恢复流程](backup-restore.md)保存数据库、资产 namespace 标记、配置和仍需解密的密钥；保留源安装。核对迁移账本与 checksum。暂停期间已知/未知 provider、PUT、擦除和配额责任不能手动置为成功或释放。
3. Horizontal 使用新二进制的 `memoswishd --config <config> migrate` 及 direct 数据库端点执行规范迁移/bootstrap。Embedded 由受安装目录锁保护的新二进制启动迁移。不要手改账本、跳号或修改已发布 SQL。
4. 迁移失败保持停机，检查账本和错误，修复原因后重试同一规范迁移；不要标记 success。SQLite 的 scope 列替换是原子事务，foreign_keys 保持开启；填充升级检查必须保留原 business ID、token、lease、预留与 FK。PostgreSQL 同样验证填充升级和失败回滚。
5. 先启动新 worker 和 maintenance，确认 startup/readiness、有限任务目录与当前 schema；再启动 API 并恢复流量。Embedded 启动后的同一生命周期执行注册与恢复。首次注册只创建缺失任务，已存在任务的 due/cursor/cycle 不重置。新擦除责任在原受理事务中令 queued 的墓碑/擦除维护项提前到期；running 租约、游标和业务重试预算不变。Worker 的恢复是 leased discovery，maintenance 不执行导入或语音生成。
6. 检查 queued/running、到期时间、cursor/cycle、有限错误标记及业务 blocked/dead/uncertain 责任。停止 owner 后，另一个副本只能在实际数据库时钟确认过期后接管；旧 owner 续约、接纳、SQL 修改、游标和 schedule 更新均应被拒绝。租约过期不代表外部操作已停止。
7. 若新组合无法运行，停止新进程并保留故障安装及外部责任证据；仅按已验证恢复流程恢复旧组合。不能把含新 maintenance scope 的数据库交回旧二进制或自动 down-migrate。恢复副本保持隔离，按[恢复抑制流程](../privacy/recovery-runbook.md)处理快照后的删除和撤销；不启用 provider 或后台发现。

## 分类保留注册与一次性执行

没有运营策略时不自动删除分类数据。策略文件沿用 [分类保留 分类政策](../privacy/retention-policy.md)，格式版本为 1：

```json
{
  "version": 1,
  "api_metadata_after_expiry_seconds": 2592000,
  "failed_tts_payload_after_schedule_seconds": 604800
}
```

示例期限只是运营方输入格式示例，不能作为默认策略；部署方必须按自身目的和政策填写。文件不含凭据或任意 SQL。先预览：

```bash
memoswishd --config <maintenance-config> retention-sweep --tenant-id <tenant> --policy <policy.json>
```

一次性 `--apply` 沿用有界批次并与该租户的 retention 调度权威互斥，不启用周期。若已有当前 owner，命令返回冲突，不能强制抢占。没有运行实例时，embedded CLI 持有既有安装目录锁；horizontal 命令同样保留本机安装目录锁，并使用 SQL 调度协调跨副本，不启动应用。

显式启用自动周期：

```bash
memoswishd --config <maintenance-config> retention-register --tenant-id <tenant> --policy <policy.json>
```

只有 maintenance 或 embedded all_in_one 配置可执行。注册本身不扫描、不 seed、不生成密钥/资产、不调用 provider；租户必须存在且未擦除，未知版本、非法期限或不同于既存的策略被拒绝。相同策略重复注册不重置进度。一次性 apply 留下未启用的任务身份，可用相同策略显式注册为自动周期。当前 CLI 不支持覆盖已有策略或删除最小接纳证据；策略变更需要另行受控迁移，不应直接修改 SQL 绕过约束。

每次调用每类最多处理一页业务；成功非空发现后立即 eligible，下一次调度可续页。空尾页重置周期后若原恢复权威仍有责任，同次调用最多重新领取一次并扫描头页；peer 获胜即停止。真正空闲与错误重试仍按原 cadence 等待。正常周期不消耗业务重试预算；失败保留可发现性与原业务证据。活跃、无限期、reserved、uncertain、刷新族和最小证据保护沿用原规则。解析页复用 解释预算 的未尝试责任释放及过期正文清理，持久游标跨周期推进，未知费用保留。诊断发现先提交 maintenance 接纳回执，再用 0032 捕获的原凭据/世代及当前同意重新复核，事务提交一次发送标记后才联网；重启不重发已标记报告。0032 前缺少原授权的诊断记录保留到原 TTL，不自动发送。密码挑战到期页属于 maintenance 角色，删除及调度完成同事务提交。

## 运行与观测边界

cadence 为继承的 60 秒，lease 为继承的 300 秒，heartbeat 为 lease/3；使用非突发 Skip，未引入第三个独立时间常量或第二个关闭期限。业务操作使用自己的原有 lease。扫描器只持有发现/接纳责任，必须先停止心跳、完成 fenced release，再启动该页业务。每进程每类最多一页在途，逐项使用 OperationTracker 与原业务 claim，单项业务失败继续同页其余已接纳项；慢 provider 不占维护租约或阻塞其他类别。父等待者取消后许可仍随正在执行的子任务保留。关闭准入后尚未开始的单项留给后续持久恢复，已开始项继续排空。扫描失败保留已提交游标并节流；业务失败在原业务围栏事务内用数据库时钟写入 availability（now + 既有 CADENCE_MS，已有更长上传延迟继续保留），先前已接纳的 peer 也不能提前重试；扫描级错误仅用新领取的维护凭据尝试记录，不能修改 peer 的在途扫描。导入瞬态失败、终态清理及未完成跟进同样复用父业务可用时间，清理校验精确 attempt 与终态父任务，跟进保留原回执优先级；没有新增租约。崩溃未提交失败事务时，原 running lease 到期仍立即可接管，不追加错误节流。进程强杀仍从持久业务责任恢复。SQL 页在同一事务内验证租约、执行修改并推进 schedule。

`maintenance_tasks` 是配置/延续，`maintenance_admissions` 是最小单项移交回执，没有独立租约或待执行状态，恢复来源仍是业务记录。维护空页和成功周期均不证明擦除或 provider 完成。只把有限 task-kind、page_ok/page_error 提交 运行指标，不以 tenant/user/task ID 为指标标签。
