# Memoswish 前后端通信协议（2.45）

## 1. 通用约定

| 项 | 约定 |
| --- | --- |
| 编码 | UTF-8 JSON，字段名 `snake_case`；APKG 上传使用原始二进制 |
| 时间 | 默认 RFC 3339 UTC 字符串，例如 `2026-09-21T13:33:20Z`；会话 `auth_time` 与隐私证据 `recorded_at` 使用服务端 Unix 秒 |
| 时长 | 毫秒整数，字段名以 `_ms` 结尾 |
| ID | 字符串（服务端使用 UUID v7），客户端不得假定格式 |
| 版本 | `PROTOCOL_VERSION = 2.45.0`，通过 `GET /v1/server-info` 下发；主版本不同时 App 必须提示升级 |
| 认证 | App API 使用 `Authorization: Bearer <lts_at_ 不透明访问令牌、JWT 或 ltk_ API Token>`；MCP OAuth 启用时 `/mcp` 额外接受 `lto_at_` 访问令牌；单用户模式可省略 |
| 错误 | App REST 非 2xx 返回 [`ApiError`](../protocol/schemas/api-error.schema.json)：`{"code": "...", "message": "..."}`；MCP 与标准 OAuth 端点使用各自错误格式 |
| 资产 URL | 以 `/` 开头表示相对服务端 base URL；私有资产仅向配置 API 的精确 origin 及资产端点携带 `Authorization` |

错误码包括 `bad_request`(400)、`unauthorized`(401)、`forbidden`(403)、`not_found`(404)、`session_expired`(410)、`conflict`(409)、`use_explicit_command`(409)、`quota_exceeded`(429)、`storage_quota_exceeded`(429)、`unsupported`(501)、`internal`(500)、`temporarily_unavailable`(503)。对象 PUT 准入饱和或关闭时返回 503，REST 响应带 `Retry-After: 1`，客户端可稍后重试。

`POST /v1/diagnostics/reports` 接受 `DiagnosticReport`（report_id、privacy_revision、captured_at_ms、purpose_version、build、platform、category、code、frames），返回 `DiagnosticReceipt`（report_id、duplicate）。仅当前本人第一方工作区凭据可提交；重复同内容返回 duplicate，ID 换内容或容量满返回 409，缺/旧用途证据返回 403，无效/超限 JSON 返回标准 400 envelope。body 上限 16 KiB，固定字段白名单，不能提交 tenant_id/user_id。客户端仅在 2.16+ 查询当前隐私用途并采集；旧 App 无须改变行为。保留、撤回、外发和覆盖边界见[诊断设计](design/diagnostics.md)。

隐私状态新增端点、字段、CAS 和撤回边界见[服务端隐私契约](privacy/server-enforcement.md)。隐私授权 在 2.11.0 上递增至 2.12.0，并追加独立 兼容性测试 检查点。

## 2. REST 端点

方法、路径、handler 与编译/运行注册条件见 [生成的 HTTP 端点参考](generated/http-endpoints.md)，覆盖 REST、OAuth、OIDC、MCP 及兜底路由。生成入口读取路由表达式，普通快速层测试检查漂移。公开载荷的 Schema 与 fixtures 见页首链接。账户、OIDC 和 MCP 的认证边界见下文。

资产访问通过认证代理 `GET/HEAD /assets/{key}?delivery=1&surface=content|feed|media&owner=<id>`。`owner` 对内容/信息流为卡片 ID，对独立曲库为曲目 ID；持久上传 独立资产可省略 owner。内容、信息流及独立媒体分别要求 `content:read`、`feed:read`、`media:read`，读者须有当前工作区成员关系。私有 key 必须属于完整 `tenants/<当前租户>/` 前缀，并有业务引用；持久上传 uploads 另外要求已发布、仍有引用的精确 attempt、存储命名空间与版本证明。磁盘存在不授予读取权限。内置 BGM Pad 是唯一匿名公共资产，其他 shared key 拒绝。

代理使用可信清单及 64 KiB 块摘要校验交付，完整对象上限仍为 64 MiB。清单必须匹配当前业务引用、精确对象身份、长度、MIME 和完整 SHA-256；清单不授予授权。ETag 为完整内容 SHA-256 的强标签。HEAD 和 If-None-Match 命中的 304 只读取已验证清单与对象元数据，不读取正文；HEAD 忽略 Range，返回完整表示的状态/头并省略 body。If-None-Match 支持列表、弱比较和星号，优先于 Range；If-Range 只接受相同强 ETag，其余退回完整表示。仅支持单区间，多段、畸形或不可满足范围返回 416。长度为 L 的 Range 只读取相交完整块，读取量至多 L + 2 × (65536 − 1) 字节。

首块在发头前验证；后续块验证后才发送。晚到损坏将终止正文，已发送的 200/206 不能改写为错误状态，损坏块不会发送。客户端须将正文读取失败、截断或长度/摘要不符视为下载失败，禁止将部分正文注册为成功缓存；完整下载成功缓存前仍须校验完整 SHA-256。元数据 304 不能检测同一记录身份下的潜在位损坏。未完成显式验证的旧资产不返回 304，沿用有界完整摘要读取；旧资产验证可恢复进度，不制造历史上传/发布回执。

私有响应使用 `Cache-Control: private, no-cache`，内置 Pad 使用 `public, max-age=86400`。对象 IO 不持 SQL 事务。发头前重查原凭据撤销、隐私资格、角色、成员及账户世代、租户墓碑和原选定发布/附件引用，覆盖全量、Range、HEAD、304；最终检查前删除附件会拒绝交付。通过最终检查的流可在既有 60 秒总期限内完成，之后的撤销不撤回已准入的流，后续请求须观察新状态。断开、损坏、到期及停止轮询都会释放句柄与许可。每进程最多 32 个 reader，其中旧式完整缓冲最多 2 个。

响应渲染覆盖卡面/visual/TTS/BGM、曲库/匹配/合成结果、重点卡、信息流及预取清单，REST 与 MCP 使用同一应用边界，旧 S3 URL 被替换，不回写 revision。账户导出的原始卡片/曲库副本及 DeckPack 导出同样返回当前实例的代理地址和原 key/摘要，不提供跨实例媒体搬运保证。资产交付 本身无新增 JSON 字段，当时保持 2.3.0；origin 与完整性收紧属于安全修复。

协议 2.3 引入的旧地址兼容入口已弃用。无 `delivery=1` 的旧地址仍可使用原 query token，并须通过业务引用及完整性检查。兼容入口不生成持久上传的发布证明，也不会从服务端访问旧外部 URL。新地址拒绝 query token，新的客户端集成应使用带 `delivery=1` 的地址和请求头认证。兼容范围见[兼容性矩阵](../compatibility/matrix.json)。客户端兼容外部 HTTP(S) 引用时使用独立无凭据下载；关闭自动重定向并逐跳计算 origin，拒绝降级、循环、缺 Location 或超过五跳。下载与恢复缓存都校验规范 SHA-256、声明长度及 64 MiB 上限，成功后才暴露本地文件供图片/音频使用。

## 3. 核心数据模型

### 3.1 Card（跨领域微卡片）

完整 Schema：[card.schema.json](../protocol/schemas/card.schema.json)，示例：[card.json](../protocol/fixtures/card.json)、[card-rich.json](../protocol/fixtures/card-rich.json)。

```text
Card
├── id, deck_id, template("basic"|"term"|"code"|"formula"|"qa"|...), language(BCP-47), tags[]
├── attributes: Map<String, Value>（自由扩展键值：难度、学科、年份、章节、来源等）
├── front: CardFace { title, title_lang?, subtitle?(音标/年代/分子式等), blocks: ContentBlock[] }
├── back:  CardFace（翻转后展示的释义 / 代码 / 公式推导 / 表格）
│          ContentBlock = text | code | math | image | quote | list | table | link
├── tts?:  TtsTrack { audio: AssetRef, text, language, voice, engine, duration_ms,
│                     words: WordTimestamp[] { text, start_ms, end_ms, char_start, char_end } }
├── bgm?:  BgmBinding { track: BgmTrack, policy(continue|switch_on_theme|silence), theme_key, base_volume }
├── ducking: DuckingParams { duck_ratio(0.25), attack_ms(150), hold_ms(120), release_ms(400), curve }
├── visual: CardVisual { background, accent, image? }
└── revision, created_at, updated_at
```

不变量（服务端写入时校验，客户端可以信赖）：

- `words` 按 `start_ms` 升序、互不重叠，且 `end_ms <= duration_ms`；`char_start/char_end` 是 `text` 的 Unicode 标量下标。
- `ducking.attack_ms <= 1000`，默认值满足产品规范“150ms 内压低到 20%~30%”。
- `revision` 每次内容变化递增，客户端缓存键为 `card_id + revision`，资产缓存键为 `sha256`。

### 卡片发音（2.30）

可选 `front.title_lang` / `back.title_lang` 指定标题的发音语言。可选 `lang` 只用于 Text 和 Quote 的正文。写入与发布校验 RFC 5646 BCP-47 标签语法，长度为 1–64 个 ASCII 字节，拒绝重复变体和扩展单字母。缺省、`und`、其他无确定语言的标签及仅含私用的标签不提供自动发音。Android 缺少录音及设备语音时按服务端发音能力选择回退。填写 `en-US`、`en-GB` 或 `zh-CN` 等可区分读音。将音标、拼音、释义和翻译放在副标题或独立未标记块，引用的 `source` 继续只用于展示。

更新卡片时，缺省的发音语言（包括按缺省解析的 `null`）可沿用该卡在保存事务中已有的标签。标题须在同一卡面上原文完全相等。正文须在同一卡面上块索引、块类型和原文完全相等，引用署名可独立修改。请求携带的标签优先。旁白与逐词时间戳在卡片语言和默认旁白文本都相同时保留。

公开卡照常使用 `front`、`back` 的 `PublicBlock` 数组。已标记的标题以首个 Text 块的 `title_lang` 表示，普通 Text / Quote 保留 `lang`。复制和原地更新将标题标记恢复到 `CardFace.title_lang`，将正文语言保留在原块。标签随卡片的 DeckPack 与便携包往返。旧快照无标记仍可读，旧客户端忽略新增字段。目录搜索证据与服务端音轨合成语义照旧。见 [ADR 0087](adr/0087-on-device-pronunciation.md)。

### 录音发音（2.31）

在有 `title_lang` 的卡面标题挂载可选的 `title_pronunciation_audio`，在有 `lang` 的 Text 和 Quote 正文挂载可选的 `pronunciation_audio`。两者都使用 `AssetRef`。`null` 显式清除录音。更新省略字段时，同一位置与类型的原文和有效语言均一致才沿用录音。

`POST /v1/media/pronunciation` 需要 `media:write`，直接提交音频字节及对应 `Content-Type`。接受 MP3（`audio/mpeg`）和 Ogg Vorbis（`audio/ogg`）。单段非空，最多 200 KiB 和 15 秒。响应返回工作区 `AssetRef`，挂载卡片后通过卡片响应的交付 URL 下载。符合限制的工作区现有素材也可挂载。上传沿用租户存储额度。便携导入可在同一请求中提交卡组与录音。

社区的标题投影与 Text、Quote 统一使用公开 `pronunciation_audio` 字段。经审批后 `GET /v1/community/decks/{id}/versions/{version}/pronunciation/{clip}` 按版次与查看者的可见性提供录音。公开快照使用公开片段标识。发布版内录音累计最多 8 MiB，相同录音只计一次。副本和原地更新使用目标租户自己的媒体。DIFF1 的差异摘要以 `pronunciation audio changed` 表示录音变化。见 [ADR 0091](adr/0091-recorded-pronunciation.md)。

### 服务端词句发音（2.33）

`GET /v1/server-info` 的 `features` 含 `server-pronunciation-v1` 时，部署提供词句发音。`server-pronunciation-config-v1:<sha256>` 公布引擎、模型及音色配置的摘要，用于 App 缓存键。客户端可在音轨 GET 或 POST 请求中发送 `X-Memoswish-Speech-Config`，摘要不匹配时返回 409。缺少此能力时使用录音和设备语音。

| 方法 | 路径 | 结果 |
| --- | --- | --- |
| POST、GET | `/v1/cards/{id}/pronunciation/{revision}/{block}` | 当前工作区卡片的 `TtsTrack`，类型见 [Card schema](../protocol/schemas/card.schema.json) |
| POST、GET | `/v1/community/decks/{id}/versions/{version}/cards/{index}/pronunciation/{block}` | 可见发布版次的 `TtsTrack` |
| GET | 在上述路径后加 `/{clip}` | `audio/wav`，clip 等于响应 `audio.key` |

`index` 从零起。`block` 为对 `BCP-47 语言标签 + U+0000 + 原始文字` 的 UTF-8 字节计算的小写十六进制 SHA-256。取有语言标签的卡面标题、Text 或 Quote。POST 提交空 JSON 对象，由服务端读取卡片及文本。响应里的 `text` 是实际朗读文本，`words` 使用该文本的 Unicode 标量偏移，`audio.url` 通过当前实例下载。该音轨不回写卡片。

