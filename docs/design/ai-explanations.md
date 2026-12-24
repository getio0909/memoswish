# AI 解释预算与交付

预算、结算和缓存均由部署方配置，SQLite 和 PostgreSQL 共用同一套规则。

### 身份先于默认值

tenant/user/request_id 唯一，原始 card/question/locale 的规范 JSON 摘要在解析可变默认值前绑定。匹配重放不产生新支付，改变正文返回 conflict。有效语言、非秘密模型标识、提示版本和策略版本写入既有 job payload；重放不按新默认值覆盖原上下文，擦除时清空这些业务元数据。无身份请求只执行启发式。默认解释复用键含 tenant/user/card revision/effective locale/configuration（含密钥轮转摘要）/prompt version/policy version；任意问题不参与默认缓存。

- 实现 [应用](../../server/crates/memoswish-application/src/explanations.rs)、[仓储](../../server/crates/memoswish-storage/src/explanations.rs)。
- 测试 [双库 conformance](../../server/crates/memoswish-storage/src/explanation_conformance.rs)。

### 原子预算与保守整数

短事务沿用注册锁、当前成员/角色/凭据复核和卡片 revision，统一创建 job、操作、别名及三个 scope 的 holds。scope 为 tenant、deployment、provider account；注册锁是跨副本 SQL 权威，不拿进程 semaphore 当财务准入。保留已有锁顺序，事务不跨 HTTP。预算采用整数微货币和向上取整的有理数费率；初始预留完整 128000 输入上下文加 1024 输出上限。committed + held + reservation 不超过各 scope 上限。全部 held 保守计入跨账期 exposure；uncertain 是其子集。币种、稳定 scope 和同账期上限必须跨副本一致，配置分歧拒绝准入。定价版本下的完整策略不可变，改变策略须新版本；已捕获责任仍按旧版本结算。缓存容量/TTL 在部署身份下固定，配置分歧拒绝准入。

