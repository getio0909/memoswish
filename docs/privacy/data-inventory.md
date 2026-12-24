# 数据清单与实际流向

## 1. 服务端持久数据

业务访问以 tenant 隔离，学习另带 user。全局账户、认证前索引及维护入口各有窄边界，不能把全局身份误写成租户私有，也不能把随机标识或哈希直接宣称匿名。[身份设计](../design/identity-session-membership.md)

| 数据目的与实际表名 | 字段与来源 | 位置、读取及传输 | 当前保留/删除边界 |
| --- | --- | --- | --- |
| 学习者调度偏好及公平序列。`learner_preferences` | tenant/user、可空保持率覆盖、可空每日新卡上限、时区偏移分钟数、当日日期及已投放新卡数、偏好修订、控制 epoch、发卡序列。 | SQL；本人带 feed:read 查询，feedback:write 修改；新投递快照保存有效保持率；个人导出包含。无外部提供者流向。 | 成员/账户/工作区删除级联；无时间 TTL，恢复默认保留修订与公平序列。 |
| 个人卡片控制及发卡顺序。`learner_card_controls` | tenant/user/card、暂停、绝对 bury 截止毫秒、控制修订、最近发卡序号。 | SQL；本人点读及有界隐藏清单；个人导出包含。独立于记忆/复习历史，控制不代表掌握。 | 成员/账户/工作区或卡删除级联；临时隐藏满 24h 自动恢复资格，行及修订不清除，无另设 TTL/worker。 |
| 个人学习清单。`learner_deck_controls` | tenant/user/deck、是否移出清单、修订。没有记录表示在清单内。 | SQL；本人带 feed:read 查询，feedback:write 修改；个人导出包含。独立于记忆和复习历史，不代表对卡组的评价。无外部提供者流向。 | 成员/账户/工作区或卡组删除级联；无时间 TTL，加回清单保留行与修订。 |
| 内容修订证据。`content_revisions` | tenant/card/revision 和不可变历史卡片正文，含来源、发布状态及历史媒体引用；升级仅记录已有修订，后续随写卡事务归档。 | SQL；有 content:write 的租户作者读取历史；工作区导出包含历史正文并清除交付 URL，个人导出不含共享修订。历史引用不授予媒体访问。 | 归属卡片/工作区，删卡、删组或删工作区级联删除；成员离开/销户保留共享修订。 |
| 内容纠错报告。`content_reports` | tenant/report/card/reporter 标识及 JSON 正文：观察修订、报告文本、来源、创建时间、证据可用性与纠正修订；修订纠正与报告状态同事务保存。 | SQL；租户作者读取该卡报告，普通成员仅读本人报告。工作区导出含全部报告，个人导出仅本人报告。报告文本/来源可能含个人信息。 | 同时依附卡片及报告者成员身份：删卡/组/工作区级联删除；成员离开或销户删除其报告，保留其他成员报告及共享修订。已解决报告继续保留，每卡最多 1000 条（打开最多 100），达到上限拒绝而非驱逐；无时间 TTL。分类与恢复抑制见[保留政策](retention-policy.md)。 |
| 账户与工作区。`users`、`tenants`、`tenant_memberships` | 全局邮箱/显示名、密码哈希、默认租户、租户名称/计划、成员角色/版本/加入时间。注册或身份登录产生。 | SQLite/PG。认证及当前成员授权使用，导出按权限选择。 | 账户生命周期 API 提供个人/工作区导出、离开/删除工作区、全局销户与转让入口。共享内容归工作区，个人退出与全局身份删除分开。 |
| 成员和账户世代。`membership_generations`、`account_auth_epochs`、`user_auth_epochs`、`app_session_fences` | 用户/租户标识、历史成员世代、撤销世代、旧 JWT 截止点。 | SQL 内授权与晚到发布复核。历史成员世代可被持久任务引用。 | 部分随账户删除级联，历史成员世代不依赖存活父对象。无统一 TTL。 |
| API 委托。`api_tokens` | 名称、用户、scope、Token 哈希、创建/到期/使用时间、撤销标志、捕获世代。 | SQL 存摘要，签发时返回明文。认证按摘要索引，导出只列元数据。 | 有效期/撤销控制使用资格。过期不代表定时物理删除，成员/账户生命周期清理适用范围。 |
| 第一方会话。`app_sessions`、`app_session_credentials` | 账户会话族、认证方式/时间、有效期、撤销标志、access/refresh/assurance 哈希和成员世代。 | SQL。客户端安全存储持有凭据明文。刷新旋转及重放检测使用。 | 已消费父凭据保留到族到期，identity cleanup 删除到期族并级联凭据。不能以 access 到期作为删除时点。 |
| 本地口令验证状态。`password_credentials` | 全局 user ID、口令版本、可空的已验证邮箱；密码哈希仍在 users。旧账户升级不推断邮箱已验证。 | SQLite/PG，按账户归属；认证前仅作口令证明和恢复资格检查，不授予工作区权限。不进入个人/工作区白名单导出。 | 账户存续期间保留，无年龄 TTL；离开或删除单个工作区不清全局恢复资格。全局销户随 users 删除级联。本机运维修复清除邮箱验证。安装备份包含版本/邮箱，恢复须执行密码安全抑制并重新证明邮箱。[恢复指导](../operations/password-lifecycle.md) |
| 一次性密码证明。`password_challenges` | 全局 user ID、verify/reset 用途、用途分域的验证码摘要、目标邮箱、捕获的口令版本/账户世代及 expires_at。数据库只存验证码哈希，不保存原码或邮件正文。 | SQLite/PG，认证前窄索引按账户/用途/地址/版本/世代校验；不进入个人/工作区导出。目标邮箱与摘要仍属于可关联账户数据。 | 每账户每用途最多一条；重发替换旧证明，消费原子删除，锁后数据库时间到期即拒绝。统一维护 password_expiry 在 fenced 事务内有界删除到期行；改密/重置/运维修复删除全部挑战，全局销户随 users 删除级联。安装备份包含目标地址/哈希，恢复抑制清除旧挑战，不恢复投递。[实现](../../server/crates/memoswish-storage/src/password_lifecycle.rs)、[维护入口](../../server/crates/memoswishd/src/maintenance_scheduler.rs) |
| MCP OAuth。`oauth_clients`、`auth_browser_sessions`、`oauth_authorization_requests`、`oauth_grants`、`oauth_authorization_codes`、`oauth_tokens` | 客户端注册/重定向元数据、浏览器认证、scope/resource、grant、授权码/令牌哈希、消费状态及有效期。 | SQL。浏览器/委托客户端参与授权和 Token 交换。账户导出对白名单元数据作脱敏。 | OAuth cleanup 清过期 request/browser/grant/client，code/token 随 grant 级联。OAuth grant 只表示访问授权。 |
| 上游身份。`federated_identities`、`identity_status` | issuer/subject、提供者、可选邮箱/验证状态/显示名、身份事件状态、加密上游 credential。 | SQL。OIDC 提供者接收登录/交换/必要撤销流量，原加密密钥须受控备份。 | 解绑/销户与凭据撤销任务分别处理。上游 credential 不进入用户导出。 |
| 一次性身份流程。`oidc_attempts`、`oidc_handoffs`、`recent_authentication`、`identity_events` | state/launch/browser 哈希、PKCE/关联上下文、期限、待关联身份、通知事件哈希。 | SQL。浏览器/App 与提供者回调。认证前全局查找有窄范围。 | identity cleanup 按 expires_at 清理。消费/失效与物理清理区分。 |
| 身份同步屏障。`identity_unlink_fences`、`oidc_sequence`、`oauth_registry` | 身份哈希/解绑序列、全局流程序列和注册串行锁值。 | SQL 内部防重放/晚到回调及事务协调。 | unlink fence 在没有更早持久 attempt 后才回收。其余为内部协调状态。 |
| 共享学习材料。`decks`、`cards`、`bgm_tracks` | 标题、标签、语言、正文 JSON、修订、时间及媒体引用。手工、导入或生成内容。卡组私有通知封装可含创建或导入时认证的账户 ID。BGM 的空 tenant 表示共享曲库。 | SQL，租户成员/授权 API/MCP 客户端按权限读取。卡组账户归属仅供服务端重叠预检，不进入响应或导出。外部 AI 可接收选定的教学字段，见流向表。 | 删卡组级联卡片，不清学习历史或外部责任。销户清除卡组的账户归属。删除工作区清其内容，共享 BGM 与其他租户分别处理。 |
| 学习与偏好。`feedback_events`、`memory_states` | event/session/card、曝光时间、停留、循环、滑动、翻面、重点、长按、静音、rating、原子接受 hash/provenance、FSRS 状态/到期与投影版本。 | SQL 按 tenant/user 保存。反馈批还接收 client_id/sent_at，批字段不等于独立持久画像。学习服务计算调度，导出保留归档历史。 | 删卡后继续保留，直至适用成员/工作区擦除。当前没有基于时间的学习记录清理。 |
| 显式收藏。`personal_favorites` | tenant/user/card、starred、递增 revision；来自用户显式设置，不制造曝光。 | SQLite/PostgreSQL 按 tenant/user 隔离；资料库按 content:read 读取，修改另需 feedback:write。个人导出包含本人各工作区记录，legacy 导出按本人过滤；工作区材料导出不含个人偏好。 | 无时间 TTL；显式取消也保留 false 决定，防止迟到隐式 star 覆盖。删卡保留无正文身份；成员/工作区/账户适用范围擦除删除。 |
| 收藏命令回执。`favorite_operations` | tenant/user/operation_id、原命令 JSON（card、desired_state、expected_revision）、成功回执 JSON（card、starred、revision）。 | SQL；幂等重放与当前主体复核，导出范围同显式收藏。不存 bearer。 | 仅成功提交命令留下回执；服务器冲突或失败事务回滚，不形成 pending/failed/conflict 行。无时间 TTL；删卡保留，适用范围擦除删除。客户端未完成记录另见第 3 节。 |
| 资料库安装身份。`personal_library_namespace` | 固定单行 id=1、安装随机 value；迁移生成，用于绑定 library/history cursor。 | SQL 安装级，不属于 tenant/user，无内容或凭据；不进入个人/工作区导出或 App 数据库。 | 不随租户/用户擦除删除，保留至整个数据库移除；不作为个人学习记录。备份恢复会保留此安装值，不宣称跨快照隔离。 |
| 发页重放。`feed_sessions`、`feed_page_receipts` | 会话、近期卡片、request/cursor/context、完整卡片页面 JSON、修订/过期时间及归因起点。 | SQL。属于 tenant/user 的私有快照，可能含已删卡正文。 | 24 小时活动期限随发页推进。到期维护删除完整回执并清近期卡片，保留过期会话身份，禁止旧请求另建会话。 |
| 紧凑投递。`feed_deliveries` | tenant/user/session/slot、delivery_id、卡片修订/策略与学习日归因证据 body。 | SQL。迟到反馈归因与导出使用。 | 不随页面过期清理，随适用会话/成员/工作区擦除。投递归因 的迟到事件边界须保留。 |
| 防复活。`deleted_card_ids`、`erased_tenants`、`erased_users` | 最小随机租户/用户/卡片身份，卡片墓碑无正文及用户 ID。 | SQL 内 guard、认证与对象写入屏障。不供日常内容展示。 | 卡片墓碑永久保留，擦除墓碑继续阻止晚到写入。随机 ID 仍按可关联数据保护。 |
| 外部擦除。`account_erasure_jobs` | 删除范围、drain 截止、待撤销加密 credential 等任务 body；0033 新增 responsibility_at_ms 标记当前未完成责任起点。 | SQL 独立于已删主体。服务器维护调用对象清理及提供者撤销。 | 完成确认后删除任务，失败重试。不依靠账户级联清掉责任。 |
| 解释预算与临时正文。`explanation_operations`、`explanation_requests`、`explanation_holds`、`explanation_accounts`、`explanation_profiles`、`explanation_cache_limits` | tenant/user、原始命令摘要、卡片修订、配置摘要、捕获的语言/模型/提示和策略版本（job payload）、定价/币种/原账期、整数承诺与预留、唯一 attempt、可信 usage 或未收费证明摘要；短期正文及原凭据摘要。 | SQL。当前主体回执查询和白名单导出；内部显式 tenant/id 财务结算。默认正文才跨请求复用；追问仅原身份临时交付。 | 正文有显式 TTL 和事务字节上限，维护分页清理。离开/擦除清正文与原凭据，未尝试可释放，已尝试未知费用保留最小责任。分类保留 分类维护按捕获 TTL 清正文，保留最小请求身份、attempt、预留及结算证据；这些证据无自动时间删除。隐私修订、成员/工作区/账户擦除及恢复抑制清正文、原凭据与执行上下文，未尝试责任释放，已尝试未知费用继续保留，晚到可信结算不依赖内容存活。 |
| 持久导入。`content_imports`、`import_uploads`、`import_followups` | 规范化卡片/媒体（含 SQL 暂存字节）、原凭据摘要与世代、输入指纹、重试身份、内容回执、逐卡 revision/outcome、对象 intent/selected_attempt/source_key。 | SQL 按 tenant/user 保存。工作区导出含安全回执及后续元数据，个人导出仅本人导入；不导出暂存内容或凭据证据。自动语音交给 合成提交，不触发外部解释。 | 内容终态清空输入，语音交接终态清空授权。离开/销户/删除工作区及恢复抑制按范围清空输入、授权、回执和 source_key，删除后续交接、拒绝旧 claim，释放 CardWrites 预留；精确/未知对象、已提交计量与最小去重身份继续保留，未知对象阻止 擦除清理 完成。无通用 TTL，分类规则见[保留政策](retention-policy.md)。 |
| 维护调度与移交。`maintenance_tasks`、`maintenance_admissions` | 有限任务类别、显式保留策略/目标租户、页游标/周期、随机业务 tenant/item/admission 身份及接纳时间。 | SQL 全局窄维护范围；租约、token、worker、到期与有限错误统一存于 background_jobs 的 maintenance work_scope。新增 SQLite work_scope_guard 固定为 1，约束等价作用域。 | 配置身份与最小接纳证据只追加，无自动 TTL；游标不含正文或凭据。业务对象擦除后保留最小协调证据以防晚到责任丢失，不进入用户导出。安装备份受既有保留与恢复控制。 |
| 任务与用量。`background_jobs`、`quota_operations`、`usage_counters` | tenant/请求者世代、幂等键、payload/result/error、attempt/lease、计量 period/amount/状态；0033 新增 enqueued_at_ms 为 DB 入队时间。 | SQL 是持久责任来源，既有任务机制调度。可能含文本及标识。 | 任务和预留不级联依附可删主体，当前无通用完成后 TTL。未决费用/恢复证据须保留。 |
| 资产责任。`asset_records`、`asset_upload_intents`、`asset_upload_attempts`、`asset_references`、`asset_read_metadata` | MIME/字节数/摘要、store/key/version、64 KiB 校验清单及未完成验证游标、claim/发布回执、请求者与所有者绑定；0033 在 asset_upload_attempts 增加 responsibility_at_ms。 | SQL 保存元数据，字节在本地/S3。精确版本用于补偿。 | 删除内容不自动删除这些记录。已提交/不确定上传独立恢复，不能清理屏障后再删对象。 |
| BGM 发布。`bgm_publications` | 原授权摘要、请求/命令身份、目标曲目与权利声明、暂存 PCM、终态结果。 | SQL BLOB/BYTEA 暂存；上传责任沿用 持久上传，原子目录/引用/结果发布后清空暂存及授权 JSON。无新增计费指标。 | 工作区擦除清除暂存和私人元数据；个人离开/销户清本人请求记录内容，精确上传证据继续由既有资产责任保留。 |
| 语音与提供者证据。`tts_syntheses`、`tts_requesters`、`tts_provider_attempts`、`tts_submissions`、`tts_submission_items` | 合成 work、暂存音频/时序、请求者/原会话哈希、卡片修订、uncertain/returned、命令 hash 和挂载回执。 | SQL 可暂存音频 BLOB/BYTEA。HTTP/命令引擎处理文字，已发布音频进入对象存储。 | 账户导出与擦除 离开/销户清本人提交头及回执项，工作区删除清其全部提交，转让保留不可变回执。provider、上传、配额、任务和已撤销 requester 责任另行保留，无统一到期删除。 |
| 工作区审计。`tenant_audit_events` | actor、credential kind、动作、目标、变更前后角色、request_id、时间。 | SQL tenant 范围，记录成员管理动作。 | tenant 删除级联。无按时间自动清理承诺。 |