工作区请求和登录者的公开请求均需第一方工作区会话与当前 `external_tts` 同意。游客可 GET 可见快照的缓存音轨与 WAV。仅配置的社区运营账户通过发布确认的可见公开快照可在缓存未命中时通过 POST 生成。工作区路径只读取已有缓存。被封禁的账户 POST 返回 403。内容不可见、修订过期、词句摘要不匹配或无可生成来源与缓存时返回 404。供应商失败与单次尝试尚未发布返回 503。达到 UTC 自然月部署字符上限返回 429 `speech_monthly_cap`，达到 UTC 日账户上限返回 429 `speech_daily_cap`。缓存命中无需新额度。App 遇字符上限时静默结束本次尝试。详见 [ADR 0092](adr/0092-community-server-pronunciation.md)。

### 内容版本与条件写入

[CardDraft](../protocol/schemas/card-draft.schema.json) 的 `expected_revision` 在 2.x 可选。提供时更新必须匹配当前卡片版本，冲突返回 `conflict`，message 含 `current revision N`。缺省采用 last-writer-wins，成功返回新的 revision。新建省略 ID 和版本，提供 ID 的缺失目标返回 not_found。零版本、重复目标、新建附版本及版本溢出均拒绝，普通内容批次 SQL 原子。

`DELETE /v1/cards/{card_id}?expected_revision=N` 使用相同前提，失败不会删除。省略查询参数保留旧客户端行为。MCP 的 `card_delete`、`card_upsert`、`bgm_generate`、`bgm_upload` 和按卡版本映射见 [MCP 文档](mcp.md)。内容编辑目前通过 MCP 提供，REST 继续使用已记录入口。

BgmTrack.revision 为曲库记录的独立版本，历史 JSON 缺省为 1。卡片内嵌曲目保留挂载快照。整 deck BGM 使用有界目标快照，超过 500 张明确失败，快照后新增卡片不属于本次命令。单次 BGM 批次整体提交或回滚。

TTS 在准备前记录版本，挂载必须匹配，准备期间的变更会导致失败。配额、provider、PUT、内容批次、逐卡 TTS 和 BGM 批次各有提交点，复合命令后续失败可以保留先前效果。冲突后读取当前内容再决定后续操作。

### 3.2 FeedPage 与 PrefetchManifest

Schema：[feed-page.schema.json](../protocol/schemas/feed-page.schema.json)。

- `items[].slot`：会话内全局递增序号，埋点必须原样回传。
- `items[].reason`：`due | new | reinforce | surprise`（可变奖赏），客户端可据此做微动效（例如 surprise 卡出场彩带）。
- `prefetch.window_before / window_after`：建议的环形缓冲窗口（默认 3 / 5）。
- `prefetch.entries[]`：按 `priority` 升序下载并解码 `assets`；同一 `sha256` 只下载一次。
- 翻页：用上一页 `next_cursor` 与同一个 `session_id` 请求下一页。当剩余未看卡片 ≤ `window_after` 时 App 应发起下一页请求。

#### 可重放发页

[FeedQuery Schema](../protocol/schemas/feed-query.schema.json) 的可选 `request_id` 由客户端在首次发送前生成，传输失败重试保留同一值，与 session_id/cursor 互斥。身份和会话限于当前 tenant/user。使用该字段后，续页须携带原 session_id 和不透明 next_cursor，deck_id 与 limit 的原始可选值保持一致。省略 limit 表示绑定缺省上下文，重放时直接恢复首次解析默认值后的完整页。

相同身份返回同一 FeedPage，包括 generated_at、card/prefetch 快照和后继 cursor。相同身份更换 deck/limit 返回 409 conflict。未知、跨用户/租户或过期 cursor 返回 410 session_expired，不能新建会话。每次成功发页或重放延长持久 deadline，24h 无活动后终止。过期首次 request_id 同样返回 session_expired，客户端显式刷新时生成新身份。

旧客户端省略 request_id 时保留按调用推进的行为，使用 s:<slot> cursor，不获得跨请求重放。首次缺省身份仍可使用旧式客户端 session_id，带 cursor 的未知 session 不会重建。所有新发页经回执/会话原子事务。新路径无需新主版本，旧路径继续兼容。会话密钥 使用 2.4.0，信息流分页 的加法契约使用 2.5.0。

已发内容保持不可变，活卡后续变化或删除不替换回执。账户/成员范围删除会删除其会话及回执。资产交付 在应用门面把回执副本中的资产地址渲染为同源认证代理 URL，回执本身保留原资产引用。资产读取仍检查当前权限及引用，活卡删除后历史页仍可重放，对应私有资产读取返回 404。会话密钥 凭据旋转保留同一用户的学习会话，已消费或撤销的凭据不能读取回执。preview 仍经过普通发页，投递归因 负责显式 preview 行为。

### 3.3 FeedbackBatch（无感行为埋点）

Schema：[feedback-batch.schema.json](../protocol/schemas/feedback-batch.schema.json)。

每次卡片离开视口生成一条 `ImplicitFeedback`：`dwell_time_ms`、`loop_count`、`swipe_velocity`（视口高度/秒）、`swipe_direction`、`flipped`、`double_tapped`、`long_pressed`、`muted`，以及 2.37 起可选的 `recall_failed`。

- `event_id` 为客户端 UUID，服务端按 `(tenant, user, event_id)` 定位不可变事件。同一 `session_id` 和全部类型化事件字段相同才计入 `duplicates`（客户端可视为成功）；同一身份的不同载荷逐事件拒绝，现有 `rejected[]` 中的 `event_id` 对应 `reason: "conflict"`，不计入 accepted 或 duplicates，原事件与投影保持不变。此处的逐事件 conflict 状态使用既有字符串字段，不增加线枚举、字段或协议版本。
- `accepted` 只在该事件和后继 memory 投影同事务提交后增加。新事件按当前版本计算；并发冲突在有限预算内重新读取和计算，耗尽返回 HTTP 503 / `temporarily_unavailable`。永久数据库错误返回既有错误 envelope；批次已提交前缀可重传，判重不会再次应用。
- 载荷比较包含 `session_id`、`event_id`、`card_id`、slot、shown_at 和全部交互字段；忽略批次 `client_id`、`sent_at`、服务端接收时间及推导 rating。时间按 UTC 瞬间规范化并保留纳秒精度，速度按 f32 类型值比较（正负零相同）。历史事件保留原始内容；duplicate 不对历史投影是否完成作证明，也不会触发自动重放。
- 客户端批量策略：满 20 条或 10 秒或 App 进入后台时上报；失败时持久化到本地队列并指数退避重试。

服务端信号解释（可在 `memoswish-feed::signals::SignalPolicy` 调整）：

| 信号 | 解释 | FSRS 评分 |
| --- | --- | --- |
| `recall_failed`（2.37） | 学习者在背面标记「没记住」，优先于其余信号 | Again |
| `dwell < 1500ms` 且上滑且未翻转 | 学过的卡片：已掌握。没学过的卡片：还没看，约 16 小时后再出现；届时再次快划才算已掌握 | Easy；没学过的卡片第一次不评分 |
| `long_pressed` | 求助 AI 解析，掌握不牢，但未必没记住；停留多久都算 | Hard |
| `flipped`（2.45） | 看过答案并继续；停留多久都算，因为时间里既有回想也有读答案 | Good |
| `double_tapped` | 点赞 / 加入重点记忆库 | 不影响评分，标星 |
| `dwell > 120s`，且没有以上任何操作 | 疑似挂机 | 忽略 |
| 其它 | 正常学完 | Good |

`loop_count` 只作记录。朗读会自动循环，听几遍不代表记得费力，也不代表收藏。

2.45 之前签发的投递按签发时的规则解释：翻面后停留满 8 秒记为 Hard。2.40 之前签发的投递，非静音的 `loop_count >= 2` 记为 Hard 并标星，停留超过 120 秒一律忽略。2.37 之前签发的投递还有两处不同：长按仍判为 Again，补传时间不影响结果。2.39 之前签发的投递中，第一次快划没学过的卡片仍判为 Easy；已经这样排期的卡片保留原来的日期。

### 3.4 社区分享与匿名刷流（2.23）

所有社区地址相对实例安装基址解析。目录、详情与分享链接共用 `public_deck_id`；`c/<public_deck_id>` 指向当前可见版本。每次分页、重放和复制都要重新检查撤展、墓碑、逐版下架和作者封禁。分享页收到第一方 Bearer 后按会话账户过滤本人隐藏与屏蔽的内容，凭据无效返回 401；无凭据时按访客读取。

| 使用场景 | 请求与响应 |
| --- | --- |
| 访客首刷 | `GET /v1/community/feed` 接受不透明 cursor 和有界 limit，返回 [AnonymousCommunityFeed](../protocol/fixtures/anonymous-community-feed.json)。数组元素均为预览，无学习会话。 |
| 登录学习 | `GET /v1/feed` 省略 `include_community` 或为 false 时仍返回 FeedPage。显式 true 协商 [MixedFeedPage](../protocol/fixtures/mixed-feed-page.json)，每项由 `item_kind` 标记。learning 保留原卡和回执，community_preview 的 `delivery_id` 必须存在且为 null，`card_index` 从零索引有序快照。仅学习项可进入反馈和预取清单。游标绑定请求者与协商格式。 |
| 账户偏好 | `GET/PATCH /v1/me/feed-preferences` 由会话确定账户，线名统一为 `only_own_knowledge`（设计稿原名 `only_my_knowledge`）。读缺省 false，PATCH 必须显式传布尔值。开启后所有页、空库及重放均只返回学习项；显式卡组复习也只返回学习项，即使请求了带标签格式。 |
| 目录与详情 | PublicCatalogQuery 支持 language、tag、difficulty 和分页，2.27 起接受概念查询 q，2.40 起接受 `sort=popular`（加入人数多的在前）或 `sort=newest`（最近发布或更新的在前），省略时仍按卡组 ID，带 q 时忽略；游标绑定顺序。摘要包含卡数与 `added_by_count`；详情携带净化的有序快照。总数按成功加入作品的不同账户计算，跨版本及目标工作区去重。 |
| 发布与更新 | [提案请求](../protocol/fixtures/community-proposal-request.json) 中 target.action 为 publish 或 update，更新必带公开 ID 与 expected_version。发布者选择有序源修订、笔名及权利声明。服务端过滤私有内容、分配不透明作者 ID、存储并返回预览与省略项，代理仅取得提案回执。 |
| 批准与撤展 | 本人确认 [CommunityApproval](../protocol/fixtures/community-approval.json)，只提交 proposal_id、snapshot_digest 及明确接受的 license。服务端读取原提案，在同一事务复核授权、CAS 和有效期，消费并保存回执。撤展使用公开 ID 和期望版本。 |
| 复制、订阅与治理 | CommunityFork 选定公开 ID 与版本，目标工作区由认证上下文提供；幂等回执给出目标私有卡组 ID。订阅、隐藏、屏蔽均提交期望布尔状态；举报还需具体版本与原因。学习进度仅属于私有副本。 |

2.34 起，混排查询可选 `preferred_community_language`。App 用当前界面语言发送。新投放按主要语言（如 `zh` 匹配 `zh-Hans`）优先排序，缺省或不匹配时仍可推荐其他符合条件的卡组。已关注作品及其版本提示保持可见，已加入的卡组继续以私有学习副本为准。语言偏好不改变发页回执重放或社区目录过滤。2.36 起访客刷流也接受同名可选参数：服务端先按卡组顺序返回主要语言匹配的卡组，再返回其余卡组，分页不重复不遗漏；游标绑定所选语言，换语言须从头加载。App 首页请求直接带上界面语言，不为探测协议多等一次往返；旧服务端以 400 拒绝未知参数时，本次会话改为不带语言重试。后续分页沿用首页所用的语言。

每次发出预览后，同一账户在 24 小时内不会再次收到同一公开版本、同一卡序号的新投放。重放不延长这段时间。页回执保存预览位置、公开卡组 ID、版本、卡序号、混排余额和发页时间，随学习会话的滑动期限保留。服务端不记录预览的跳过或互动事件。

下表列出社区 API 的路径，运行条件见[生成的 HTTP 参考](generated/http-endpoints.md)。带查询的目录搜索允许受限的匿名访问，其余入口须认证。工作区来自已验证会话，账户由服务端从本人身份取得。

