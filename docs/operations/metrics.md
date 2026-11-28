# 运维指标参考

从内部监听器 `health_bind` 抓取完整的 `/metrics`。请将该监听器与公网业务入口隔离。

## 指标与解释

| 指标 | 有限标签 | 语义 |
| --- | --- | --- |
| `learntok_http_requests_total` | 无 | 到达业务 HTTP 观察中间件时累加，包含最终取消 |
| `memoswish_http_responses_total` | `route,status_class` | 响应头就绪；覆盖认证、CORS、fallback、draining、body-limit 和 MCP/OAuth 拒绝 |
| `memoswish_http_request_duration_seconds` | `route,status_class` | 入口至响应头就绪，保留原 body；不是 SSE/资产流完整寿命或可听延迟 |
| `memoswish_http_cancellations_total` | `route` | 响应头前 future 被取消，无伪造的 HTTP 状态码；响应头后断开不纳入此项 |
| `memoswish_operation_duration_seconds` | `operation,outcome` | histogram 的 `_count` 即真实操作结果计数；固定桶耗时由 daemon 的单调时钟测量 |
| `memoswish_reviews_total` | `outcome` | 每事件 accepted/duplicate/rejected；批次后续失败不丢失已提交事件的观测 |
| `memoswish_review_dispositions_total` | `disposition` | 新接受事件的 scheduled/late_not_scheduled/future_not_scheduled/not_rated；late 是 accepted 子集，不能与 accepted 相加 |
| `memoswish_admissions_total` | `class,outcome` | accepted/rejected/unavailable/fail_open/invalid/cancelled；真实 429 保持拒绝，基础设施 fail-open 另计 |
| `memoswish_admission_in_flight` / `memoswish_admission_capacity` | `class` | 本实例实际拥有的有界 slot 与容量；`password_admitted` 含运行和排队，`password` 仅运行；`put` 包括等待者取消后仍执行的真实后台写入；`explanation`/APKG `import` 记录真实 slot 生命周期 |
| `memoswish_db_pool_connections` | `state` | SQLx size/idle/capacity/used_estimate 快照；used 为估计，不是排队长度 |
| `memoswish_pending_work` | `kind` | 跨租户宿主级 SQL 聚合，包含 exhausted/blocked 责任；不是租户查询或审计账本 |
| `memoswish_oldest_known_pending_age_seconds` | `kind` | DB 观察时间减真实持久起算点，无已知值为 NaN |
| `memoswish_pending_timestamp_unknown` / `memoswish_pending_timestamp_future` | `kind` | 历史 NULL 及未来异常值，不能用年龄 0 掩盖完整性缺口 |
| `memoswish_cleanup_lag_seconds` | `kind` | erasure/orphan/managed_write 及实际到期候选的未决年龄，无已知值为 NaN；不授予删除权或证明完成 |
| `memoswish_maintenance_tasks` | `task_kind,task_state` | 已启用的 维护调度 持久调度任务状态；queued/running/succeeded/dead，定时等待不等于业务积压 |
| `memoswish_maintenance_pages_total` | `task_kind,outcome` | 调度页 returned/error，不代表业务完成；只从既有 维护调度 observe hook 记录 |
| `memoswish_operational_sample_success` | 无 | 最近一次尝试成功为 1，失败/取消为 0；尚未采样为 0 |
| `memoswish_operational_sample_timestamp_seconds` | 无 | 最后成功样本的 DB Unix 时间，尚无成功样本为 0 |
| `memoswish_operational_sample_errors_total` | 无 | 失败/超时/取消的采样；失败保留 last-good gauges |

`operation` 固定为 tts_http、tts_command、explanation_http、db_read、db_write、db_claim、db_cleanup、db_sample、object_delete、erasure、orphan、retention。`outcome` 固定为 returned、timeout、transport_error、http_error、invalid_response、command_failure、cancelled、error、pool_timeout、busy、closed。provider 在真实调用边界观测，缓存命中和 legacy adoption 不创建调用结果；returned 不代表资产发布或费用结算。erasure/orphan 是处理 pass，object_delete 由 daemon 的 TenantStore 单一边界记录真实删除尝试，导入 pass 不重复记录同一次删除；扫描或 pass 返回不代表清理完成。DB 分类覆盖选定仓储边界，包含事务入口等嵌套工作，不是原始 SQL 语句计数。

`class` 固定为 work/auth/oauth/oidc/password_source/password_account/password/password_admitted/put/explanation/import。限速类别的 capacity 是额度，不等于并发 slot；未提供 slot gauge 的类别不可当作零占用。import 包括 APKG 物理准备准入与 SQL 持久 staging 接受，SQL staging 的积压看 pending_work，不把租户 staging 上限当作全实例并发上限。解释 transport 与 APKG 准备的既有容量为进程共享，本实例 in-flight 仅覆盖注入本 registry 的调用；同进程多个 daemon 不能把本实例占用当成整个进程占用。