| 擦除恢复控制。`erasure_tombstone_work`、`erasure_sweep_cursor`、`managed_object_writes` | 租户墓碑与持久任务的关联、扫描游标、对象写入的 store/key/精确版本及结果；0033 在 managed_object_writes 增加 responsibility_at_ms，不包含对象正文。 | SQL；支持不依赖时间窗口的恢复与精确补偿。 | 持久责任和墓碑不能按可选用途 TTL 删除； |
| 隐私证据。`privacy_accounts`、`privacy_purposes`、`privacy_deployment_policy` | 独立通知/条款/年龄资格、tenant/user 用途版本/决定、服务端时间/自述方法、单调修订；部署政策不含秘密。 | SQL；外部处理只传必要内容，不传这些资格字段。 | 当前记录白名单导出；用途随成员/工作区删除，账户证据随销户删除，不套用正文 TTL。历史同意流水未实现；快照外撤回增量由运营方保留，恢复重放见分类政策/runbook。 |
| 第一方诊断。`diagnostic_reports` | 本人 tenant/user 范围的随机报告身份、同意修订、用途版本、构建、有限错误/模块枚举、capture/expiry 与一次外发标记；0032 的 forward_authority 捕获原主体、原凭据摘要/世代及同意策略，无 bearer，已开始发送即清空。旧记录缺授权时不自动发送；无原始异常、正文或调用栈。 | SQL；可选自托管 GlitchTip 仅接收最小化报告。 | capture+7 日失效；subject 100 条、安装 10,000 条硬限，满时拒绝。准入及分类保留维护清理；隐私修订清旧报告，成员/工作区/账户删除级联，备份及外部副本单独治理。 |
| `community_authors`、`community_catalog`、`community_versions` | 不透明作者和作品标识、可见性、去重加入总数、逐版署名和净化内容。 | SQL 公开投影 | 仅发布后公开，撤展、下架或擦除后停止分发。合法副本保留署名。 |
| SQLite 专用。`community_search_keys`、`community_search_fts`、`community_search_fts_config`、`community_search_fts_data`、`community_search_fts_docsize`、`community_search_fts_idx` | 公开快照版本的固定行号、字符三元组和 FTS5 索引参数。PostgreSQL 在公开版本表上维护表达式索引。 | 仅由审批后的公开版本派生，可从快照重建。 | 沿用公开版本保留规则，每次检索重新检查当前版本及可见性。 |
| `community_proposal_usage` | 代理提案限流。仅存独立流水号、账户 ID 和到期时间。 | SQL 账户用量 | 十五分钟后停止计数，由身份维护任务分批清理。删除工作区保留窗口内用量，删除账户时级联清除。 |
| `community_author_bindings`、`community_source_decks`、`community_proposals` | 私有作者、源工作区与原稿、绑定 grant 的规范提案和批准回执。 | SQL 私有发布绑定 | 本人在 15 分钟内审批。再次提议时清理该工作区本人过期且未批准的提案。销户或删除源工作区时清除绑定和提案，为作品写墓碑。 |
| `community_forks`、`community_additions`、`community_subscriptions`、`account_feed_preferences` | 目标工作区副本、初始私人卡映射、署名、账户加入去重键、首次订阅或主动获取的版本基线，以及跨工作区刷流偏好。 | SQL 个人设置和私有副本 | 作者只见聚合人数。销户清除本人订阅、偏好和去重键并更新人数；删除目标工作区时清理该工作区的复制记录。个人设置导出待接入。 |
| `community_fork_updates` | 私人卡组和逐版卡片映射、原地更新回执与保留的公开署名。 | SQL 私有副本 | 随目标卡组删除级联清理。作者和公开目录无权读取私人映射与回执。 |
| `community_hidden_decks`、`community_blocked_authors`、`community_reports`、`community_bans`、`community_moderation_audit` | 个人可见性选择、逐版举报、禁发与封号、操作者、理由、时间和结果。 | SQL 治理记录 | 个人设置限本人，举报和审计限授权处理；部署须规定保留期及申诉路径。 |