| 方法与安装基址下的路径 | 输入 | 成功响应 |
| --- | --- | --- |
| GET `v1/community/decks` | [PublicCatalogQuery](../protocol/fixtures/public-catalog-query.json) 查询参数，带 q 时允许访客访问 | 200 [PublicCatalogPage](../protocol/fixtures/public-catalog-page.json) |
| GET `v1/community/decks/{public_deck_id}` | 当前可见版本 | 200 PublicDeckDetail |
| POST `v1/community/proposals` | 第一方 CommunityProposalRequest，target 指定首发或更新 | 201 CommunityProposalPreview |
| GET `v1/community/proposals` | 本人在选定工作区的待审提案 | 200 CommunityProposalPreview 数组 |
| GET `v1/community/published` | 本人从选定工作区公开、目前仍可见的卡组（2.41），最近发布的在前 | 200 [PublishedDeck](../protocol/fixtures/published-deck.json) 数组 |
| GET `v1/community/proposals/{proposal_id}` | 本人登录后读取暂存预览 | 200 CommunityProposalPreview |
| POST `v1/community/approvals` | 本人第一方 CommunityApproval | 200 PublicDeckDetail，同一批准重放返回原回执 |
| DELETE `v1/community/proposals/{proposal_id}` | 本人拒绝待审提案 | 204 |
| POST `v1/community/unpublish` | 源工作区 CommunityUnpublish | 204 |
| POST `v1/community/forks` | 目标工作区 CommunityFork | 200 CommunityForkReceipt，重试返回同一副本 |
| GET `v1/community/forks/{public_deck_id}` | 第一方当前工作区，对可见作品查询现存私有副本，可用 `deck_id` 匹配正在学习的副本 | 200 CommunityForkReceipt 或 JSON null；省略 deck_id 时选已应用版本最高者，同版按私有卡组 ID 排序 |
| POST `v1/community/fork-updates` | 第一方目标工作区，[CommunityForkUpdate](../protocol/fixtures/community-fork-update.json) 指定 deck_id、public_deck_id、public_version | 200 [CommunityForkUpdateReceipt](../protocol/fixtures/community-fork-update-receipt.json) |
| GET `v1/community/fork-diff` | 第一方工作区所有者，[CommunityForkDiffQuery](../protocol/fixtures/community-fork-diff-query.json) | 200 [CommunityForkDiff](../protocol/fixtures/community-fork-diff.json) |
| GET `v1/community/fork-overlap` | 第一方目标工作区，CommunityFork 查询参数 | 200 [CommunityForkOverlap](../protocol/fixtures/community-fork-overlap.json) |
| PUT `v1/community/subscription`、`v1/community/hidden-deck`、`v1/community/blocked-author` | 分别为 CommunitySubscription、CommunityHide、CommunityBlock | 204 |
| GET `v1/community/subscriptions` | 本人账户，CommunityListQuery | 200 [CommunitySubscriptionsPage](../protocol/fixtures/community-subscriptions-page.json)，每项含当前可见的 deck 摘要和 has_new_version |
| GET `v1/community/author-profile` | 本人在当前源工作区的作者资料 | 200 [CommunityAuthorProfile](../protocol/fixtures/community-author-profile.json)，尚未设置时返回 `{}` |
| PATCH `v1/community/author-profile` | 同一身份与工作区，[CommunityAuthorProfileUpdate](../protocol/fixtures/community-author-profile-update.json) 仅含必填 pseudonym | 200 CommunityAuthorProfile，首次设置分配公开作者 ID，后续改名沿用该 ID，仅影响以后确认的版本 |
| GET `v1/community/hidden-decks` | 本人账户，CommunityListQuery | 200 [CommunityHiddenDecksPage](../protocol/fixtures/community-hidden-decks-page.json)，从 public_deck_ids 取 ID，连同 `hidden: false` 调用上表 PUT 取消隐藏 |
| GET `v1/community/blocked-authors` | 本人账户，CommunityListQuery | 200 [CommunityBlockedAuthorsPage](../protocol/fixtures/community-blocked-authors-page.json)，从 public_author_ids 取 ID，连同 `blocked: false` 调用上表 PUT 解除屏蔽 |
| POST `v1/community/reports` | CommunityReport | 第一方账户提交整组或逐卡报告，成功返回 204。按本人、作品、版本及目标去重，保留第一次。 |
| GET `v1/community/owner/card-reports` | CommunityListQuery | 第一方工作区会话读取本人发布作品的开放逐卡报告。按作品、版本、卡片分页，返回 CommunityCardReportsPage。 |

三个账户列表共用 [CommunityListQuery](../protocol/fixtures/community-list-query.json)。cursor 可省略，服务端对 limit 取缺省值 20，并校验范围 1–50。游标绑定本人及列表类型，每页重查；到末页省略 next_cursor。隐藏和屏蔽清单仅列本人已保存的不透明 ID，撤展或下架后仍可解除。订阅页遵循目录可见性。首次订阅时以当时公开版本为基线；本人主动复制或更新到较新版本后推进基线。当前版本高于基线时 has_new_version 为 true。翻页和重复订阅均不清除提示，也不更新私有副本。

从 2.26 开始，更新在指定工作区内原地应用更高且可见的版本。撤展、隐藏、屏蔽、治理与复制采用同一规则。只有当前工作区所有者可更新对应作品的真实副本。旧客户端仍通过确切版本复制接口创建独立副本，已经原地更新的副本不作为复制回执。较旧版本及已复制的起始版本无法作为更新请求。仍可见的已应用目标支持回执重放，重复请求不会再次扣额度。回执中 updated、added、archived 分别统计内容更新、新增及状态变为 archived 的张数，kept_local 统计因本地修改、移动或删除而跳过的已绑定卡片。保持私人卡片 ID、FSRS 和学习历史。归档前实际投递的卡仍接受绑定到原投递的反馈。新投递在卡片属性内提供已验证的旧版署名，供 2.25 客户端读取。若更新结果超过 500 张未归档卡，返回 400 `bad_request` 并提示拆分卡组后重试。具体匹配及归档边界见 [原地更新决定](adr/0083-in-place-community-fork-updates.md)。

2.23 的读取端忽略响应中的新增字段，包括预览动作和公开块内的附加字段。未知字符串形式的 bgm_preset_id 按无配乐处理。固定许可、提案动作和区分学习项与预览的标签必须可识别，公开块只解码支持的类型。写入命令仍校验允许的字段与预设。

[公开快照](../protocol/fixtures/public-deck-snapshot.json) 只含 Text、Code、Math、Quote、List、Table。投影时将卡面标题和副标题按顺序转为 Text 块，再附其余允许的块。按纯文本或受限结构渲染；不执行 HTML、自动链接或远程加载。可选 BGM 只传内置预设 ID。源作者与贡献者、来源、修改说明、已有权利声明、固定许可 `CC-BY-SA-4.0` 随版本及合法副本保存。发布端拒绝空卡组、清洗后无内容的卡和权利不明的来源。

摘要为小写十六进制 SHA-256，输入为服务器 [CanonicalCommunityProposal](../server/crates/memoswish-core/src/community.rs) 的 RFC 8785 UTF-8 字节。源卡顺序以及完整净化后的公开快照均参与摘要；第一方直接发起时 client_id 与 grant_id 同为 null。示例提案的 tenant_id、user_id、client_id、grant_id 依次为 `workspace`、`account`、`client`、`grant`，可与公开夹具复算摘要。私有绑定只在服务端保存，批准链接本身不授予权限。

#### 更新差异与加入重叠预检（2.29）

`GET /v1/community/fork-diff` 按私有卡组、公开作品及更高的可见目标版本计算操作计划。limit 可在 1–20 之间，默认 10。next_cursor 为 null 时到末页。每页含完整计数，entries 仅列新增、修改、归档及保留本地条目。修改的 changes 是受限的前后片段；保留本地的条目可能没有标题（例如用户已移走或删除对应卡）。旧版无法追踪卡片时，legacy_untracked 为 true，现有卡不改动。页间计划变化时返回 409。App 用 preview_token 提交更新，应用前重查同一计划。已经提交的更新仍支持回执重放。

`GET /v1/community/fork-overlap` 在目标工作区中只检查可验证归属当前账户的卡组，比较同源关系、双面归一文本或 Shell 命令。匹配张数以待加入版本为分母，同源或匹配至少 50% 才返回。最多扫描最近 2,000 张卡且每张最多读取 16 KiB，最多返回 10 组。scan_limited 表示内容计数为下界，more_matches 表示还有合格的重叠卡组。客户端继续使用原复制入口提交。具体范围见 [ADR 0086](adr/0086-community-update-previews-and-overlap-alerts.md)。

#### 目录概念搜索（2.27）

`GET /v1/community/decks?q=find&language=zh&tag=shell` 搜索可见的当前公开版本。匿名搜索和第一方会话搜索共享社区刷流的来源限流，超额返回 429。会话按本人隐藏和作者屏蔽过滤，无效凭据返回 401。省略 q 时继续按公开作品 ID 浏览且要求会话。

q 为 1–120 个 Unicode 字符，去掉首尾空白后须非空，禁止控制字符。匹配忽略 ASCII 大小写，将连续空白视为一个空格。支持中文子串与命令字面短语，如 `git log`、`-n`、`find .`。查询在一个公开字段内匹配，卡组标题、简介、标签及卡片正反面正文、代码、公式、引文正文、列表项目和表格单元均可命中。答案或解释写在卡背时可搜索。language、tag、difficulty 沿用精确过滤，difficulty 只匹配发布者明确给出的值。

每项搜索结果包含 `search_match.matching_card_count` 及最多三条、每条至多 120 字符的纯文本 `snippets`。同卡多次命中只计一张。仅卡组元数据命中时计数为 0，摘要为空。排序依次按代码或命令标签命中的卡数、元数据相关度、所有命中的卡数降序，最后按公开作品 ID 升序。limit 缺省 20，范围 1–50。游标绑定访客或账户、规范化查询和过滤项。翻页重查当前可见性。

提案可在所选卡片的 `public_tags` 中显式选择最多 16 个已有源卡标签。每个标签至多 80 字符，并经现有私有引用检查。所选标签作为纯文本写入卡背，提交审批者可在预览中核对。投影转换为可复制卡片后，每面最多 32 个内容块。超出上限时拒绝提案或批准，并指出源卡 ID。独立的 `cmd:find` 等标签可作为直接卡片命中。命令名以 ASCII 字母、数字或下划线开头，后续也可包含连字符、句点和加号。已发布快照中的正文可立即搜索，未选入公开版本的标签及私人生成的解释不进入索引。[搜索设计](adr/0084-community-concept-search.md)

#### 逐卡报告（2.28）

`GET /v1/server-info` 的可选布尔值 `community_card_reports` 仅在社区已启用且逐卡提交路由已注册时为 true。访客和登录后的客户端只有收到 true 才展示逐卡报告入口。字段缺失或为 false 时隐藏入口。登录后恢复访客报告意图时，重新检查当前实例的能力，能力缺失时提示用户。

逐卡报告同时提交 `public_deck_id`、`public_version` 和 `card_id`。卡 ID 以原版 `snapshot.cards` 的顺序编码为 `card-1`、`card-2` 等。在混排预览中可用 `card_index + 1` 得到编号。Study 的普通和混排学习页通过可选的 `FeedItem.community_report_target` 提供这三个字段。签发与重放均按副本映射核验卡片 ID 和投递修订。没有可信映射时省略字段。旧客户端可忽略该字段，`Card.attributes` 继续保留作者属性，其中的同名字段对报告目标无效。

历史版本仍可报告，前提是提交时该版对本人可见。越界卡或不可见版本返回 404，非法字段返回 400。逐卡 `reason` 接受 `incorrect_content`、`unclear`、`licence_attribution`、`copyright`、`privacy`、`abuse`、`spam`、`unsafe` 或 `other`。可选 `note` 是最多 500 个 Unicode 字符的单行纯文本，拒绝控制字符。整组报告省略两个新增字段，原 `reason` 格式继续接受分类、冒号后说明及归为 `other` 的自由文本。两种报告共用账户限流，超额返回 429。

发布者请求接受 `limit`（1–50）和 `cursor`。每组返回 `target`、所报卡面 `snapshot` 与分类计数 `categories`。后页使用 `next_cursor`，游标绑定发布者及其工作区。账号和说明仅通过实例治理入口读到。公开新版批准时记录可确认的内容或署名修订。具体判定见 [ADR 0085](adr/0085-community-card-reports.md)。

## 4. 版本演进规则

1. 新增可选字段 = 次版本号 +1，双端必须容忍未知字段。
2. 删除 / 重命名字段或改变语义 = 主版本号 +1，必须同时更新 `docs/protocol.md`、重新生成契约、更新 App 解析代码，并说明旧客户端的升级要求。

### 近期协议变更

