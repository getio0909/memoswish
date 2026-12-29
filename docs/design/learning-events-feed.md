# 学习事件与信息流

卡片归 tenant，memory 以 tenant/user/card 为键，feedback 和 feed session 同时携带 tenant/user。FeedService 使用官方 FSRS crate 封装，SignalPolicy 将隐式交互解释为 rating/star。配置包含保持率、桶权重、惊喜概率及近期窗口。学习者在卡背标记的「没记住」优先于停留、翻面和长按等推断信号，直接记为 Again；看过答案而没有标记的记为 Good，不看停留时间，因为停留里既有回想也有读答案。每日新卡上限按当天第一次学过的卡片计数，同一次学习里已发出未学的先占着名额，其他模式仍按首次投放计数，候选阶段先按剩余额度筛选，到期复习始终可以投放。候选排序 保留 `feed.scan_limit` 的配置兼容，其覆盖上限语义已弃用。

学习清单决定「全部卡组」包含哪些卡组。`learner_deck_controls` 按 tenant/user/deck 保存移出状态和 revision，没有记录即视为在清单中，所以升级不会改变任何人的队列。移出只影响不带 `deck_id` 的学习流、到期数和未来到期统计，不改动 memory；指定该卡组时照常学习。`mode=discover` 只推进社区预览位置，不读取候选卡片，也不写入个人投递。

`mode=study` 由 [study.rs](../../server/crates/memoswish-feed/src/study.rs) 生成有终点的队列，不使用分桶权重和惊喜卡。顺序为满 10 分钟的失误卡、到期卡（可提取率低的在前）、当天名额内的新卡，最后是提前给出的失误卡。请求带 `review_limit` 且到期的多于当天剩余名额时，到期卡改为可提取率高的在前，新卡停发，其余计入 `later`；名额由当天的复习时间和未反馈的投递现算，不另存状态。新卡从最早的三份内容里轮流取，分部分导入的卡组算一份，部分之间仍按顺序；正反面对调的卡片避开当天已经见过的，没有别的新卡时才补上。当天从学习者当地时间凌晨 4 点算起，时区以手机随请求上报的为准，每日新卡、连续天数和动态用同一个分界。最后一次投递还没有反馈的卡片不参与本会话的选取。`mode=practice` 只取已学过且未到期的卡片，各出现一次。App 到达末尾时先上传答案，再请求一次，确认没有失误卡后才显示学完。没有 `mode` 的旧请求沿用原来的无尽队列。

到期由 [study_day.rs](../../server/crates/memoswish-feed/src/study_day.rs) 判断。请求带时区时按学习日计算，投递凭据保存该时区，反馈据此计算经过的天数；不带时区时精确到时刻。数据库里的到期时间始终按时刻保存，两种口径可以混用。

没学过的卡片第一次被快速划走时不评分，只在 memory 的 `due` 写入约 16 小时后的时间，`reps` 仍为 0。到时之前它不进入队列，也不计入新卡数；到时再次快速划走才评为 Easy。规则版本随投递签发固定，旧投递仍按签发时的规则解释。

到期日在读取时错开：`due_at` 用卡片标识和复习次数得出固定的随机数，在 Anki 的范围内移动整天数，不写入数据库。退回旧版本时，到期日恢复为未错开的日期。

## 当前提交和发页规则

`record_feedback` 校验权限、批次和事件字段，按 (shown_at,event_id) 排序本批事件。每次尝试读取内部 `VersionedMemory`，用既有 SignalPolicy/FSRS 计算后继投影，再调用携带 Principal 捕获双世代的 `try_apply_learning_event_authorized`。每条事件独立事务内先取得注册锁，再锁定父租户、用户/成员边界，插入带规范载荷 hash 的事件，再检查卡片并条件创建或更新 memory 与 projection_version。CAS 失败回滚事件；数据库序列化、死锁与 SQLite BUSY/LOCKED 只重试整个尝试。一个八次预算覆盖重读、重算和提交，耗尽走 503 临时不可用路径；永久 SQL 错误立即终止，不掩盖为 duplicate。

提交后才增加 accepted；相同载荷重传记 duplicates，变化载荷使用现有 rejected.reason 的 `conflict`。比较包含 session 与全部类型化事件字段，排除 client_id、sent_at、接收时间和推导 rating；UTC 瞬间保留纳秒精度，f32 正负零等价。hash 仅用于新路径；历史 null hash 用原始 body 与 session 类型化比较，事件存在不证明其历史投影完成，不自动重放。低层 upsert_memory 保留兼容并递增版本，insert_feedback 只保留历史/夹具用途，生产反馈不再组合这两个独立写入。