未知的历史工作区标识、无预算、无效或过期的 profile 都不会发出外部请求。运行时检查端点、凭据和准入条件。发送前，运营方须按[模型与推理强度指南](../operations/ai-explanations.md#模型与推理强度)核验配置模型的接口、参数、usage 返回能力及费率。结算前还须核对响应中的模型标识。显式付费请求必须持有当前隐私告知、条款、年龄和地区资格及 `external_ai` 用途同意的证据。证据缺失或已撤回时返回 Forbidden。准入事务在写入预算、任务和 attempt 之前，先复核实际持久状态，并捕获政策及修订。旧客户端无身份或无预算时，仍仅提供本地启发式。

- 实现 [领域](../../server/crates/memoswish-core/src/explanations.rs)、[双库事务](../../server/crates/memoswish-storage/src/explanations.rs)。
- 测试 [整数负例](../../server/crates/memoswish-core/src/explanations.rs)、[并发及回滚](../../server/crates/memoswish-storage/src/explanation_conformance.rs)；[外发前提回归](../../server/crates/memoswish-content/src/explain_tests.rs) 的 unadmitted_library_entry_never_sends_even_with_credentials 验证绕过准入的库入口不外发。部署方须核对实际提供者支持的模型。

### 一次自动 attempt 与独立结算

pending 在发送前 CAS 为 unresolved 并永久设置 attempted=1，操作 ID 即唯一自动 attempt 身份，并作为 X-Client-Request-Id 供提供者故障核查；不复用调用者身份或内容标识。提交后即使尚未发送也视为可能计费；dead、超时、429/5xx、取消、重启都不清 marker 或自动重发。后台恢复只可取消尚未尝试的责任并释放其 holds；已尝试责任等待可信证据，不引入租约。接收后由 OperationTracker 持有，即使 HTTP 调用者断连仍继续。

对完整的有界响应，先独立验证 usage。响应 model 必须与捕获的配置逐字匹配。唯一的兼容例外是配置为 gpt-4o-mini 时，接受响应 gpt-4o-mini-2024-07-18。固定快照配置仅接受其自身，其他模型、日期、前缀或附加后缀均不适用该例外。还须验证 default tier、有限安全的 response id，以及一致的非负整数 token 总和，随后按捕获的配置费率结算。不匹配时不自动结算或发布，责任保持 unresolved/holds，返回本地解释且不自动重发，人工核账仍按既有流程处理。详见[模型与推理强度指南](../operations/ai-explanations.md#模型与推理强度)。正文不合法或被截断时，仍可结算可信的 usage。响应过大、usage 缺失或不可信时，则保持 holds。提供者的原始正文、错误或凭据不写入账本。最小数字证据、消费 holds 和原账期 committed 在同一事务中完成，相同证据重放不会重复收费。真实超界费用完整入账并冻结原定价身份，凭据或配置指纹的变化不能绕过这一点。超出 BIGINT 可表达范围时，拒绝结算并保留全部责任，不截断。

横向部署中 API 角色不发起外部请求。它照常完成准入和预留，在既有 job payload 写入带期限的交接（原 request_id、问题、语言，期限 10 分钟），再在 25 秒内轮询原身份的结果，看到已结算但正文尚未发布时最多再等 2 秒；超时返回当前回执和本地解释，客户端以同一请求 ID 重试取回。worker 每秒领取一页仍在期限内、未尝试的交接，按捕获的原授权重建调用主体，经同一受理路径做唯一一次 attempt，多个 worker 由 pending→unresolved CAS 保证只发一次。交接期内维护不取消该责任，过期后按未尝试责任取消并释放 holds。凭据撤销、卡片删除等确定失败会立即撤下交接，不占用领取页、不阻塞其他请求，由维护收尾。App 收到未结回执时提供「再次查看」，以同一请求 ID 取回结果，不重复计费。无请求身份的旧入口在 API 角色只给本地解释。因为外部请求会经交接发出，API 角色的法律页与服务事实同样披露外部解释已启用。

- 实现 [传输](../../server/crates/memoswish-content/src/explain.rs)、[应用](../../server/crates/memoswish-application/src/explanations.rs)、[任务归属](../../server/crates/memoswish-application/src/operations.rs)、[worker 领取](../../server/crates/memoswishd/src/maintenance_scheduler.rs)。
- 测试 [角色交接与过期](../../server/crates/memoswish-application/src/tests.rs) 的 explanation_api_role_hands_off_to_executing_role_without_sending 与 explanation_handoff_expires_into_cancellation；[双连接交接](../../server/crates/memoswish-storage/src/explanation_conformance.rs) 在 SQLite 与 PostgreSQL 上验证交接只发布一次、维护不取消、并发尝试只成功一次。
- 测试 [模型匹配与缓存指纹](../../server/crates/memoswish-content/src/explain_tests.rs) 的 usage_preserves_only_legacy_snapshot_equivalence_and_effort_changes_cache_identity 固定逐字匹配与唯一单向例外；[结算、发布及重放](../../server/crates/memoswish-application/src/tests.rs) 的 explanation_configured_models_charge_policy_rates_and_mismatches_keep_holds 固定按配置费率扣额、释放 holds、持久发布及重放不重扣，并验证不匹配时保留责任且不发布或重发。另见 [有界传输](../../server/crates/memoswish-content/src/explain_tests.rs)、[事务及重启](../../server/crates/memoswish-storage/src/explanation_conformance.rs)。

### 当前发布资格和有界文本

财务证据独立于发布。发送和发布复核当前与原始凭据、账户/成员世代、ContentRead、卡片 revision 、历史工作区标识是否受支持，以及捕获的用途政策和修订。撤销、编辑、删除或擦除禁止发布。隐私修订变化立即清除该用户所有工作区的旧解释正文与授权，未尝试责任释放，已尝试责任保留并允许晚到结算；重新授权不复活旧操作。晚到可信数字仍通过显式 tenant/id 内部端口结算，无需存活的内容父对象。个人离开/擦除只清本人的文本及授权；租户删除清本租户文本，保留其他主体。

人工核账在同一注册锁事务内按 tenant/user/request_id 查找责任，核验当前有效凭据、成员与 ContentRead/BillingManage 权限后结算并返回纯财务回执；账户或成员世代推进不阻断当前主体核账。此入口不返回或解码正文、不恢复原操作的执行或发布资格，普通 lookup、重放和 begin/publish 仍校验捕获世代。相同证据幂等，冲突证据拒绝。

正文保留有 entry/tenant/deployment 的 SQL 事务字节上限及有限 TTL（最多一天），entry 仍不超过 16 KiB；容量不足拒绝写入，已结算事实不变。字节按完整序列化正文计算，过期文本在分页维护前仍计入物理容量。默认请求可合并 pending/unresolved 工作；任意问题仅原请求身份临时交付，寿命与字节同样有界。到期后保留最小身份/财务回执，旧身份不重新支付。维护使用稳定 tenant/id 游标、有限页，保持现有删除墓碑。


## 手机直连与学习入口

[ADR 0089](../adr/0089-phone-direct-ai.md) 的 App 层使用「手机自带服务 → 已获同意的 Memoswish 服务端解释 → 本地要点」顺序。用户触发的一次操作只接入一个外部来源。默认说明与追问使用界面 locale；更多例句和句子检查在协议 2.37 起也可由服务端完成：请求带可选 `task`，沿用同一 `request_id`、用途同意和预算，每种任务使用各自的提示版本，互不复用结果。内置规则写不出例句，也查不了句子，App 此时提示稍后重试或改用自带服务，不把要点整理当作结果。旧服务端不显示这两项。

本机请求仅向保存并获同意的协议、主机和端口发送。显式测试可在保存配置前使用，发送的是固定短文本。计数在发送前扣减。正文、问题与输入的句子只在操作期间保留，模型返回只作为纯文本展示。用户主动保存例句后才写入私有卡组的未发布卡片。

- 实现 [来源选择和有界提示](../../apps/mobile/lib/engine/ai/study_ai.dart)、[请求与同意](../../apps/mobile/lib/data/ai/byo_ai_service.dart)、[传输](../../apps/mobile/lib/data/ai/byo_ai_client.dart)。
- 验证 [直连与安全存储](../../apps/mobile/test/data/byo_ai_test.dart)、[双语组件及保存](../../apps/mobile/test/widget/byo_ai_flow_test.dart)。