| 版本 | 变更 |
| --- | --- |
| 2.38.0 | 新增学习清单 `GET v1/learning/decks` 与 `POST v1/learning/decks/{id}/control`；信息流增加 `mode=study`，只学本人的卡片并先复习到期的，以及 `mode=discover`，登录后可以只浏览社区卡片；统计的到期数不再计入已隐藏或移出清单的卡片。 |
| 2.39.0 | `mode=study` 学完到期和新卡后返回空页，刚才没记住的卡片约 10 分钟后或队列末尾再出现；新增 `mode=practice` 提前练习未到期的卡片；两者的响应带 `progress`。到期数与投放采用相同口径。手机时间比服务器快时，按上传时间校正复习时间。 |
| 2.40.0 | 信息流、学习统计和学习清单接受 `utc_offset_minutes`，按本地学习日判断到期，学完当天的卡片后当天不再有新的到期卡片。朗读循环次数不再影响评分和收藏；看过答案或要点后停留超过 2 分钟也计为一次复习。不再返回 `recommended_retention`。新增 `GET`/`POST v1/learning/decks/{id}/progress`，备份和搬家时读取、恢复学习进度。社区目录接受 `sort`。 |
| 2.41.0 | 新增 `GET v1/community/published`，列出本人公开的卡组和它们在工作区里的来源，App 据此更新已有作品，不再重复发布。服务端以 `published-decks-v1` 声明支持。 |
| 2.42.0 | 服务器能发送找回密码的邮件时，`GET v1/server-info` 的 features 含 `password-email-v1`，App 登录前据此说明能否用邮件找回密码。 |
| 2.43.0 | `mode=study` 接受 `review_limit`，把积压的到期卡片分到几天，`progress` 增加 `later` 和 `last_review_at`。Anki 导入支持当前版本默认导出的 `collection.anki21b`、文件里的复习进度，以及用 `part` 分次导入超过 500 张的文件；报告增加 `cards_total`、`cards_skipped` 和 `progress_restored`。 |
| 2.44.0 | `POST /v1/content/decks/{id}/cards` 往已有卡组里一次添加一批卡片，`GET /v1/decks/{id}/cards` 接受 `query` 在卡组内查找。每日新卡、连续天数和学习动态统一按凌晨 4 点换日。 |
| 2.45.0 | 看过答案、没有标记没记住的卡片一律记为 Good，不再因为停留超过 8 秒判为 Hard。同一天学的卡片到期日稍微错开。每日新卡上限只计当天第一次学的卡片，以前发出却没学的不再叠加；被上限挡住的新卡计入 `progress.next_due_at`。`FeedItem` 增加可选 `lapses`，`StarterDeck` 增加可选 `explained_in` 和 `card_count`。 |
| 2.37.0 | 反馈增加可选 `recall_failed`，长按改判为 Hard；学习偏好增加每日新卡上限与保持率建议；新增 `GET v1/stats/activity`、`DELETE v1/decks/{deck_id}`；解释增加可选 `task`（更多例句、检查句子）；复习历史、隐藏卡片、隐藏卡组和屏蔽作者返回可选名称。 |
| 2.36.0 | 访客刷流 `GET v1/community/feed` 接受可选 `preferred_community_language`，同主要语言的卡组排在前面，其余随后。 |
| 2.35.0 | 密码注册增加可选 consent，托管开户与告知、条款和成年地区声明同事务提交。 |
| 2.34.0 | 登录 Study 混排接受可选的社区预览优先语言。 |
| 2.33.0 | 增加服务端词句发音能力、可见卡片定位、缓存音频交付与字符上限错误。 |
| 2.31.0 | 卡面标题与 Text / Quote 可挂载发音录音，随便携媒体和社区版次往返。 |
| 2.30.0 | 新增卡面标题和 Text / Quote 的可选发音语言，随公开投影及便携内容往返。 |
| 2.29.0 | 增加私有社区副本差异、确认令牌及加入重叠预检。 |
| 2.28.0 | 社区报告可指向公开版本中的单张卡片。发布者可查询开放报告及原快照。 |
| 2.27.0 | 社区目录支持可选 q 及每组匹配证据，带查询时允许限流的匿名读取。提案允许显式选择公开卡片标签。 |
| 2.25.0 | 复制署名可携带来源实例配置生成的可选 `source_url`。按原结构字段顺序紧凑编码 attribution，再对 UTF-8 字节取 SHA-256 可核对卡片摘要。旧副本保留原有摘要，缺少来源地址时省略分享入口。 |
| 2.26.0 | 新增当前工作区副本查询和原地更新回执。DeckPack 新增可选的逐版署名索引 `community_notices`。公开快照和旧复制请求保持兼容。 |
| 2.24.0 | DeckPack 和便携包的 content 可携带卡组级 `community_notice`，含公开作品版本 origin 与完整 attribution，空卡组也保留。 |
| 2.23.0 | 持久 TTS 回执新增可选 `error_code`，用于报告工作区媒体额度拒绝；新增社区公开投影、逐版分享、匿名与协商混排及账户刷流偏好 |

## 5. Anki 二进制导入

`POST /v1/decks/import/apkg?title=Biology&language=en` 接受 `application/octet-stream` 原始文件。超出 10 MiB 或无法读取的请求体、错误 ZIP 和不支持的内容返回 400 `ApiError`。并发预算或卡片写入额度不足返回 429。REST 对导入请求执行租户限流。

`ApkgReport` 由内容适配器定义，字段为 `deck`（现有 Deck）、`notes_read`、`cards_imported`、`cards_total`（整个文件的卡片数）、`cards_skipped`、`progress_restored`、`media_imported`、`audio_omitted`、`warnings`（英文字符串数组）与 `warnings_truncated`（布尔值）。音频计数按唯一 `[sound:...]` 文件汇总。最多 100 条警告，每条最多 1024 字符。默认语言为 `und`。不自动生成 TTS。

接受 Anki 2.1.50 起默认导出的 `collection.anki21b`（zstd 压缩，媒体清单为 protobuf），以及旧版 `collection.anki2` / `collection.anki21` 和 JSON `media` 映射。压缩数据按与旧版相同的大小上限解压，窗口不超过 32 MiB。模板支持条件段落、`type:`、`hint:`、注音与 `cloze:` 等过滤器；所有源卡组归入一个新卡组，源标识保存在 `attributes.anki`。只有一行短文字的正面全部写入标题，背面不再重复它。去掉 HTML 和音频后没有内容的卡片，以及图片遮挡卡片不导入，计入 `cards_skipped` 并给出警告；全部无法导入时返回 400。

一次最多导入 500 张卡片。更大的文件用从 0 开始的 `part` 分次导入，每部分成为一个卡组，按 `cards_total` 判断是否还有下一部分；没有 `part` 且超过 500 张时返回 400。单个文件最多 20,000 张卡片。每部分使用自己的重试身份。某一部分的卡片全部无法显示时返回“没有可以导入的卡片”，可以继续下一部分；超出范围的 `part` 返回“没有这一部分”。

文件带有学习记录、且凭据可以写反馈时，导入后按卡片恢复进度：有 FSRS 参数时直接采用，否则由间隔和难易系数换算；在 Anki 里暂停的卡片保持暂停。恢复失败不影响导入的内容，`progress_restored` 为实际恢复的张数。

以下原因用固定的英文句子返回，App 据此说明：文件超过 10 MiB、卡片太多、来自更新版本的 Anki、没有可以导入的卡片、没有这一部分。其他情况仍返回通用错误。

图片在租户前缀下保存，缺失图片显示占位和警告。

该入口的请求选项与 `ApkgReport` 定义在 `memoswish-content::apkg`，属于服务端内容 API 类型。

## 6. MCP OAuth 与应用认证边界

编译包含 `mcp-oauth` 时可通过配置启用标准 OAuth 发现、DCR、浏览器密码登录/同意、令牌兑换与撤销端点，详见 [MCP 授权接口](mcp.md)。这些标准 OAuth JSON/HTML/form 接口不属于 App 的 `memoswish-protocol` 线模型，不新增 Schema/Fixture，也不改变协议版本。

`POST /v1/auth/refresh` 现在只接受不带 scope 限制的 App JWT，或现有单用户免登主体；API Token 返回 403，MCP OAuth Token 在 App 认证边界返回 401。API Token 仍可按原有角色/scope 访问普通授权操作，但不能签发比自己更宽的子 Token。JWT 在 MCP 上保留为兼容认证；新 `lto_at_` 凭据仅接受配置的 MCP resource。

账户擦除与完整导出的范围、202 重试和成员语义见 §8。


## 7. OIDC 第三方登录（oidc）

只在 oidc 编译能力和多租户显式配置下注册，未启用时无这些路由。`ServerInfo.oidc_providers` 为默认空数组的附加能力，元素含 `id/name/native`；旧客户端可忽略，新客户端遇旧服务端缺字段时按空数组处理。所有登录结果均是原有 `AuthResponse`，提供者 Token 不用于 `/v1/*` 或 `/mcp`。

OIDC 方法与路径见 [生成端点参考](generated/http-endpoints.md)。`{provider}` 是已配置的 provider ID。start 接受 `OidcStartRequest` 并返回 `OidcStartResponse`，浏览器 launch 与 callback 使用绑定 Cookie 和固定 App 回调。complete 消费 `OidcCompleteRequest`，原生 exchange 消费 `OidcExchangeRequest`，两者返回 `AuthResponse`。link/start 要求最近交互登录。Apple events 接受签名通知 JSON。载荷校验、期限和身份规则如下。

私有 scheme 返回地址使用无 authority 的绝对路径。Memoswish App 使用 `com.memoswish.app:/auth/callback`。`oidc.return_uris` 必须包含部署所支持客户端的完整返回地址，服务端逐字匹配请求的 `return_uri`。HTTPS 返回地址仍可为独立客户端配置。

start 请求包含严格白名单 `return_uri`、客户端随机 `app_state` 和 43 字符 base64url S256 `code_challenge`；原生另传配置内的 `native_client_id`。浏览器响应含 `attempt_id/expires_in/launch_url`；原生含 `attempt_id/expires_in/nonce`，省略 launch_url。客户端自己保留 verifier/app_state，服务端不返回 verifier。

浏览器用系统认证会话打开 launch_url。回调只返回 `return_uri?code=<handoff>&state=<app_state>`。App 校验 state/服务器后，以 `code/code_verifier` 完成兑换；关联回调只保存加密待关联身份，关联的 complete 还必须带发起 link/start 的同一 App JWT（Authorization Bearer），校验目标账户与原认证世代后才提交关联，不能把回调 URL 当作登录凭据。任何事务或 handoff 重放失败；callback 网络/验证失败需从 start 重新开始。上游拒绝/取消显示本地安全错误，未实现把错误带回 App 的重定向。

原生 exchange 包含 `attempt_id/id_token/nonce/code_verifier`。SDK 必须把服务端 nonce 原样传给提供者，不自行变换它。Apple 额外要求一次性 `authorization_code` 获取撤销凭据，可选 `apple_user` 为首次姓名 JSON（与 form_post 的 user 结构相同）；这些仅在完成签名/nonce 校验后使用。Google/generic 原生模式须在提供者客户端配置中支持传递该 nonce。ID-token 验证精确 issuer、配置 audience/azp、签名/算法、exp/iat、sub 和 nonce；JWT 30 秒余量，iat 最长一天。Provider 只取管理员配置，不能接受用户给出的发行者 URL。

不按邮箱自动关联。新验证邮箱与已有账户碰撞返回 409；先用已有账户密码或原有社交登录，再调用 link/start。未验证/缺失邮箱不查找或合并账户。API Token、过期交互认证及仅 refresh 的会话不能建立关联权限。姓名不是身份证据；Apple relay 邮箱不按域名区分身份。

OIDC 响应 no-store；回调不在 URL 中返回 App JWT/上游 Token。匿名操作固定键限流，body/query 16 KiB。Google/generic 仅 code + S256，Apple client_secret 为服务器 ES256 签名，ID-token 为 RS256。Apple 事件使用单独通知验证规则，不冒充 nonce-bound ID-token；撤销会使旧 App JWT、API Token、MCP grant 及浏览器状态失效。

微信登录通过支持微信认证的可信 OIDC broker 接入。将 broker 配置为 `kind = "generic"` 的提供者，并在 broker 注册 `oidc.public_base_url` 下的 HTTPS 回调 `/v1/auth/oidc/{provider}/callback`，其中 `{provider}` 为配置的提供者 ID。服务端从配置的 discovery URL 读取元数据，按 `allowed_hosts` 校验端点，并验证身份令牌的 issuer 与签名。参见[服务端配置示例](../server/config/memoswishd.example.toml)。

移动端使用系统认证会话和应用的返回地址。系统浏览器 launch 及 App API 均绑定发起登录的服务器。App 验证 state 后兑换 handoff，并将会话凭据保存到 Keychain/Keystore。原生 SDK exchange 暂不接入移动端。

## 8. 完整账户导出与擦除

协议 2.0.0 保留现有 `/v1/*` 路径；路径不是能力协商版本。App 在连接时检查 server-info 主版本，不与 1.x 服务端建立会话。此边界提醒升级客户端重新确认永久擦除语义。

`GET /v1/account/export` 保留 tenant_id/user/stats/decks/usage/exported_at，并增加 tenant/scope/users/api_tokens/usage_counters/cards/bgm_tracks/memory_states/feedback_events/feed_sessions/federated_identities/identity_status、OIDC/最近认证/浏览器元数据及 OAuth grants/request/code/token 元数据。grants 包含 resource/scopes，code/token 元数据包含绑定与消费状态。资产包含完整 `tenants/<tid>/` 下的 key/mime/encoding=hex/data，不依赖临时 URL。用量覆盖所有历史 period，而非只有当前月。

