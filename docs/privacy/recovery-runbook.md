# 分类保留与隐私恢复操作

## 分类维护

运营方保存有版本的策略 JSON，两个期限均为非负秒数，最大为十年。下例为演练值，不是生产推荐：

```json
{
  "version": 1,
  "api_metadata_after_expiry_seconds": 86400,
  "failed_tts_payload_after_schedule_seconds": 604800
}
```

API 期限从 expires_at 起算。失败 TTS 从原任务最近 available_at_ms 起算，同时要求任务 dead、无上传交接、无待处理/可交付请求者、无 uncertain provider 和 reserved 配额。清理只移除正文及暂存数据，保留幂等与结算证据。未决项交给既有恢复责任人处理，不能用增大 TTL 或耗尽重试预算把它当作完成。已发布语音的文本/时序属于仍使用的共享交付数据。

停止该安装全部 writer，使用已核实的绝对数据目录及配置。CLI 先取安装锁，不启动 daemon/worker，也不初始化密钥或资产目录。命令连接既有仓储，沿用其迁移检查，所以应先完成版本升级；预览只回滚候选处理事务，不是旧 schema 的只读诊断工具。

```bash
/opt/memoswish/memoswishd --config /srv/memoswish/memoswishd.toml \
  --data-dir /srv/memoswish/data retention-sweep \
  --tenant-id TENANT_ID --policy /secure/retention.json --limit 100
/opt/memoswish/memoswishd --config /srv/memoswish/memoswishd.toml \
  --data-dir /srv/memoswish/data retention-sweep \
  --tenant-id TENANT_ID --policy /secure/retention.json --limit 100 --apply
```

每次报告数据库观察时刻与各类候选数。重复执行至各类为零；一页的上限分别应用于每个类别，不能用一次成功推导全部积压已排空。跨租户由运营维护的租户清单逐个执行；名称前缀不授予任何删除范围。保留最近成功时间、退出码、分类候选、长期未决责任与失败原因分类，不记录正文或凭据。配置外部定时器在维护窗口停止 writer 后执行；本片没有自带 scheduler。锁冲突、SQL 错误、缺前提或未知策略字段都必须告警并重试，不应吞掉退出码。

完整 feed 页面、identity 和 OAuth 过期维护继续由现有 daemon 维护循环负责。学习历史、feed deliveries、历史世代、卡片/擦除墓碑和未决任务不参与本策略 TTL。隐私当前同意/撤回记录和单调修订同样不参与正文 TTL，沿用成员/账户生命周期擦除；快照外撤回证据另按抑制终止条件保留。认证父 refresh 保留至族过期。外部日志轮转、CDN、对象孤儿、设备导出文件及备份需要各自的执行证据，SQL 成功不代表这些副本已清。

APKG/DeckPack 导入沿用 内容导入 的终态清理：提交/失败清 SQL 暂存输入，语音后续交接终态清授权，不套用失败 TTS 期限。恢复中的工作区删除、成员离开和销户复用导入擦除事务，清输入/授权/回执/source_key 及后续交接、使旧 claim 失效，并释放未用预留。核实已提交账本和精确/未知上传责任仍在；unknown/uncertain 不得当作清理完成。成员离开或销户保留工作区共享内容及其他成员数据。

## 独立抑制记录

备份管理员在快照之外保存受控的顺序日志：操作身份、范围、顺序、提交观察点、原删除/撤销证据及恢复处理回执。可以由既有受控工单/审计系统记录；此工具不自动采集或替代该日志。记录不能含令牌、密码、provider 密文或提示正文。用既有认证加密/签名和访问控制保护完整性，快照摘要只是绑定恢复对象，不是日志签名。

为每个快照记录覆盖起点，为恢复记录确定最终已提交的目标序列。分页批次各自最多一百个动作，连续、无重复、无缺口；每页提交后的 checkpoint 保存在独立恢复记录中，丢响应时重放同一页后再推进。禁止把文件中自己的 through_sequence 当作独立覆盖证据。需要补齐所有快照之后生效的删除、销户、解绑、logout/API/MCP 撤销和用途撤回；不能只导出快照里已有墓碑。

