# 擦除清理升级与恢复

当前适配器在事务提交后同步尝试执行每个清理操作一轮，执行失败或 claim 不可领取时返回 202，全部完成才返回 204。没有独立的 HTTP 擦除等待时限；PUT 的 60 秒调用方等待、300 秒 erasure claim 租约及每分钟维护周期都不是此请求的截止时间。请求延迟取决于仓储和外部存储/撤销调用，不保证在固定时间内返回。测试须通过持久状态投影或受控 worker 核验 complete/succeeded 及实际清理效果，不能以响应速度、固定等待或单独的 202/204 证明完成。

## 升级与回退边界

1. 停止全部 API、worker、maintenance 和直接写对象的旧程序，排空已准入 PUT；不能让旧二进制与新 worker 并存。
2. 按 [备份流程](backup-restore.md) 保存数据库、对象根目录及 `.learntok-store-id`、provider 配置与原解密密钥。不要在待撤销项仍存在时轮换到无法解密的配置。
3. 单独启动新二进制完成迁移，然后恢复服务。原租户 job/asset/quota 身份不重写。旧无租户/已删租户责任也进入统一工作表。
4. 新模式移除 drain_until_ms，并禁止直接删除擦除操作。旧 worker 的窗口初始化和删除均失败；这不是混合版本运行支持。迁移 SQL 失败整体回滚，调查原因后重启，不删除未知 migration 记录。

回退须恢复完整的匹配数据库/对象/密钥快照，继续停掉 writer，并按删除重放政策核对快照后的擦除。仅回退可执行文件或恢复旧快照不能保持撤销和完成证据。

## 诊断与重排

只在受控数据库连接中读取下列无密文诊断投影；不要 SELECT body，也不要把凭据和数据库 URL 放进日志。

```sql
SELECT e.id, e.partition_id, j.work_scope, e.progress, e.revision,
       j.state, j.attempts, j.max_attempts, e.total_attempts,
       j.lease_until_ms, e.assets_ack
FROM account_erasure_jobs e
JOIN background_jobs j ON j.tenant_id=e.partition_id AND j.id=e.id
WHERE j.kind='erasure'
ORDER BY e.id;
```

partition_id 为空且 work_scope=account 的操作只撤销账户上游凭据，不扫资产。租户操作只有 purge_assets 和已提交墓碑同时成立才有资产权限。blocked 表示外部结果或前提未解决；dead 表示执行预算耗尽，永久保留并继续可发现，不会被周期清扫自动重置。

恢复原 provider 配置、解密密钥、物理存储 namespace 和权限，核对未决外部结果后，使用刚读到的 revision 重排 dead 操作：

```bash
memoswishd --config /path/to/config.toml erasure-requeue \
  --job-id opaque-operation-id --expected-revision 10
```

命令在连接仓储和执行迁移前取得现有安装目录锁，并持有至进程退出；即使 job ID 无效也先检查锁。需先停止同安装的 daemon，不能绕过在线目录锁。命令只连接仓储并做比较更新，不运行 AppState 启动清理，也不修改外部结果。修订已变化、工作仍活跃或已完成时拒绝；重排不清除累计尝试次数、对象版本、撤销凭据或计费证据。后续 maintenance 负责执行。

`content-orphan-report` 也先取得同一安装目录锁，再打开只读数据库快照；必须提供已有的 data_dir，不创建缺失目录、不迁移、不初始化安装。离线配置命令不连接仓储，冷备份/恢复脚本已在外层持有同一目录锁，不能让其配置快照子命令再次申请锁。

unknown PUT/provider 不能根据经过时间、对象存在或空列表手动改成成功；须从原请求的精确结果核对。失去 PUT 回执且无法证明实际版本时，操作继续 blocked，可能耗尽为 dead。擦除清理 没有新增“强制完成”命令。未知 provider 计费保留 合成任务 预留与 uncertain 证据，不自动退款；真实 provider 核账与结果修复需要独立的受控操作。

## 墓碑及物理边界

每轮维护以持久游标选择至多 100 个墓碑，发现或复用同一 erasure 工作。已完成工作重新排入核对，dead 保持待人工修复。对象证据逐页读取；DELETE 前保存 cleanup_pending，丢响应后重试同一 namespace/key/version。已发布身份永久保留，不能用普通 orphan GC 删除活跃租户资产。

所有受管理租户 PUT 先在 SQL 登记，失败即不发外部请求。调用方取消或 60 秒等待超时后，原后台任务仍负责回执与补偿；shutdown 超时留下可重启发现的责任。未知写入阻止前缀清扫和完成。精确对象处理完才扫描历史版本、删除标记及磁盘临时文件，完整目录前缀保留相似租户名和 shared 对象。

直接写桶程序、外部备份、CDN、日志及用户导出副本不属于本执行器的完成证明。部署方必须停止直接写者，按相应保留政策处理其他副本。