导出采用字段白名单，排除密码/哈希、Token/client secret、上游撤销凭据/密文、PKCE、state/nonce/CSRF 和 Cookie/会话摘要。可空联系邮箱保存在身份元数据；内部无邮箱占位符输出 null。认证元数据的数值时间使用 Unix 秒，其余历史原生字段保留存储的时间表示。导出为 no-store JSON，当前完整装载到内存，不是流式归档或一致性数据库快照。

旧 export 的所有者得到整个租户；普通成员只得到本人的账户、学习和授权资料，以及可读共享材料与租户聚合用量。账户导出与擦除 新导出与命令边界见下表，legacy DELETE 不再删除其他成员的全局账户。成员退出保留租户材料、对象和聚合用量；这些表没有个人内容所有权模型。API Token 携带 `account:export` 或 `*` 可完整导出其角色允许的账户范围；只有旧 `feed:read` + `content:read` 时返回旧顶层摘要，不附身份、授权元数据或资产字节。MCP OAuth 凭据不能导出账户。删除仅接受无限制第一方 JWT/opaque 或单用户入口，API/MCP OAuth 凭据不能删除。

CloseAccount 在数据库事务中移除本人用户/密码、API Token、OAuth grants/codes/tokens、联邦身份、个人事件/记忆/会话及认证状态；DeleteWorkspace 另移除目标租户、所有内容/private BGM/历史用量，保留其他账户。对象存储与 Apple 撤销通过同一事务持久保存的操作及 background_jobs 补偿。202 表示外部责任尚未完成，此时本地登录已失效；204 只在当前 claim 核验删除屏障、全部所需对象清理回执、最终前缀清扫和逐项撤销后返回，owner 也可在这些条件满足后立即返回 204。未知 PUT/provider 结果、丢失 DELETE 回执或未决撤销均阻止完成，不能靠等待窗口或空列表推断成功。完成操作保留最小身份和 complete/succeeded 证据，释放已成功撤销的密文。

PUT 的调用方最多等待 60 秒，超时或取消不会中断后台完整写入与补偿序列；所有租户 PUT 先持久登记，写后发现墓碑按精确 key/versionId 补偿。启动及每分钟清理使用持久游标，每次最多核对 100 个永久墓碑，复用原有清理操作；已完成操作可重新核对，耗尽的 dead/blocked 操作保留原身份和累计尝试，只能通过比较 revision 的显式维护 requeue 恢复。S3 擦除包括对象版本与删除标记，需要 ListBucketVersions/DeleteObjectVersion 权限；不具备权限或对象锁阻止删除时保持待处理，不声称完成。

其他租户及 shared 资产/曲库、全局 OAuth 客户端注册保留。最小随机 ID 删除墓碑防止在途写入复活，后台持续清理晚到对象。单用户删除使免登账户失效，重启不重建/播种，建立新安装需显式选择新 data_dir。历史离线备份、客户端/CDN 缓存和外部日志需部署方按各自保留政策处理。

### 显式生命周期与导出（2.10.0）

| 方法与路径 | 请求及权限 | 结果 |
| --- | --- | --- |
| GET /v1/account/export/full | 第一方账户根或无 scope 工作区会话 | PersonalAccountExport：本人全局身份、各工作区学习历史/授权元数据及会话族安全摘要；允许零成员 |
| GET /v1/workspace/export | 当前工作区 `account:export`，拒绝 MCP OAuth | WorkspaceExport：共享 cards/decks/BGM、租户和用量及 hex 资产，不含他人个人信息 |
| POST /v1/workspace/leave | WorkspaceConfirmation，确认当前 tenant，无 scope 第一方会话 | 204；sole owner 冲突。共享材料、全局身份及其他工作区保留 |
| POST /v1/workspace/delete | WorkspaceConfirmation，当前 owner | 202/204；删除目标工作区，保留所有成员全局账户 |
| POST /v1/workspace/transfer-ownership | TransferOwnershipRequest，当前 owner，接任者为现有非 owner 成员 | 204；原 owner 变 admin，双方旧成员凭据失效，其他共同 owner 保留 |
| POST /v1/account/close | CloseAccountRequest，第一方账户权限 | 202/204；共享 sole-owner 冲突，全局本人及精确确认的独占工作区原子关闭 |
| GET /v1/account/lifecycle-policy | 无需认证，固定迁移说明 | text/plain，no-store |

请求 Schema/fixture 来自 [Rust lifecycle](../server/crates/memoswish-protocol/src/lifecycle.rs)。leave/delete 的 `confirmed_tenant_id` 和 close 的 `confirmed_user_id`、`confirmed_exclusive_workspaces` 均必填，不做默认确认。缺失/类型错误、重复/多余独占确认和目标不符返回 400 envelope，权限不足 403，过期或被撤销原凭据 401。新命令不接受 API/MCP/上游凭据。账户根与无 scope 第一方工作区凭据走同一窄策略，工作区凭据在事务内保留并复核其原始双世代及 opaque access。

个人导出包括 内容归属 删除卡片后的本人 memory/feedback，不受内容分页上限影响。`feed_deliveries` 紧凑投递证据按 tenant/user 纳入个人学习导出，包含 session/slot/delivery_id 和原投递事实，保留删除卡片后的归因；不导出整页快照。工作区导出增加 `tts_submission_items` 的 item_id 及已提交最小 receipt，省略提交者身份、原始命令和凭据证据。信息流分页 页回执不导出，会话密钥 不读取 access/refresh/assurance 摘要。身份按全局 user_id 查询，历史 tenant hint 不过滤。`workspaces[].exclusive` 供用户在确认对话框逐个看到将随账户关闭的独占工作区；确认只是预览，提交仍重新检查完整集合。工作区 JSON 投影和个人投影使用短事务，工作区对象读取位于事务外；所有导出在最终披露前再次复核权限，API Token 的原哈希及撤销在事务内核验。通过最终检查的在途响应可以发送，后续撤销作用于之后的请求；SQL 与外部对象不构成跨系统快照。导出仍在内存组装，`Cache-Control: no-store`。

legacy `DELETE /v1/account` 保留整个 2.x：恰有一个非 owner membership 时关闭本人账户；恰有一个 owner membership 时在同一事务删除该工作区并仅关闭本人；多 membership 返回精确 409：`{"code":"use_explicit_command","message":"Use LeaveWorkspace, DeleteWorkspace or CloseAccount explicitly."}`，无数据或清理任务变化。零成员使用显式 close。别名成功与错误均带 `Deprecation: @1794009600`（2026-11-07 UTC）及 `Link: <account/lifecycle-policy>; rel="deprecation"; type="text/plain"`。该相对链接以 DELETE 请求 URL 为基准解析，保留部署路径前缀。

请求不提供成功响应重放。丢响应后检查状态，最多一次人工触发、保留原凭据和原确认的重试，401/403/409 停止；不能自动采用重加入后的成员、新凭据或新确认重试。SQL 提交前失败/取消回滚；提交后的 cleanup job 与墓碑支持重启恢复。202 表示已提交且外部清理待完成，不能显示为外部完成。单用户显式 close 须确认 `usr_local` 与独占 `local`；单独离开或删除 local 被拒绝，关闭后不重建。leave/close 删除本人 合成提交 提交项及提交头，delete 删除目标工作区全部提交项及提交头；转让只撤销原 requester，保留不可变回执。provider、上传、账本及撤销 requester 的持久责任不删除，擦除清理 继续负责清理完成状态模型。

App 2.10 能力路径显示独立操作，旧服务器保留带警示的旧入口，新端点失败不会降级到旧删除。CloseAccount 清理同服务器/账户所有可验证本机范围，leave/delete 仅清理捕获工作区。旧无归属散列目录/未归属导出保留并隔离，用户可在系统设置清除应用数据。

## 9. 已关联身份与解绑（2.1）

OIDC 启用时注册 `GET /v1/account/identities` 和 `DELETE /v1/account/identities/{provider}`。两者只接受无限制 App JWT，不接受 API/MCP OAuth Token 或单用户免登。列表仅返回当前租户/用户的 `LinkedIdentity[]`，元素含 `provider/issuer/subject/email`；email 可为 null，不含密码、上游撤销凭据或内部认证状态。摘要由 Rust 协议 crate 生成 Schema/fixture。

解绑按 provider 删除当前账户的全部匹配身份。数据库事务内检查原 JWT 的最近五分钟交互登录记录，refresh 不会延长该权限。没有密码的账户必须保留至少一种其他可用登录方式，否则返回 409；无匹配 provider 返回 404，缺少最近认证返回 403。并发解绑复用身份创建的注册锁，不能同时移除最后两种方式。允许移除已不再配置的 provider 身份，以免配置变动使旧关联永久残留。

解绑在同一事务内按被删除身份的 issuer/subject 使全部 provider 别名的已解析登录事务与 handoff 失效，旧回调和延迟关联按身份序列屏障拒绝。complete 与 native exchange 在完成事务内核验规范身份仍属于同一租户/用户、解绑序列和认证世代，并原子消费事务及登记最近认证。升级前缺少规范身份绑定的普通登录 handoff 须重新发起。最后登录方式只计入当前 provider/issuer/client 映射可用且未撤销的身份。历史身份缺少 client_id 时须先交互登录补齐映射。

本地解绑与外部撤销任务原子提交：没有待撤销凭据时 204；含 Apple 撤销凭据时 202，后台启动/每分钟尝试领取未耗尽任务，完成后保留最小操作及完成证据并释放已撤销密文。未决或耗尽的责任仍保留，恢复规则同上。现有 App 会话和账户保留，不清除租户资产。所有身份响应 `Cache-Control: no-store`。App 在 202/204 后重新拉取身份列表；这不代表现有已签发 App JWT 被注销。

## 账户会话与零成员账户

协议 2.2.0 增加以下端点，原 workspace AuthResponse/UserProfile 的必填字段保持原形状。账户凭据使用独立 profile，不携带 tenant_id/role。账户路由返回 Cache-Control no-store，错误沿用 ApiError 与 Bearer challenge。

| 方法 | 路径 | 请求及响应 |
| --- | --- | --- |
| POST | /v1/auth/account-sessions | LoginRequest → AccountSessionResponse，全局邮箱/密码认证，允许零成员 |
| POST | /v1/auth/account-sessions/refresh | 账户 JWT → AccountSessionResponse，保留原账户世代 |
| POST | /v1/auth/account-sessions/workspace | 账户 JWT + WorkspaceSessionRequest → AuthResponse，显式授权指定现存成员关系 |
| GET | /v1/account/profile | 账户 JWT → AccountProfile |
| GET | /v1/account/empty/export | 账户 JWT → AccountExport，重新检查零成员，否则 409 |
| DELETE | /v1/account/empty | 账户 JWT → 204，外部撤销持久待重试时 202，有成员时 409 |
| POST | /v1/auth/account-sessions/oidc/{provider}/complete | OidcCompleteRequest → AccountSessionResponse，共用既有浏览器 start/callback/PKCE handoff |
| POST | /v1/auth/account-sessions/oidc/{provider}/exchange | OidcExchangeRequest → AccountSessionResponse，共用既有 native start |

OIDC 端点要求 oidc 编译与 multi_tenant/oidc.enabled 运行条件。账户 JWT 不能调用工作区 API、配额、资产或 /mcp。API Token、MCP access/refresh、上游凭据、工作区 JWT 不能调用账户 renewal/closure。refresh 不隐式选择工作区，显式选择才捕获新成员世代。账户导出只含本人资料和公开身份摘要，不包含密码、Token 摘要或上游密文。

本次升级是会话失效事件。单一版本停启部署后，缺少新 profile/membership_generation 的旧 JWT 返回 401，使用现有重新登录流程。0012 回填持久 API Token/OAuth 凭据的 account/membership 世代，保留 scope、有效期、消费和撤销状态，无法匹配权威行的 OAuth 快照撤销。旧 OIDC 未完成流程及 recent-auth 重新开始。新旧二进制混跑不受支持。

## 第一方 opaque 会话

此加法接口供 移动会话 迁移。现有 login/register/refresh 与 account-sessions 继续 JWT 兼容，不自动切换。新返回体为 SessionResponse：access_token、refresh_token、token_type、expires_in（秒）、session_id、account，workspace 可选。请求和响应 DTO 均有生成 Schema/fixture 与 Dart codec。

