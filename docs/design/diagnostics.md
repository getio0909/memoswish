# 有界可选诊断

### 写入和撤回只有一个排序边界

第一方工作区主体及原始凭据、成员世代、当前部署政策、账户修订与 diagnostics 用途版本在同一 SQL 注册锁事务中复核，然后去重、检查容量和写入。owner 不能代成员授权，API Token/MCP OAuth 不能提交报告。缺证据、政策变化、失效凭据均拒绝。幂等身份是 tenant/user/report_id，内容变化返回冲突；同意修订后不能重放旧报告。

- 实现 [领域校验](../../server/crates/memoswish-core/src/diagnostics.rs)、[SQL 收件箱](../../server/crates/memoswish-storage/src/diagnostics.rs)、[隐私修订清理](../../server/crates/memoswish-storage/src/privacy.rs)。
- 测试 [双库 conformance](../../server/crates/memoswish-storage/src/diagnostics_conformance.rs)、[真实 REST 路由](../../server/crates/memoswishd/src/diagnostics_tests.rs)。

### 原始异常不进入报告管线

官方 FlutterError/root-isolate 钩子只将事件转换为固定类别和错误码，不调用 error/stack 的格式化，不保留原始对象。协议仅允许构建版本、平台、类别、错误码、模块枚举、随机报告身份、时间及当前用途证据；服务端重复白名单校验。模块帧当前留空，避免从不可信文本猜测路径或符号。既有宿主错误处理器、handled 返回值及 tracing 初始化权保持不变；普通 developer.log/运行日志仍是独立通道，不能声称已由此脱敏。

- 实现 [App reporter](../../apps/mobile/lib/engine/diagnostics/diagnostic_reporter.dart)、[错误钩子](../../apps/mobile/lib/presentation/diagnostics/diagnostic_hooks.dart)、[服务端适配](../../server/crates/memoswishd/src/diagnostics.rs)。
- 测试 [秘密 sentinel/递归/传输测试](../../apps/mobile/test/diagnostics/diagnostic_reporter_test.dart)、[HTTP 负例](../../server/crates/memoswishd/src/diagnostics_tests.rs)。

### 退役、容量和恢复不复活报告

App 启动默认关闭，协议至少 2.16 才查询诊断用途；只有取得当前服务端证据后才采集。最多十条内存报告，包含在途项；不落盘、不定时重试。发送失败关闭本代采集。SessionResources 在第一个 await 前关闭旧 reporter/取消 Dio 请求，账号/服务器切换、注销、擦除和同账号 refresh 都重建授权。异步政策响应有代际屏障。撤回点击先在本地关闭，再提交服务端；失败显示重试，在当前进程同一 scope 重新核验时先重试撤回。离线撤回尚未提交不能声称服务端已撤回，进程退出会丢失本地待撤回意图，需在服务器记录中确认。

每份诊断请求独占 Dio CancelToken；API 在成功、HTTP/传输异常及请求前置拒绝的 finally 中取消令牌并等待取消通知，返回前停止上游读取和关闭响应。回执正文不用于授权或重试。传输层保留在途令牌并在关闭时全部取消；单次完成不关闭当前作用域的后续发送。报告器因发送失败或授权拒绝关闭采集时也取消传输，退役后的迟到完成不能重开准入。受控开放响应回归在 200/503 API 完成后继续注入 2 MiB，断言没有新增上游读取且源订阅已取消、响应已关闭。