词句发音复用 `background_jobs`、`tts_syntheses`、`tts_provider_attempts` 和 `quota_operations`。保存配置/内容摘要、尝试回执、WAV 和词级时序。私有缓存关联工作区和卡片；公开缓存归发布工作区，经当前快照可见性授权后重用。删除私有卡片、卡组或工作区清除对应缓存正文，计量仍按原账期核对。按日账户记账使用日期和账户 ID 的摘要，仍可与账户关联；部署月计数无账户关联，财务证据独立于内容删除。数据库和部署备份涵盖这些记录。[词句发音仓储](../../server/crates/memoswish-storage/src/community/server_speech.rs)

## 2. 传输与服务端非 SQL 数据

| 路径 | 实际载荷与接收方 | 当前边界及运营方需填事项 |
| --- | --- | --- |
| App → 用户所选 REST 服务。Agent → MCP | 凭据、卡片、学习请求、提问及语言。服务端按权限返回资料和资产。 | 启用托管隐私策略后，受覆盖的 REST 业务请求（含私有资产读取）、MCP 工具调用和资源列表及读取均检查账户是否已确认当前隐私通知、接受当前条款并自述达到允许地区的成年门槛。API Token 和 MCP OAuth 凭据沿用账户当前限制。外部 AI、外部 TTS 等可选处理另查当前用途授权。部署须提供 TLS 并说明实际服务来源。[服务端隐私契约](server-enforcement.md) |
| 访客 → 已启用的社区服务 | `GET /v1/community/feed` 接受无认证头的请求，返回可用游标翻页的公开卡片预览。`GET /c/{id}` 无凭据时返回当前可见的公开分享页。 | 这些匿名入口只读取公开投影，无需账户隐私资格。访客刷流不创建学习会话。带有效查询的目录也允许限流的匿名搜索；无查询目录、详情及个人社区操作仍须认证，适用托管隐私准入。分享页若带认证头，也须经过账户准入。提案确认页的静态外壳可在登录前打开，读取提案及执行确认仍须本人会话。[社区协议](../protocol.md) |
| 浏览器或 App → 本实例注册 | 登录 ID、口令与显示名；网页另收两次口令确认、短期 CSRF Cookie/隐藏令牌、空蜜罐和可选 OAuth 请求 ID；托管时收告知版本、条款版本及成年地区自述。 | 口令只以哈希存入账户表。确认输入、CSRF 和蜜罐不进数据库；Cookie 仅供本主机验证，十分钟失效。OAuth 续接使用已有临时授权记录。托管确认与账户同事务保存，不增加 IP、生日或 user-agent 到隐私记录。来源与归一化标识用于现有准入槽；反代访问日志的保留另由运营者配置。 |
| 服务端 → 配置的 AI 兼容端点 | 卡片正反面标题、副标题及教学块中的正文和引文文本、代码及其语言、LaTeX 公式、列表项、表头和表格内容、图片替代文本、链接标题。另发送学习者的可选提问、目标 locale（业务入口未收到 locale 时采用卡片语言）、系统提示、配置的模型及请求参数。请求头包含随机 attempt ID 和运营方配置的 Bearer API key。卡片字段中排除 tenant/card 标识、图片文件、媒体路径、链接地址及任意附加属性。 | 外发须配置有效预算、稳定身份及字节和 TTL 上限，并具备当前外部 AI 用途同意。发送前持久登记 attempt，失败回退仍保留可能计费的责任。实际接收方由部署所配置的端点决定。[AI 实现](../../server/crates/memoswish-content/src/explain.rs) |
| 服务端 → ElevenLabs 词句发音 | 已同意 `external_tts` 的账户从运营者确认发布的可见快照选择词句。发送规范化文字、语言、模型、音色及发音参数。请求头携带运营方 API 密钥；供应商可观察服务端网络来源。返回 PCM 和原文字符时序。 | 显式启用后发送。确认实际区域、留存、训练与删除条款。工作区或公开快照的当前可见性控制缓存下载；App 在对应账户或访客服务器的资产目录保存已校验音频、配置摘要与定位索引。[适配器](../../server/crates/memoswish-media/src/tts/elevenlabs.rs) |
| 服务端 → HTTP TTS 或命令引擎 | HTTP 发送 model/input/voice/response_format/speed/language 及可选 API key，接收音频或时间戳 JSON。命令引擎的程序/模型/参数由部署配置。 | 本地程序也可能自行联网，运营方核实所有实际接收方/训练/保留事实。默认 `unconfigured` 不调用语音提供方；placeholder 提示音须显式选择，仅供演示或测试。[HTTP 引擎](../../server/crates/memoswish-media/src/tts/http.rs)、[引擎目录](../../server/crates/memoswish-media/src/tts/) |
| 身份提供者与委托客户端 | 登录浏览器跳转、code/token 交换、JWKS/发现请求、必要上游撤销。被授权客户端获取权限内资料。 | 上游自身保存及客户端另存由各自控制，运营方列明主体/地区/删除机制。无默认 Google/Apple 部署保证。[认证实现](../../server/crates/memoswish-auth/src/) |
| 服务端 → 配置的 SMTP 服务 → 收件邮箱 | 目标邮箱地址、发件地址、验证/恢复用途及一次性明文码进入邮件信封/正文；SMTP 认证使用运营方配置的凭据。 | SMTP 使用证书/主机名验证的 TLS；服务端仅有界内存投递，不持久保存正文，无耐久 outbox，失败通过显式重发恢复。数据库到期清理及销户不能删除提供者、收件箱、转发和邮件备份副本。运营方列明 SMTP/邮箱提供者、地区、日志与邮件保留期限、删除机制；不把验证码到期视为邮件物理删除。[邮件适配](../../server/crates/memoswishd/src/password_mail.rs)、[恢复指导](../operations/password-lifecycle.md) |
| 服务端 → 配置的 GlitchTip envelope 端点 | 构建版本、固定平台/错误/模块分类和作用域摘要生成的 event_id；不传 tenant/user、同意修订、原始异常、学习内容或原始栈。 | 默认关闭；HTTPS 接收方身份绑定用途版本，发送前持久记录一次外发边界，撤回后的已发送副本由运营方治理。转发归共享任务跟踪器，原停机截止时间耗尽即取消网络等待。[诊断设计](../design/diagnostics.md) |
| 本地/S3 资产与 CDN | 私有 `tenants/<tid>/`、共享 `shared/` 对象、音频/图片/BGM/APKG 导入媒体、版本和删除标记。 | 资产通过认证代理，客户端摘要校验。服务端完整 tenant 前缀及精确版本清理不覆盖用户另存或未知 CDN。S3 mock 证据不能代表生产桶验收。[对象边界](../design/account-lifecycle-erasure-object-writes.md) |
| Redis/内存准入 | 类别/租户准入键经命名空间摘要，token/time 计数及 TTL。 | 可丢弃的限流状态，SQL 保持业务权威。部署填写 Redis 备份、访问和到期策略。散列键仍可能关联租户。[Redis 实现](../../server/crates/memoswish-storage/src/redis_limiter.rs) |
| tracing、反向代理和诊断 | 当前 HTTP span 记录 method/path，路径可含对象/账户标识。各模块错误/任务日志由日志接收端保存。代理可能另存 IP/UA/访问时间。 | 应用未统一执行日志 TTL。AI 错误/配置脱敏仍有缺口，不能承诺日志绝无秘密。运营方填明实际日志字段、接收方和轮转，不把反向代理能力推定为已部署。[HTTP tracing](../../server/crates/memoswishd/src/api.rs) |
| 配置、密钥和安装备份 | data_dir、有效 TOML、数据库连接、JWT/OIDC/上游密钥，完整 SQL 和本地对象快照。 | 用户导出与安装备份边界不同，备份含明文密钥。冷备份 支持冷恢复，外层加密、期限及快照后抑制记录由运维管理。[备份操作](../operations/backup-restore.md) |