| 端点 | 请求/认证 | 响应 |
| --- | --- | --- |
| POST /v1/auth/sessions | LoginRequest 密码交互认证 | 账户根 SessionResponse |
| POST /v1/auth/sessions/refresh | SessionRefreshRequest，body 中 refresh_token；不依赖尚未过期的 access | 原 profile 的后继 SessionResponse |
| POST /v1/auth/sessions/workspace | 账户 opaque access + WorkspaceSessionRequest | 同族、捕获当前成员世代的 workspace SessionResponse |
| GET /v1/auth/sessions | 有效账户或工作区 opaque access | SessionInfo[]，同账户安全摘要 |
| DELETE /v1/auth/sessions/current | 有效 opaque access | 204，撤销当前整个族 |
| DELETE /v1/auth/sessions/{session_id} | 有效 opaque access、同账户所有权 | 204；未知/他人 session 均 404 |
| POST /v1/auth/sessions/oidc/{provider}/complete | 原有 OidcCompleteRequest；关联仍须原 access Bearer | 账户根 SessionResponse；仅启用 OIDC 时注册 |
| POST /v1/auth/sessions/oidc/{provider}/exchange | 原有 OidcExchangeRequest | 账户根 SessionResponse；仅启用 OIDC 时注册 |

lts_at_ 与 lts_rt_ 各含 256-bit 随机熵，摘要域与 API Token/MCP OAuth 不同。账户 access 不能进入 workspace/assets/quota/MCP。workspace access 使用捕获的成员世代，移除/重加入后旧 refresh 也不能恢复权限。opaque access 不能调用旧 access-based refresh 或旧 workspace 选择以换取 JWT。

刷新严格单次：父消费后旧 access 失效；重复父 refresh 会撤销同族所有后继，返回 401；未知凭据不撤销其他族。客户端必须 single-flight 刷新并原子保存新对。响应丢失后重试父凭据应重登，没有恢复回执。refresh 不延长原 auth_time 或绝对族期限，选工作区也不延长；其他族、API Token、MCP grant 保留独立撤销域。JSON 错误沿用 ApiError，401 带 Bearer challenge；成功凭据响应与列表 no-store。

关联 deadline 为 min(start+300, 原交互认证时刻+300)，持锁后用数据库时间核验；等于 deadline 拒绝。pending 身份、消费、assurance 和 opaque 签发同事务。部署时通过 `sessions.legacy_verify_until` 设置旧 JWT 的固定截止时间，单位为 UTC Unix 秒。未配置时不启用这项截止检查。重启不会重新计时，达到配置的截止时间即返回 401，客户端需重新登录。[密钥与恢复](operations/session-keys.md)。

## 托管注册（2.35.0）

`POST /v1/auth/register` 和 `POST /v1/auth/sessions/register` 接受同一个 [RegisterRequest](../protocol/fixtures/register-request.json)。多租户部署开放注册时，浏览器也可通过安装前缀下的 `GET/POST /signup` 使用相同的开户服务。网页成功返回 201 HTML，继续通过独立登录取得凭据。关闭时 HTML 返回 403。

托管实例的客户端先读取公开 `GET /v1/privacy/policy`，向本人展示当前告知、条款与允许的地区。本人分别确认告知和条款、选定地区并主动声明成年后，在 `consent` 对象中发送 `notice_version`、`terms_version` 与 `adult_region`。版本缺失或过期时返回 409 `registration_policy_required`。客户端应重新获取政策、清空旧确认，等本人确认后再提交。已知版本下缺少或不支持的资格返回 400 `bad_request`。非托管实例忽略 `consent`，保留原请求及响应。

账户记录分别为 `notice`、`terms`、`age`。`age` 使用告知版本，value 为所声明地区。数据库写当前时间和 `self_assertion`，修订按三项决定递增；不产生可选处理授权。存储同时提交新用户、所有者成员、工作区及 opaque 注册的账户根会话。OIDC 在托管模式不自动开户，MCP OAuth 动态注册仅创建客户端。[ADR 0094](adr/0094-hosted-consent-and-web-signup.md)

## 用量快照

`GET /v1/usage` 的 metrics 项新增可选 `held`、`uncertain`，缺省为 0。`used` 保留已提交用量；held 是当前自然月未结算预留，uncertain 是 held 中存在未知 provider 调用证据的部分。准入同时比较 used + held，最终结算仍使用首次预留月份。Dart 入口保留开放 Map，历史客户端可忽略新字段。

## 投递归因与预览

普通 FeedPage 明确 mode=learning，含可选 policy_version；每个 FeedItem 带 delivery_id。新 App 在 ImplicitFeedback 中原样回传 delivery_id；它不授予权限。服务端按原 tenant/user/session/slot/card 验证；旧客户端可省略 ID 并由服务端恢复已发绑定；历史未知仅限持久旧会话已发出的 slot 前缀，未知会话或越界 slot 拒绝。改变同一事件的 delivery_id 属于 payload conflict。发放只证明交付，不证明视口曝光。

GET /v1/feed?mode=preview 与 MCP feed_preview 返回 mode=preview、保留句柄 preview:non-learning、空 next_cursor，无 delivery_id/policy_version，不创建学习状态。该句柄不能续页或接受新反馈。未知查询 mode 返回 bad_request；缺省及 learning 均为学习页。页 mode 是开放字符串，旧 JSON 缺省仍无该字段，Dart 保留未知值。

新增字段使用 Serde default 并在空值时省略；历史 receipt 不回填身份或策略。新事件采用原投递配置与 反馈调度 接受顺序，分别保存发放和接受修订；新缺卡事件仍拒绝，已提交 duplicate/conflict 仍恢复。紧凑证据不随页过期删除，随学习者作用域擦除。投递归因 使用 2.8.0，接续 2.7.0。预览、发页、回执重放和归因反馈在注册锁内复核原始 opaque 凭据或 legacy JWT 屏障。
## 服务端会话前置接口

协议 2.7.0 新增 `ServerInfo.opaque_sessions`，缺省 false，true 表示支持本节的完整会话表面。`registration_open` 和 `oidc_providers` 仍独立决定注册与第三方登录能力。旧响应没有此字段时 Dart 使用 false，未知字段忽略。

| 方法与路径 | 授权 / 请求 | 结果 |
| --- | --- | --- |
| DELETE /v1/auth/sessions | 有效 opaque 账户根 access | 204，同事务注销该账户全部 App 族并推进旧 JWT 屏障 |
| GET /v1/account/memberships | 有效 opaque 账户根 access | MembershipSummary[]，仅含本人现存工作区 tenant_id/name/role，按 tenant_id 排序，零成员返回 [] |
| POST /v1/auth/sessions/register | RegisterRequest，注册开放策略及 registration 准入 | 账户根 SessionResponse，全部注册记录原子提交，支持 legacy cutoff 后注册 |
| POST /v1/auth/sessions/oidc/{provider}/link/complete | 原 opaque 工作区 access + OidcCompleteRequest | 204，无新族或新凭据；仅启用 OIDC 时注册 |

注销与成员发现拒绝 workspace access、refresh、legacy JWT、API Token 和 MCP 凭据。注销只影响本服务器该账户的第一方 App 会话，API/MCP/provider 为独立域。注销不需要请求体或目标账户 ID。所有新会话响应（含失败）禁止缓存，错误沿用 REST envelope，401 带 Bearer challenge。注册和关联完成复用各自准入策略。

旧账户及工作区 JWT 在 `iat <= T` 时拒绝，T 为持锁后数据库整秒时间，屏障单调推进。同秒新 JWT 也会被拒绝。续签和工作区选择携带已验证的原始 iat，在注册锁内重查屏障与世代，无法将旧凭据升级为新的签发时间。opaque 交互签发/旋转与全局注销使用同一锁，先提交的新族会被注销，注销后交互创建的新族可以有效。

成员摘要只用于发现，工作区选择仍独立核验现存成员和捕获世代。ACK 要求与 start 相同的原始 opaque access，轮换、注销、成员移除、解绑和 deadline 相等均拒绝，成功保留原 auth_time、凭据期限及近期认证证据。匿名登录 handoff 不能交给 ACK。既有 OIDC completion 的返回形状保留。

App 使用 opaque 会话端点刷新和撤销会话。迁移旧 JWT 时，运营方在所有服务副本设置同一截止时间，并验证到期后拒绝旧凭据。参见[会话迁移与密钥操作](operations/session-keys.md)。

## 提交回执（2.9.0）

MCP `tts_submit` / `tts_submission_status` 使用 Rust `TtsSubmission`。items 保留首次接受顺序；缺省 receipt 表示 pending。receipt 保存原始 item/card、expected_revision、disposition，成功时记录 resulting_revision；已发布时可包含逻辑 asset_id。未知 disposition 解码为 unknown，未知字段忽略，可选事实缺省省略。complete 表示每项都有终态回执，不能当作所有项成功。没有新 REST 端点；旧同步工具与 Card 响应形状保留。合成提交 使用 2.9.0，接续 2.8.0，契约由 Rust 源再生。

