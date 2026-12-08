# 隐私状态与可选处理准入

### 不从旧账户或授权凭据推导同意

通知确认、条款接受、年龄资格按全局账户分别保存；可选用途限定 tenant/user/version。缺记录、未知/未成年、不支持地区、旧通知/提供者政策均拒绝。客户端只提交本人选择，服务端产生时间和证据方法。

- 实现 [领域转换](../../server/crates/memoswish-core/src/privacy.rs)、[双库事务](../../server/crates/memoswish-storage/src/privacy.rs)、[REST](../../server/crates/memoswishd/src/privacy.rs)。
- 测试 [双库 conformance](../../server/crates/memoswish-storage/src/privacy_conformance.rs)、[REST/MCP](../../server/crates/memoswishd/src/privacy_tests.rs)。

托管密码开户复用这三项本人记录的转换。网页与 App 先展示政策，账户、资格记录及适用的根会话同事务提交。[ADR 0094](../adr/0094-hosted-consent-and-web-signup.md)

### 撤回后重新授权不复活旧结果

准入和撤回复用 SQL 注册锁及现有凭据复核。单调账户修订跨工作区保守作废在途结果；用途记录本身不能跨工作区读取。撤回保持幂等。提供者 attempt 提交后已准入的传输可能完成，但晚到结果不得重新发布。TTS 不新增调度器、租约或时间常量；外部计量与精确对象清理责任继续保留。

- 实现 [存储准入和 fence](../../server/crates/memoswish-storage/src/privacy.rs)、[解释返回复核](../../server/crates/memoswish-content/src/service.rs)、[TTS 边界](../../server/crates/memoswish-storage/src/tts_publication.rs)。
- 测试 [双库撤回/重新授权](../../server/crates/memoswish-storage/src/privacy_conformance.rs)。

未发布 TTS 的隐私失效是不可恢复的请求终态：恢复或晚到操作失败后，持注册锁事务撤销旧 claim、清除暂存输出并写失败回执。仅没有 provider attempt 的预留可释放；已有 attempt、上传意图与精确对象版本证据保留，不把请求完成解释为费用或清理完成。双库断开重连后重放同一回执，再授权也不能复活旧修订。取消与进程退出继续由既有 jobs/OperationTracker 持有责任，不建立新租约。

## 配置与使用

[服务端契约](../privacy/server-enforcement.md)说明字段、HTTP 错误及部署步骤。`privacy.hosted` 默认 false，只适用于运营者明确选择的自托管本地用途；本地启发式无需外传授权。托管部署须显式设置为 true。无论 hosted 与否，配置外部 AI/TTS 不会自动获得用途授权。

当前部署政策在启动时安装。更换接收方必须更换用途版本并协调所有实例配置，禁止混用旧/新政策启动；未重新接受时默认关闭。旧持久工作持有旧政策，当前数据库政策不一致时拒绝。