`kind` 固定为 speech、bgm、asset、import、erasure、managed_write、orphan、expired_oauth、expired_oidc、other、explanation、diagnostic、expired_password、lifecycle、maintenance。[恢复权威注册表](../../server/crates/memoswish-storage/src/recovery.rs) 保存现有恢复、完成检查和回收入口共享的候选查询；运维层只执行它们的统一投影，不另写业务待办谓词。普通工作及未结 reserved 保守保留 dead；擦除使用 progress，永久墓碑的周期扫描只关联既有未完成责任，不单独计为任务。对象责任包括未知结果、待清理、未发布回执与墓碑下未清理对象；正常发布的对象在墓碑前不算清理积压。

`import` 按租户与导入 ID 计数；内容提交、配额结算和 job succeeded 后，pending/running follow-up 或未清理上传仍保留同一责任。多个 follow-up 不重复计数，年龄沿用导入 job 的持久入队时间。只有所有恢复来源都无待办时才移出积压。

`speech` 按租户与合成 ID 计数，合成、上传交接、多个待挂载项及多个未决 provider 尝试共享同一责任。发布成功不能隐藏 `receipt IS NULL` 的提交项；直到最后一个挂载项得到原子终态回执才解除其责任。provider 未决查询也用于擦除完成屏障，后续 returned、job succeeded、配额 committed 或上传发布均不能抵销早先 uncertain。年龄保守沿用合成 job 的持久入队时间，不冒称单次尝试或挂载开始时间；缺失关联时使用独立的有限分类并保留 unknown。多个来源合并时，任一时间 unknown 就保留 unknown，否则取最早时间。资产与清理对象分别按 intent/attempt 计数，不能把不同 kind 相加当作互斥工作总数。

`expired_oauth` 覆盖 OAuth 清理入口实际删除的授权请求、浏览器会话、grant 和 client；级联 code/token 不重复计为父工作。`expired_oidc` 覆盖身份清理入口的 attempt、handoff、recent authentication、identity event、session 及可安全删除的 unlink fence。到期记录以持久 expires_at 起算，无时间的 fence 保留 unknown。API metadata（other）及失败 TTS 正文（speech）复用现有分类保留候选，未配置运营方策略时仅报告候选数量与 unknown，不宣称达到额外保留期限；实际删除仍须原维护命令显式提供策略。API metadata 只计已过凭据有效期的候选。

explanation 只计 pending/unresolved 或仍有 hold 的付费责任；正文清理不抵销未知费用。provider 指标接在 execute_admitted_explanation_observed 的真实调用边界，保留持久 attempt 和 usage 结算。diagnostic 只计 诊断收件箱 未开始发送、未过期且具有原授权的转发候选，既有发送标记与隐私复核继续生效。expired_password 使用 密码验证 挑战的实际 expires_at。

lifecycle 包括到期 feed、诊断和解释正文；内容创作 修改或删除卡片使旧解释正文失效也进入同一共享候选，尚未达到原 TTL 时年龄为 unknown，不能伪造删除或修订时间。内容历史和纠错记录继续按 内容创作 的既有业务规则保留，无新增清理规则。maintenance 仅计到期 queued、失效 running 租约或 dead 任务；年龄从本周期 available_at_ms/lease_until_ms 起算，不能解释为任务首次注册年龄。正常未来 queued 只计任务状态。task_kind 仅使用 core TaskKind 的十二项静态目录；task_state 仅使用上述四项。

## 时间、采样与并发

迁移 `0033_responsibility_timestamps` 连续接在 0032 后。旧数据保留 NULL，不能从 available_at_ms、迁移时间或进程启动时间补造。新插入路径由数据库触发器起算，重试、claim、进程重启保持 enqueue time。擦除完成后晚到责任重新打开才产生新的责任周期。该迁移不授予混版部署资格。

初始化和既有 maintenance pass 调用 `metrics::sample(&AppState)`；hook 单并发且复用 admission timeout，scrape 不访问 SQL/provider。pass_inner 已接入该 hook，运行指标 不建新循环或租约。API-only 角色的既有 maintenance tick 也采样；migrator 的一次性快照无长期新鲜度承诺。编码与采样互不持有同一 permit。所有操作都是观察，关闭/取消仍服从 角色生命周期 和现有持久任务所有权。

HTTP/operation 桶固定为 0.005、0.025、0.1、0.25、1、5、15、60 秒及 +Inf。route 从 [静态登记](../../server/crates/memoswishd/src/metrics/routes.rs) 取模板，未知为 unmatched、通配 fallback 为 fallback、宿主为 extensions。status_class 为 1xx–5xx/other，无 method 直方图维度。每实例一个并发编码，输出限 4 MiB；最坏展开必须通过时序上限测试。采集器停机、不抓取、慢/断开的 scrape 不增加任务或观测队列；编码繁忙/失败返回固定 503，业务仍继续。

副本 counter 独立，允许以 rate/sum 聚合。SQL backlog 是同一数据库的重复观察，只取新鲜目标的 max 或一个指定目标，不相加。单实例先检查 `time() - memoswish_operational_sample_timestamp_seconds`、sample_success 和 unknown/future，再解释 backlog；采样失败时旧的低值不能证明健康。多副本选择新鲜目标后再聚合，不能对 stale gauge 直接取 max 作为当前事实。