支持动作：delete_workspace、leave_workspace、close_account、delete_card、revoke_sessions（账户及 through_auth_time）、revoke_api_token（tenant/user/token ID）、revoke_oauth_grant（tenant/user/grant ID）、unlink_identity（user/issuer/subject）。close_account 必须提供从销户日志取得的 identities 数组，每项含 issuer/subject；仅无外部身份时填空数组。快照可能早于账户注册，不能从旧快照反推该清单。close_account 不会猜测删除工作区；若旧快照仍有唯一 owner，先依据日志重放确已批准的工作区删除，或在隔离目标协调并单独审计 ownership，再重放销户。身份解绑按规范 issuer/subject，不能只按 provider 昵称判断。

withdraw_purpose：必须含 tenant_id、user_id、purpose（external_ai/external_tts/diagnostics/research）、version 和 recorded_at（原服务端 Unix 秒，不能晚于恢复数据库时间）。例如 `{"kind":"withdraw_purpose","tenant_id":"workspace","user_id":"account","purpose":"external_tts","version":"speech-v1","recorded_at":1794096000}`。重放只撤回，不授予；不要求当前部署仍使用原政策版本。账户修订递增使旧准入与持久工作失效，失效暂存输出清除，provider、未决费用和精确对象责任继续保留。重复撤回保留首次时间与修订；已删除范围不重建。日志的顺序与覆盖仍由独立恢复记录证明，不能在开放服务后任意重放旧撤回覆盖新选择。

## 隔离恢复与重放

1. 按[冷恢复指南](../operations/backup-restore.md)使用原二进制、迁移和密钥恢复到全新目标；核对快照及 SHA256SUMS。保持入口、邮件、provider、对象上传和所有 worker 关闭。PostgreSQL 还须停止所有指向恢复 DB 的 writer，目录锁不能代替集群隔离。
2. 核对独立日志覆盖、快照来源、备份最长年龄 `{{BACKUP_MAX_AGE}}`、清除周期 `{{BACKUP_PURGE_CADENCE}}` 及在途恢复。不能证明覆盖时保持隔离。
3. 使用含 分类保留 的受支持 binary 及快照原密钥升级隔离目标。将原快照 manifest.json 的 SHA-256 作为绑定标识；下例的摘要和序列从独立恢复记录取得，不能照抄演练值。

```json
{
  "version": 1,
  "snapshot_sha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
  "after_sequence": 20,
  "through_sequence": 21,
  "entries": [
    {"sequence": 21, "action": {"kind": "delete_workspace", "tenant_id": "erased-workspace"}}
  ]
}
```

```bash
/opt/memoswish/memoswishd --config /srv/memoswish-restored/learntokd.toml \
  --data-dir /srv/memoswish-restored/data restore-suppressions \
  --input /secure/restore/suppressions.json --snapshot-sha256 SNAPSHOT_MANIFEST_SHA256 \
  --after-sequence PREVIOUS_CHECKPOINT --through-sequence REQUIRED_CHECKPOINT
```

4. 任一序列、归属或动作错误会回滚整批。未知动作不能静默丢掉；遇到尚未建模的诊断正文清理等记录须保持隔离。用途选择撤回使用 withdraw_purpose；没有记录不能推断从未撤回。工具不负责验证文件签名、自动检测目标确为快照副本或开放网络。
5. SQL 重放完成仍不开放入口。按[既有 擦除清理 恢复流程](../operations/erasure-cleanup.md)恢复对象清理和上游撤销；当前没有独立 cleanup-only runner，daemon 启动还会恢复其他持久任务。使用该指南的无密文投影检查 pending/dead/blocked，dead 只用现有带 observed revision 的 requeue 命令处理。未知 PUT 回执、provider uncertain 和未结预留不能虚构完成。核实原始共享租户/成员保留范围。
6. 用原被撤销凭据验证拒绝，删除对象不可访问、卡片 ID 不能复用、已撤回用途不能重新准入或发布，重放同一批无重复副作用；验证保留的其他租户内容、学习历史与导出。抑制记录、备份来源、外部回执及验收结果都保存到独立恢复记录，经部署现有恢复放行流程后才开放服务。
7. 由备份系统验证到期快照及所有副本删除，覆盖离线/远端副本。抑制证据至少覆盖最旧可恢复点及全部在途恢复；在 `{{SUPPRESSION_EVIDENCE_END_CONDITION}}` 获证明前不回收。卡片墓碑永久保留。备份副本按部署方的保留策略清理。

真实日志接收方、提供者、对象版本、设备/系统备份及生产恢复均须另外演练；双库合成夹具不是这些系统的验收证明。