## 3. App 本地与导出副本

| 数据 | 实际位置/规则 | 删除与限制 |
| --- | --- | --- |
| 会话凭据 | `SecureSessionStore` 通过平台安全存储保存会话 JSON，旧 preferences 凭据迁移后移除。 | App 刷新 opaque 会话时轮换凭据并写入安全存储。退出时结束本机会话，并向服务器请求撤销 opaque 会话族。撤销未确认时保留待撤销记录。[会话存储](../../apps/mobile/lib/data/storage/secure_session_store.dart) · [会话迁移与密钥操作](../operations/session-keys.md) |
| 安装设置与标识 | SharedPreferences 的 `ltk.settings.v1`、`ltk.client_id`、`ltk.last_server_url` 保存设置、随机安装 ID 和最近服务器地址，安装 ID 随反馈批发送。`ltk.server_info.v1` 只保留最近一次成功获取的公开服务器资料、对应地址和时间，用于离线展示。[server info](../../apps/mobile/lib/presentation/settings/server_info_provider.dart) | 这些是安装级键，当前没有分类 TTL 或账户擦除时删除这些键的实现。应在部署政策中说明用途及清除应用数据的路径。[preferences](../../apps/mobile/lib/data/storage/prefs_stores.dart) |
| 快照、feed 偏好及旧归属登记 | SharedPreferences 的 v2 key 按 canonical server/kind/tenant/user AccountScope 摘要隔离，保留卡片快照、feed 偏好及 `ltk.scope.v1.<scopeHash>` 非凭据归属。学习页版本提醒使用相同范围的 `ltk.community_version.v1.<scopeHash>.<publicDeckId>`，仅保存已关闭或成功更新的最高公开版本，无上报。旧反馈 v2 key 只作为迁移来源；生产在线队列已迁到下述 SQL。 | 普通切换保留捕获范围，工作区/销户按确认归属清理；未知或损坏归属继续隔离。preferences 无多项事务耐久保证，也无统一年龄 TTL。[preferences](../../apps/mobile/lib/data/storage/prefs_stores.dart) |
| Study 缓存准入决定 | SharedPreferences 的 `ltk.study_policy_denied.v2.<accountHash>` 按服务器与账户范围记录是否拒绝缓存阅读，同一账户的各工作区共用此标记。升级后仍识别已知工作区的旧标记。 | 本地禁读标记在离线重启后继续生效，不随反馈上传。撤回资格时先写入本机，再向服务器发出请求。确认通过当前政策后清除已知标记。 |
| 学习/收藏 outbox 与本机收藏投影 | 生产 bootstrap 在应用支持目录保存 `learntok-community-learning.sqlite`（含 SQLite 日志文件）；每发行版一个库；demo 使用独立内存 outbox，不写此 SQL。outbox 保存完整 scope、seq、event_id、kind、payload、bytes、state、disposition：反馈含原 session/delivery/交互，收藏含 card/operation/desired_state/expected_revision。favorites 保存 scope/card/starred/revision。完整 scope 作为 SQL 分区键，不以文件名摘要隔离行；不存 bearer。 | 只提交对应服务器，服务器账户导出不包含未上传 payload、本机交付状态或缓存；无独立本机 SQL 用户导出入口，OS 备份可能含整库。普通切换/refresh 保留各范围；适用擦除删除 outbox/favorites。pending、failed、conflict 不按年龄或容量逐出；超限拒绝新准入。delivered/rejected 终态保留原 payload/处置，结算时每 scope 只留最新 500 项，不是永久本机历史；favorites 无 TTL。[数据库](../../apps/mobile/lib/data/storage/learning_database.dart)、[outbox](../../apps/mobile/lib/data/storage/learning_outbox.dart) |
| SQL 范围、清理责任与迁移墓碑 | 应用学习数据库中的 scopes 保存完整 server/kind/tenant/user、generation、closed、legacy_closed、external_cleanup；cleanup_targets 保存待删 scope；legacy_migrations 保存 scope/source_key/digest，不存旧队列副本。均是可关联安装控制数据。 | 无远端发送或用户导出。先持久关闭/推进世代，启动恢复删除 outbox/favorites，再恢复 preferences/资产/导出清理；SQL 数据与 cleanup_targets 的删除同事务，外部完成另行确认。擦除后 scopes 和 legacy_migrations 保留至移除应用数据/整库，防旧句柄及来源重现复活；未决 external_cleanup 阻止范围重新准入，无自动 TTL。只导入 key/hash/完整范围一致的 v2，事务提交 payload+digest 后清原 key；删除失败可重试但不重导。坏/异载荷/无归属 v1 来源保持隔离，不假装空队列。[迁移](../../apps/mobile/lib/data/storage/legacy_feedback_migration.dart)、[恢复清理](../../apps/mobile/lib/data/storage/learning_cleanup.dart) |
| 下载资产/临时文件 | 账号范围目录，摘要命名文件、`.part` 与 LRU 元数据。下载前校验来源，完成后校验摘要。 | 容量淘汰与账号擦除有边界，离线/设备备份/OS 生命周期不等于服务端删除。[资产缓存](../../apps/mobile/lib/data/cache/asset_disk_cache.dart) |
| 用户导出 | 账户导出与擦除 连接账户按 `learntok-account-export-<scopeHash>.json` 命名，默认目的地仍支持 `learntok-account-export.json`。文件位于应用文档目录，系统分享可在 cache/temp 留副本。 | `retire()` 等待本次写入/分享，普通切换保留归档。`erase()` 删除本实例文件名的应用副本，全局销户利用归属登记清已知范围。外部收件人、另存及 OS 备份需另管。[导出文件](../../apps/mobile/lib/data/auth/account_export.dart) |