SQLite 通过 SQLx 跟踪的 BEGIN IMMEDIATE 在读取前获得写准入；PostgreSQL 的顺序为 registry → tenant → user → membership 共享锁、event 插入或唯一身份等待、card 共享锁、memory 条件写入。已有事件在父作用域验证后直接判重或报载荷冲突，不再查询 card；新事件缺卡则回滚。此顺序保留卡片删除后对已提交反馈的回执恢复，擦除仍先排他锁 tenant。事务不跨 provider 或对象调用。取消导致回滚，提交时连接中断可能留下完整提交或完全未提交；重传按原子事件身份恢复。单 binary 升级必须停止接收并排空旧 writers，再迁移及重启，不支持旧/新 writer 混跑。

`scheduler_parameters` 在 `learntok-fsrs-v2` 下为实际模型向量，默认、17/19/21 项输入先由上游补全，再按固定包的构造器边界裁剪。原始输入保留在服务配置中。旧 `learntok-fsrs-v1` 凭据保存补全后的构造器输入，重建时需应用该包裁剪规则；原记录及重复回执保持首次提交内容。适配层可提取率使用同一有效 decay。

`next_page` 在调度前调用授权发页命令恢复不可变回执，否则读取独立 revision，在写事务外按既有分桶、近期去重和连续性生成候选，再条件提交完整 FeedPage 和后继会话。新页在事务内验证活卡归属与 revision。生产路径不调用 save_session，兼容方法拒绝覆盖已接管会话。一个八次预算覆盖 CAS 和分类数据库冲突，I/O 不确定结果的下一尝试先恢复同一身份，永久错误直接失败。

SQLite 候选查询将每行轻量元数据投影为一个 JSON 数组，再由私有结构解码，减少 SQLx worker 的逐列值复制。它沿完整作用域的同一读取快照逐行访问，按创建时间与 ID 排序，个人控制与记忆随行返回；正文仍按有界候选集合 hydration。浮点列先核验数值存储类型，再使用 SQLite `%!.26g` 文本往返，日期沿用纳秒/时区解析，历史计数沿用原转换。该表示限于 SQLite 查询行；PostgreSQL 走原生列转换。原生逐列 oracle 验证字段、浮点位模式、控制与失败传播，见 [分页性能 回归](../../server/crates/memoswish-storage/src/sqlite.rs) 的 `sqlite_feed_metadata_matches_native_values_and_preserves_failure`。

可选首次 request_id 启用重放，续页使用不透明 fp_ cursor，session 绑定原 deck/limit 可选值。旧客户端缺省身份继续按调用推进并返回 s:<slot>。空页也推进 revision。成功发页或重放按锁内数据库时钟将持久 deadline 延长到 24h 后，过期首次身份和未知/过期 cursor 返回 session_expired，不会续期或重建。既有维护循环每批清理至多 100 个过期快照并保留首次身份墓碑，维护调度 接管调度。

发页事务使用 registry-first 锁顺序，核验当前账户和成员世代。会话删除级联删除私有回执，成员移除同时删除其会话，账户擦除沿用精确范围。已发内容按回执恢复，不重新读取活卡或重新解释默认值。内容归属 保留已发快照至 信息流分页 的期限清理或作用域擦除；内容删除不级联回执，不使快照重新成为活卡。资产交付 在应用门面渲染响应副本的认证资产 URL，资产读取核验当前引用，原回执保持不可变。会话密钥 凭据旋转不改变学习会话，失效凭据在读取回执前被拒绝。MCP/REST preview 使用保留的非学习句柄，不创建学习状态。

App tracker 形成批次，uploader 持久化并重试，内存/文件就绪和服务端确认是不同阶段。queue 与 snapshot 使用完整 canonical server/tenant/user 的 `AccountScope` v2 散列键，并验证完整范围封套；snapshot 再按 deck 区分，资产位于 `scoped-v2/<scope-hash>/` 私有目录。旧 v1 队列、快照和资产逻辑隔离，不恢复、不重放、不分配给后续用户，原反馈 payload 保留。

会话转换关闭旧世代准入，等待恢复、已准入事件、在途提交、持久写入、下载与播放器关闭；最终曝光留在原范围，旧 feed 请求及模态响应不能写入新 feed 或读取新范围。refresh 保留 namespace 但退役旧句柄，防止同范围写入者重叠。实现与回归见 [客户端账户范围](../../apps/mobile/docs/ARCHITECTURE.md)、[生产切换测试](../../apps/mobile/test/widget/account_scope_switch_test.dart)、[队列恢复/关闭测试](../../apps/mobile/test/engine/feedback_test.dart)及[旧数据隔离测试](../../apps/mobile/test/data/account_cache_erasure_test.dart)。