从 2.23.0 起，工作区媒体额度拒绝产生 `disposition: "failed"` 和可选字段 `error_code: "storage_quota_exceeded"`。该回执持久保存并用于轮询和同请求 ID 重放。解码未知错误码时回退到 `unknown`。重试规则见 [MCP 持久 TTS 提交](mcp.md#持久-tts-提交)。

## 导入重试身份

REST 的两种导入端点接受可选单个 `Idempotency-Key`，MCP `deck_import` / `deck_import_apkg` 接受可选 `request_id`。身份为 1–128 个可打印非空格 ASCII 字节。同租户同 key 绑定原格式、全部输入、选项、auto_tts 与原始请求者能力；更换输入或请求者返回 conflict。相同重试返回原始 deck/APKG report，pending 使用现有 unavailable 错误，未新增轮询 API。不提供 key 时每次独立导入。REST 默认不合成 TTS，MCP DeckPack 默认合成；内容回执先提交，语音失败独立记录且不重新导入。两入口均按实际卡数结算 CardWrites。

DeckPack 仅支持格式 1.0，完整校验先于入库；导入的 TTS/BGM 继续忽略，嵌入媒体需使用下列独立便携入口。内容资产引用必须有同租户已发布证据，不下载任意外部 URL。

同一导入身份已证明终态不提交内容（包括重试耗尽）时，保留原始身份并返回 conflict，避免把终态伪装成可恢复的 pending。预留和 staging 在该终态释放；未知对象责任独立保留。对应应用回归为 `exhausted_import_releases_staging_and_replay_is_terminal_without_effects`。REST 的配置化 CORS 预检允许 Idempotency-Key，仍拒绝未信任 Origin。

### 便携 DeckPack 2.0

- GET `/v1/decks/{deck_id}/export/portable`：content:read，返回 PortableDeckPack，包含私有图片、视觉图片、发音录音、TTS 和 BGM 字节；内置 BGM 同样嵌入。读取后复核原凭据，损坏或缺失对象导致整个导出失败。默认包含有权读取的归档卡。2.26 起可传 `?exclude_archived=true`，将归档卡排除在 500 张及字节预算之外。保留导出卡的来源署名，服务端归档卡与学习历史继续保留。
- POST `/v1/decks/import/portable`：body 为完整 PortableDeckPack；Idempotency-Key 语义同 S18。content:write，有媒体另需 media:write。返回 201 Deck；不合成 TTS、不插入曲库。
- DeckPack（含便携包的 `content`）以可选 `community_notices` 对象保存 `community_notice` 未覆盖的卡片署名。键为署名正文序列化所得的小写 SHA-256，各值包含 `attribution` 和对应的 `origins`（公开作品 ID 与版本）。相同正文只在索引中出现一次。导入按卡组保存通过校验的通知，保留随卡正文及摘要。旧包中随卡携带且与摘要及来源匹配的正文可用于恢复通知。导入与导出保留无法解析的摘要，能解析时导出继续提供旧读取器需要的随卡正文。跨卡组移动卡片时，服务端随同卡片保存目标卡组可验证的署名通知。
- 封套 `{version:"2.0", content:{version:"1.0",deck,cards,exported_at}, media:[{id,mime,bytes,sha256,data_base64}]}`。每个类型化附件 key 为媒体 id，url 必须为空；其他附件元数据须与媒体条目一致。
- 同时限制 500 卡、4096 blob、8 MiB content JSON、8 MiB 解码媒体、12 MiB 紧凑完整包 JSON。精确上限允许，超限拒绝；导出不截断。规范标准填充 base64，摘要/长度/闭包失败先于任何导入预留或 PUT。
- content 预算在解码前按原始 JSON 值的紧凑 UTF-8 表示计算，不计补出的 revision 等默认字段；包含调用方自带的来源元数据，原始包先验证原有 8 MiB 上限。目标租户键、新身份和时间戳的实际规范化增长另计有界内部额度；服务端追加的导入来源独立计量实际正增长，并受每卡 16 KiB 来源与固定元数据封套约束。导出先恢复包内媒体 id，再检查公开预算；旧 DeckPack/APKG 的输入上限保持不变。
- 新身份与目标租户私有发布替换源身份；TTS 字词时间、音色/引擎、BGM 授权署名及绑定、视觉设置和图片 alt 保留。文本/Link 不下载。旧 DeckPack 1.0 不支持媒体便携，TTS/BGM 仍忽略；不能把源 URL 当备份。
- 便携导出使用紧凑包内 deck/card/BGM 身份及媒体 id；card revision 为 1，deck/card 系统时间及 exported_at 为 Unix epoch 占位，不表示源实例历史。目标仍生成新身份和实际系统时间。短身份与时间占位防止精确 8 MiB 包在导入后因 UUID/时间戳增长而无法再次导出；BGM 身份关系及媒体表映射保持一致。

## 解释操作（2.14）

`POST /v1/cards/{card_id}/explain` 接受可选 `request_id`、`question`、`locale`。身份为 1–128 个安全 ASCII 字节，作用域是 tenant/user。相同身份与原始命令重放；改变 card/question/locale 返回 conflict。缺省身份只执行本地启发式，不替调用方生成外部 AI 调用的计费请求 ID。返回的 CardExplanation 保持原字段，新增可选 `operation: {request_id, disposition}`。

`GET /v1/explanations/{request_id}` 只查询当前主体的最小回执；缺失返回 not_found。处置为 local、pending、unresolved、settled、suppressed、expired 或 cancelled；正文过期和后台任务 dead 不证明费用已释放。未知客户端枚举按 unresolved 保守处理。

`POST /v1/explanations/{request_id}/reconcile` 要求当前 billing:manage 与 content:read，只处理调用者的原请求。body 为 input_tokens/output_tokens 非负整数，或 not_charged_reference_sha256，二者互斥。管理员应先取得提供者的肯定证据，再提交数字或证明摘要；没有证据不能以零代替。重复相同证据幂等，冲突证据返回 conflict。不把任意证明原文传入服务。内容或主体删除后的最小财务责任由内部显式 tenant/id 结算端口承担，不伪造已删除主体。

核账按当前有效账务凭据处理同租户同主体的 request_id，账户或成员世代变化不阻断核账。返回只有 operation 财务回执，不恢复原请求的执行或正文权限；普通查询、重放和发布仍受捕获世代约束。

默认解释可按租户、用户、卡片修订、有效语言、配置摘要、提示和策略版本复用；任意追问只可在原身份的有界临时回执中读取。显式请求调用外部 AI 生成解释时，预留提供方费用前须有 `external_ai` 隐私授权证据，缺失或撤回返回 forbidden 且无预算/attempt 写入。无持久身份或无预算的请求继续提供本地解析。撤回使旧正文和发布资格失效，晚到可信 usage 仍结算。详细规则见 [解释设计](design/ai-explanations.md)。
## 密码生命周期（2.15.0）

账户证明独立于 OIDC。所有端点返回 REST ApiError，成功/失败均 no-store；匿名申请不披露账户资格或投递结果。请求体中的密码/验证码不进入 URL 或响应。

| 方法 / 路径 | 请求 / 响应 | 权限与效果 |
| --- | --- | --- |
| POST /v1/auth/password/verification | PasswordVerificationRequest / PasswordRequestAccepted | 登录邮箱 + 当前密码证明后发送验证；通用 accepted=true |
| POST /v1/auth/password/verification/resend | 同上 | 替换同用途旧证明；不延长旧码 |
| POST /v1/auth/password/verification/confirm | PasswordChallengeRequest / 204 | 绑定账户/邮箱/版本/世代的单用验证证明 |
| POST /v1/auth/password/reset | PasswordEmailRequest / PasswordRequestAccepted | 仅本地已验证密码账户投递；所有资格均通用确认 |
| POST /v1/auth/password/reset/confirm | PasswordResetRequest / 204 | 单用恢复证明 + 新密码；撤销全部既有 App/API/OAuth 访问，需正常登录 |
| GET /v1/account/password | 无 / PasswordStatus | 当前第一方账户根；不接受工作区、API 或 OAuth 凭据 |
| POST /v1/account/password | PasswordChangeRequest / 204 | opaque 账户根 + 当前密码；同一事务改密及全访问撤销 |

[模型与字段](../server/crates/memoswish-protocol/src/password_lifecycle.rs)、[配置/恢复](operations/password-lifecycle.md)。验证码为邮件中的高熵一次性码，30 分钟到期、重发替换；不在 API 返回。错误用途/过期/重放均 401，密码不满足约束为 400，准入拒绝 429 携带 Retry-After，基础设施不可用 503。投递失败仍返回通用确认，不返回原始 SMTP 诊断。App 不自动重放重置或改密请求。

## 私有作者命令（2.17）

`server-info.content_lifecycle=true` 表示支持以下增量命令；旧服务器缺失该字段时不启用能力。Deck.revision 和 ServerInfo.content_lifecycle 使用可选字段并省略 None，显式 1/false 保留；Card.content 缺省为空并省略。历史契约和导入请求的反序列化再序列化保留基线规范字节、预算及幂等指纹，显式版本和生命周期元数据仍编码。发布只在当前租户启用学习。旧 create/import/MCP 保持创建即发布，新严格命令默认草稿；旧写入不会改变已有草稿状态。

| 方法与路径 | 请求/响应 | 权限 |
| --- | --- | --- |
| POST `/v1/content/decks` | 既有 NewDeck → Deck（revision 缺省 1） | content:write |
| POST `/v1/content/decks/{id}` | DeckEdit（expected_revision、title、description、language）→ Deck | content:write |
| POST `/v1/content/decks/{id}/cards`（2.44） | DeckCardsAdd（cards 1–200、publish=false）→ DeckCardsAdded（added、skipped、deck） | content:write |
| POST `/v1/content/cards` | CardSave（card、publish=false、可选 provenance/report_id）→ Card | content:write |
| POST `/v1/content/cards/{id}/publication` | PublicationCommand（expected_revision、publish）→ Card | content:write |
| GET `/v1/content/cards/{id}/revisions` | before（默认 4294967296）、limit → CardRevision[] | content:read + content:write |
| POST `/v1/content/cards/{id}/reports` | ReportCreate（observed_revision、text、sources）→ ContentReport | content:read + feedback:write |
| GET `/v1/content/cards/{id}/reports` | offset、limit → ContentReport[]；learner 仅自身，editor 全租户 | content:read |
| GET `/v1/content/starters` | StarterDeck[]，不安装 | content:read |
| POST `/v1/content/starters/{id}/install` | StarterInstall（idempotency_key）→ Deck；明确加入并学习 | content:write |
| POST `/v1/content/import` | ContentImport（pack、idempotency_key、publish=false）→ Deck | content:write；媒体另需 media:write |
| POST `/v1/content/import/apkg` | ContentApkgImport（apkg 请求内必传 request_id、publish=false）→ 既有 ApkgReport | content:write；媒体另需 media:write |

`POST /v1/content/decks/{id}/cards` 在一个事务里写入整批卡片，卡片语言跟随卡组。正反面都与组内已有卡片相同的跳过，只比较文字，不比较语言标签和录音；同一批里重复的也只写一张。因此响应丢失后可以原样重试。任何一张不合规时整批都不写入。每次请求按提交的张数计入 `card_writes`。

严格更新必须提供 card.id 与 card.expected_revision；新建两者都省略。保存草稿/保存并发布各自只有一个 CAS 提交，冲突为 409，不能盲重试新 revision。report_id 只在同卡打开报告上原子纠正；历史仍绑定 observed_revision。报告缺失旧证据时 evidence_available=false，未来修订拒绝。所有新命令及查询使用 no-store，分页上限 100，作者普通列表仍使用既有有界分页。

既有模型新增的 Deck.revision 与 ServerInfo.content_lifecycle 均为可选字段：缺失及 null 解析为 None，序列化省略；显式 0/1 或 false 保留，与缺失可区分。当前服务端返回实际牌组版本和 true 能力，客户端仅在能力为 true 时开放编辑；缺失牌组版本不能推测为有效 CAS 前置条件。旧包缺失/null 版本不补入指纹，原幂等键可恢复受理结果。

Card.content 缺省表示旧发布内容，只有 publication 精确为 published 可学习；未知状态关闭学习资格。provenance 为声明，observed_generation 仅由服务端切片路径填入；导入后变为 source_generation_claim。来源 HTTPS 只接受无凭据、无控制字符的 DNS/IPv4 URL。修订历史不赋予旧资产访问权。草稿在 learner 的内容、学习、资产和工作区导出投影中不可见；历史发页回执仍按原样重放，首见未发布反馈拒绝、已提交重复恢复原结果。

带生命周期元数据的交换包为 DeckPack 1.1 / PortableDeckPack 2.1；旧包 1.0/2.0 仍可导入。旧导入命令明确授权目的地发布；严格导入由 publish 指定目的地状态，不信任源发布/核实声明。内容导入 持久身份在丢响应或重启后继续使用，改变输入/发布选择必须使用新身份。没有新增 provider、编辑器框架或原生 picker 依赖；App 提供有界 JSON 输入（APKG 使用既有 apkg_base64 请求形式）。

便携导出首次就记录有界的来源元数据并计入原正文预算。新封套保留源卡 revision，包内卡片/媒体身份仍可压缩；导入目标本地 revision 从一开始，观察到的源 revision 单独留存。旧 1.0 封套沿用原压缩规则，不重写已持久受理的导入工作。

来源身份规则：服务端将不超过 1024 UTF-8 bytes 的源 ID 原样写入 provenance.source_id；更长的身份写为 `sha256:<64 lowercase hex>` 并设置 source_id_is_digest=true。缺省 false 表示原文（即使原文以 sha256: 开头），不静默截断或因源 ID 长度拒绝旧包。摘要覆盖完整源 UTF-8 字节，来源总量仍限制为 16,384 bytes；source_revision 与目标 ID/revision 分离。
## 账户访问清单（2.19）

`GET /v1/account/access/{kind}?limit=50&after=<id>` 返回 `AccessPage`，`kind` 为 `sessions`、`api-tokens` 或 `grants`。仅有效第一方账户根会话可调用；工作区会话、旧 JWT、API Token、OAuth 凭据及租户管理员角色不能替代账户所有权。清单跨本人工作区，但不包含其他用户记录。单用户无认证模式不隐式授予账户清单权限。

按 ID 升序 keyset 分页，limit 为 1–100，默认 50；`next_cursor` 缺省表示本次末页。游标是该类别最后一个 ID，仅作为排序边界，不是授权凭据。并发新增记录可在刷新首屏后发现；撤销不删除行，分页不会因撤销造成偏移。历史过期 OAuth 家族可能被既有维护删除，此清单不是永久审计日志。

`AccessSummary` 仅含 ID、类别、有效状态及可选 tenant_id、显示标签、scope 及权限受限标记、Unix 秒时间和 current 标记，不含 bearer、密码、摘要、授权码、客户端密钥或原始存储记录。`active` 表示家族/凭据未过期且捕获世代仍匹配；`inactive` 表示世代/成员关系失效；`expired` 和 `revoked` 优先显示。`api-tokens` 的 `scopes` 为存储 scope 与当前角色的权限交集，复用每项操作的授权矩阵；`*` 展开为当前角色允许的具体 scope。`scopes_limited` 表示显式申请的 scope 中有当前角色不再授予的权限；成员关系有效且只有 `*` 时表示继承角色，标记为 false。该标记与令牌是否可认证独立：例如 Admin 的 `content:read` + `billing:manage` 令牌为 `active`，展示 `content:read` 和 `scopes_limited: true`，读取成功且计费权限仍为 403；即使权限交集为空也不虚报凭据失效。API Token 的状态准入与认证一致，只核验撤销、过期、成员存在及捕获的账户/成员世代；过期比较使用既有数据库毫秒时钟。会话标签表示认证来源；Agent 标签为客户端 ID，不能被视作经过验证的应用名称。所有新增可选字段缺省时在往返中保持省略，未知字段/状态由客户端安全容忍。

`DELETE /v1/account/access/sessions/{id}` 撤销本人的一个 App 会话族，包括其工作区子凭据。`DELETE /v1/account/access/api-tokens/{id}?tenant_id=<tid>` 和 `DELETE /v1/account/access/grants/{id}?tenant_id=<tid>` 同时校验账户本人及显式租户；不改变当前工作区或自动扩展权限。不存在或不属于本人/租户返回相同 404；已撤销但仍存在的同一目标重复调用返回 204。撤销当前族后原始凭据失效，不能保证重复请求继续通过认证。

查询与撤销在 会话密钥 注册锁内重验原始根凭据、账户世代和所有权，与 App refresh、OAuth code/refresh 兑换及 密码验证 改密/重置串行。撤销提交后旧 access/refresh 及竞争兑换的后继不能继续使用；撤销不推进安全世代，也不撤销其他凭据域。密码验证 全域安全转换保持原语义。MCP 互操作 活动调用表只保存取消控制句柄，不构成授权或持久访问记录；在途工具在异步准入后和返回结果前重新核验凭据，内容创作 编辑提交仍在既有注册锁内核验。撤销不回滚先于撤销围栏已提交的业务效果，也不将取消控制权转移给其他凭据。成功和失败响应均 `Cache-Control: no-store`；沿用 REST 错误 envelope。

App 通过 移动会话 FIFO 命令读取/撤销，页面绑定打开时的会话，账户/服务器切换后清空旧摘要。每页有界且不累积全量记录。当前会话撤销复用持久待撤销与资源退役机制；响应丢失时仍退出本地，未确认撤销保留既有责任。其他目标撤销丢响应时由用户显式刷新确认，不自动重放。旧 `/v1/auth/sessions` 保留既有响应格式和授权行为。[兼容性矩阵](../compatibility/matrix.json)列出用于回归测试的冻结检查点。

## 个人资料库（2.20）

`GET /v1/server-info` 的 `features` 含 `personal-library-v1` 时开放以下端点；缺能力继续使用原 feedback，不伪造新动作成功。2.19 检查点保持冻结，资料库在 2.20 追加。

| 方法 | 路径 | 输入 / 响应 |
| --- | --- | --- |
| GET | `/v1/library` | `LibraryQuery` / `LibraryPage` |
| GET | `/v1/history` | `LibraryQuery`（仅 limit/cursor）/ `ReviewHistoryPage` |
| POST | `/v1/library/{card_id}/favorite` | `FavoriteCommand` / `FavoriteState` |

查询默认 50、最大 100，非法 limit 拒绝；query 最多 256 UTF-8 字节，大小写敏感的 literal substring，包含标题、副标题、标签、两面可见文字。`%`、`_` 不作通配符。可选 card_id 精确定位，starred 按个人投影筛选。资料库按不可变 card ID 升序；历史按服务器接受时间及 event ID 倒序。游标绑定数据库安装、用户/租户、查询和筛选。多页不提供快照隔离，已越过键之前的新插入在重新查询时出现；不会在应用层物化全库。

收藏命令携带稳定 operation_id、desired_state、expected_revision（首次显式决定为 0）。同命令重试返回原回执，不重施旧动作；同 ID 异载荷或 revision 冲突为 409。显式取消一直覆盖隐式 star，直到下一次显式设置；不制造曝光或复习。

`FeedbackAck.receipts` 是可选字段，缺省省略。存在时每个未拒绝事件有一项 outcome=delivered，并在 provenance 可知时包含 disposition。未知、legacy_unknown 或仅汇总 ACK 不能推断 applied。服务器历史只含接受的真实事件，scheduled 才是已应用复习；duplicate 不产生第二次历史，草稿及撤回发布卡片不进入资料库、搜索或历史，已删卡片标 archived，不授予旧正文/资产读取权限。本机 delivery 状态单独显示且有界。

## 学习进度的备份与恢复（2.40）

`GET /v1/server-info` 的 `features` 含 `study-progress-v1` 时开放：

| 方法 | 路径 | 输入 / 响应 |
| --- | --- | --- |
| GET | `/v1/learning/decks/{deck_id}/progress` | `DeckProgress` |
| POST | `/v1/learning/decks/{deck_id}/progress` | `DeckProgress` / `DeckProgressReceipt` |

读取只返回本人复习过、收藏或暂停的卡片，需要 feed:read。`position` 是 `GET /v1/decks/{deck_id}/export/portable?exclude_archived=true` 中的卡片序号，`card_count` 是同一内容包的卡片数；内容包的卡片少于 `card_count` 说明两次读取之间删过卡片，序号不可用。

恢复需要 feedback:write 和学习记录同意，一次最多 500 张。`card_id` 可以是目标卡片 ID，也可以是导入时内容包里的 ID（保存在卡片的 `provenance.source_id`）。目标服务端已经复习过的卡片保持不变，计入 `skipped`，所以重复提交同一份进度是安全的。只恢复排期、收藏和暂停状态，不补写复习历史，也不改变连续天数。

App 把它和可移植内容包一起存成一个文件，每行一个卡组，用于备份或搬到另一个服务端。

## 媒体增量

协议 2.21新增可省略的 `TtsTrack.alignment_quality`（native/estimated/unknown）、`audio_kind`（speech/demo/unknown）、`provenance`（内容创作 ContentProvenance），以及 `BgmTrack.provenance/pcm`。缺字段保持省略，未知枚举降级 unknown。native 只说明边界来源。PCM 包含 sample_rate/channels/bits_per_sample/frames/source_sha256/source_start_frame/source_end_frame，源范围半开，输出循环恒为 `[0,frames)`。

DeckPack 1.2 / portable 2.2 才能携带上述新媒体意义；旧格式仍可读，但夹带新字段会拒绝。资产字节可去重，逐槽位声明不合并。MCP `tts_engines` 的 diagnostics 为类型化应用查询的脱敏结果；`bgm_clip` 将一段源帧范围物化成完整循环。配置、错误和范围见[语音操作指南](operations/speech.md)。

显式语音未配置、已知本地引擎不可用、音色不可用分别返回固定 `speech_unconfigured` / `speech_engine_unavailable` / `speech_voice_unavailable`（503）；公共消息只含安装/诊断指引，不返回私有配置。

## 学习调度控制（2.22）

| 端点 | 请求 → 响应 | 权限 |
| --- | --- | --- |
| GET /v1/learning/preferences | LearnerPreferences：revision、可选 desired_retention、effective_retention；2.37 起另有可选 recommended_retention 与 new_cards_per_day，以及始终返回的 new_cards_today（当天第一次学的卡片数；2.45 之前是当天发出的新卡数） | feed:read |
| POST /v1/learning/preferences | RetentionCommand：expected_revision、desired_retention 与 new_cards_per_day（均为省略不修改，null 恢复默认或取消上限，数值设置覆盖值）、可选 utc_offset_minutes → LearnerPreferences | feedback:write |
| GET /v1/learning/cards/{id}/control | LearnerCardControl：card_id、revision、suspended、可选 buried_until | feed:read |
| POST /v1/learning/cards/{id}/control | CardControlCommand：expected_revision、action=suspend/bury/resume → LearnerCardControl | feedback:write |
| GET /v1/learning/decks（2.38） | StudyList：decks[]，含 deck_id、title、in_study_list、revision、total_cards、due_cards、new_cards | feed:read |
| POST /v1/learning/decks/{id}/control（2.38） | StudyDeckCommand：expected_revision、in_study_list → StudyDeckControl | feedback:write |
| GET /v1/learning/hidden?after={card_id}&limit=50 | HiddenCardsPage：items、可选 next_after；按 card_id 稳定游标，limit 限 1..100 | feed:read |

每日新卡上限（2.37）只约束首次投放的卡片，取值 0–1000，到期复习不受影响。一天从 `utc_offset_minutes`（-840 到 840）对应的本地凌晨 4 点算起（2.44；此前是零点），2.45 起计数的是当天第一次学过的卡片，同一次学习里已发出、还没学的先占着名额；以前发出却没学的不叠加到今天，换卡组时也不占名额。此前按投放计数，其他模式仍是这样。2.44 起，发页请求带有 `utc_offset_minutes` 时以它为准并保存下来，旅行和夏令时随之更新，达到上限后本日不再引入新卡。`recommended_retention` 只由 2.37 至 2.39 的服务端返回；2.40 起不再给出建议，因为它没有可靠的依据。

学习清单（2.38）决定不指定卡组时学什么。工作区里的卡组默认都在清单内，包括自己创建、导入和从社区加入的卡组。移出清单后，它的卡片不再进入「全部」，也不计入到期数和未来到期；记忆、复习历史、收藏和卡片总数不变，加回后按原进度继续。用 `deck_id` 指定某个卡组时，无论它是否在清单内都能学习。设置按学习者保存，同一工作区的成员互不影响。

`GET /v1/feed?mode=study`（2.38）只投放本人的卡片，可带 `deck_id`。到期的卡片全部排在前面，先出最可能忘记的，之后才是新卡和未到期的卡片。续页必须带 cursor，反馈必须带 `delivery_id`，与 `include_community=true` 同时使用返回 400。

2.39 起 `mode=study` 有终点。顺序为：满 10 分钟的失误卡、到期的卡片、当天名额内的新卡；这些都没有时，提前给出 10 分钟内的失误卡；全部学完后返回空页。最近一次评分为 Again 且在 12 小时内的卡片算失误卡，直到再次记住为止。已发出但还没有收到反馈的卡片不会重复出现。`mode=practice` 把已学过、尚未到期的卡片按最可能忘记的顺序各给一遍，照常记录复习。响应的 `progress` 含 `due`、`new`、`practice` 与可选 `next_due_at`，只统计本页之后仍可学的卡片。

2.44 起，`mode=study` 的新卡从最早的三份内容里轮流给出，不再等一个卡组学完才轮到下一个。标题只差末尾编号的卡组（例如 `Words (1/2)` 和 `Words (2/2)`）算同一份，按先后顺序学。同一卡组里正反面对调的两张卡片尽量不在同一天第一次出现；没有别的新卡时仍会给出。名额、`progress` 和到期卡片的顺序不变。

到期指到期时间已到，或当前可提取率低于学习者的目标保持率；信息流、`due_cards`、学习清单和未来到期数都按此计算。

2.40 起，`GET /v1/feed`、`GET /v1/stats`、`GET /v1/learning/decks` 和 MCP `learning_stats` 接受可选的 `utc_offset_minutes`（-840 到 840），改为按本地学习日判断到期。学习日从凌晨 4 点开始；间隔四舍五入到整天，至少一天，因此当天到期的卡片一早就全部可学，学完后当天不再冒出新的到期卡片。跨过学习日的复习按经过的学习日数计算间隔，隔天早一点复习不会算作不足一天。`progress.next_due_at` 此时是某个学习日的开始时刻。省略该参数时仍精确到时刻，旧 App 的行为不变。它只影响何时取出卡片，不改写已保存的到期时间。

2.45 起，带 `utc_offset_minutes` 时，间隔满两天的卡片按卡片和复习次数算出固定的错开天数：两天的可能推到第三天，更长的按 Anki 的范围前后移动（7 天前后最多 2 天，30 天前后最多 3 天），同一天学的一批卡片因此不会挤在同一天回来。错开天数每次计算都相同，不保存，也不改变记忆状态。

2.43 起，`mode=study` 接受可选的 `review_limit`（1 到 1000），表示当天最多复习多少张到期卡片。当天已经复习的，以及已发出、还没有收到反馈的到期卡片都占用名额；第一次学的卡片不占。到期的卡片不超过剩余名额时，顺序不变。超过时改从可提取率高的开始，并且在赶上进度之前不再投放新卡，`progress.later` 是留到以后的张数。`review_limit` 只决定当天取出哪些卡片，不改写到期时间，也不影响 `stats` 和学习清单里的到期数。`progress.last_review_at` 是所选范围内最近一次复习的时间，从没学过时省略。有留到以后的卡片时，`next_due_at` 不晚于下一个学习日的开始。

反馈批次的 `sent_at` 晚于服务器接收时间时，说明手机时间偏快，服务端把同批 `shown_at` 减去这段差值后再排期，原始事件不变。

`GET /v1/feed?include_community=true&mode=discover`（2.38）只返回社区预览，沿用混排的推荐顺序、分页和可见性规则，不读取也不投放本人的卡片，因此不会产生复习、到期或每日新卡计数。不能与 `deck_id` 同时使用，缺少 `include_community=true` 时返回 400。旧客户端的混排请求（只带 `include_community=true`）行为不变。

`GET /v1/stats/activity`（2.37，feed:read）接受可选 `days`（1–366，缺省 30）、`utc_offset_minutes` 和 `deck_id`，返回截至今天的逐日复习次数、未来 7 天逐日到期卡片数和连续学习天数。今天尚未复习时，连续天数算到昨天。

所有端点只作用于当前 tenant/user，返回 no-store。保持率必须为有限 [0.50,0.99]，省略覆盖时使用有效服务器默认值。修订冲突返回 409，未知/跨租户卡返回 404，越界或无效命令返回统一 bad_request；不提供 toggle 或自动重发。bury 由锁后数据库时钟加完整 24 小时，resume 清除暂停和临时隐藏，暂停卡 bury 冲突。清单分页是当前状态读取，动态修改时重新加载，不承诺跨页快照。

偏好只影响后续新发页，包括既有会话下一页；旧回执及投递策略不可变。个人隐藏不拒绝已发的有效离线反馈、不更改统计或记忆。每页最多 4 张新卡（缺失记忆或 reps=0），同卡最多投递一次，允许短页；2.37 起可另设每日新卡上限，缺省不限。完整有限合格集合中的最旧发卡候选保留首位，持续成功提交的固定 N 卡最多 N 个非空新页覆盖。App 仅在 minor>=22 启用新控制；离线/演示显示不可用，失败/丢响应显示未确认保存并要求显式重新加载，无第二个离线命令队列。

资料库与复习历史在 2.22 增加可省略的 `control: LearnerCardControl`，表示读取时个人暂停及 bury 截止状态。个人隐藏卡仍可查阅并保留收藏，显式取消收藏继续覆盖后续隐式 star。已删除卡片的历史保持 archived 且省略 control；草稿或撤回发布仍按 内容创作 排除。旧载荷缺少 control 时双端往返保持省略。