账户导出与擦除 新个人导出按全局账户聚合本人各工作区的学习历史、紧凑投递、Token/grant 元数据、身份摘要与会话元数据，不含共享内容正文或其他成员学习。工作区导出另需完整导出权限，包含共享材料、用量、资产及最小终态 TTS 回执，不带个人投递或提交者身份。SQL 白名单在短事务内物化，资产在释放 SQL 锁后读取，响应前复核原凭据。结果仍在内存组装，缺 SQL 与对象跨资源一致快照。legacy 导出保留原兼容范围。密码、Token 摘要、随机登录状态及上游 credential 排除，jobs、审计、未决责任及未来隐私证据仍须由 分类保留 逐项核对适用导出/擦除范围。[HTTP 导出](../../server/crates/memoswishd/src/account.rs)、[旧导出](../../server/crates/memoswish-storage/src/identity.rs)

## 手机自带 AI

| 数据 | 存储、接收方与保留 |
| --- | --- |
| 提供方 URL、模型、API 密钥、开关、上限和当前来源同意 | 设备安全存储，撤回删除同意，删除设置移除整条记录。iOS 使用设备限定钥匙串项，Android 排除安全存储备份及设备间传输。账户导出和诊断不读取该记录。 |
| UTC 日请求计数 | 本机偏好保存日期与次数，跨来源共用。仅用于请求上限，不含 URL、模型、卡片或密钥。下一次跨日请求覆盖旧值，删除提供方配置时保留计数。 |
| 手机直连请求与结果 | 配置的服务收到 API 密钥请求头、有界卡片文字、可选问题或句子、语言与模型参数。模型目录只发认证头，连接测试发固定短文字。App 不留存请求和结果；选择私有卡组保存的例句形成未发布卡片，适用内容的既有保留与导出规则。 |
