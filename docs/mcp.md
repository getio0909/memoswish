# MCP 接口（memoswishd 内嵌 MCP Server）

> 实现：[`server/crates/memoswish-mcp`](../server/crates/memoswish-mcp/src)。工具参数的权威定义是 `tools.rs` 中的 Rust 结构体（`tools/list` 会返回由其生成的 JSON Schema）；本文件是人类可读版，新增 / 修改工具时同步更新。

## 1. 传输与认证

| 传输 | 启动方式 | 身份 |
| --- | --- | --- |
| Stdio | `memoswishd mcp-stdio [--token ltk_...]` | 缺省为本地所有者（仅限本机进程拉起）；带 `--token` 时为该 Token 的身份 |
| Streamable HTTP | `memoswishd serve` 后访问 `POST /mcp` | `Authorization: Bearer <MCP OAuth Token、ltk_ API Token 或 JWT>`；OAuth 需编译 mcp-oauth 并在多租户模式配置启用，单用户模式可省略 |

- 传输与生命周期复用官方 rmcp 3.16.0，业务仍经 application 门面。协议采用 JSON-RPC 2.0，支持 `initialize`、`notifications/initialized`、`ping`、`tools/list`、`tools/call`、`resources/list`、`resources/read`、`resources/templates/list`、`prompts/list`、`prompts/get`。
- 协商版本为 `2025-11-25`、`2025-06-18`，请求受支持版本时原样返回，未知或旧 initialize 版本回退至最新支持版本。要求接收 batches 的旧版已退役，数组不执行业务。HTTP 版本头只接受上述版本，initialize 的头/body 必须一致，后续无头请求兼容映射为 `2025-06-18`。MCP 日期版本独立于 [HTTP JSON 业务协议](protocol.md)。
- HTTP 使用真实无状态模式，忽略传入 `Mcp-Session-Id`，不签发会话头，不持有会话/重放存储。认证后的 GET/HEAD/DELETE 返回 405，Allow 为 POST。客户端断线后须核对业务结果，不自动重放不确定写操作。仅通知返回 202。保留 JSON-only、SSE-only、无 Accept 的旧客户端入口，含 JSON 时优先 JSON，SSE-only 使用 SDK SSE。拒绝不支持或 q=0 的媒体类型，Content-Type 须为 application/json，含 chunked 在内的请求体上限为 16 MiB。
- 安全边界拒绝错误 JSON-RPC 版本、null/对象/数组/小数 ID、混合 request/result/error、工具形状通知及非法参数 envelope，拒绝前不执行业务或扣调用额度。stdio 使用同一规则与 16 MiB 行预算，语法错误以受控 parse-error 回复。
- 默认及空 Host 配置只信任 loopback Host，公网部署将可信域名或 host:port 写入 `mcp.allowed_hosts`，不会从 Host/Forwarded 推导公共地址。Origin 须符合语法，loopback Origin 保留任意端口兼容，其他 Origin 需在 `mcp.allowed_origins` 配置。每次 HTTP 请求重新认证并读取当前授权，撤销后下一请求拒绝，已有在途请求沿用准入时主体。
- 错误处理按入口区分。未知工具 / 参数错误返回 JSON-RPC `-32602`；兼容认证及领域分发阶段的业务错误（权限、配额、不存在等）返回 `result.isError = true`，文本形如 `[forbidden] ...`。OAuth 认证失败返回 HTTP 401，OAuth 权限预检失败在分发前返回 HTTP 403，均携带 Bearer challenge。
- REST/MCP 领域失败使用 `CoreError::public_message` 的受控英文文本，SDK 拒绝也统一安全 envelope。daemon 在所有日志级别过滤 rmcp target，RUST_LOG 无法解除。嵌入库需使用 `diagnostic_target_allowed` 应用相同过滤，避免 SDK verbose 诊断泄露原始负载。未知工具与 serde/提供者/SQL 的原文不回显。
- 结果：`content[0].text` 为美化 JSON；`structuredContent` 为对象（数组结果包装为 `{"result": [...]}`）。
- 计量按已知工具判定、异步准入、调用扣额、领域参数解析的顺序执行。未知工具和非法 envelope 不计量，已知工具的领域参数错误仍消耗 1 个 `mcp_calls` 并经过每租户令牌桶限流；`resources/list` 和 `resources/read` 在确认资源 URI 形状后走同一准入，每次读取消耗 1 个 `mcp_calls`，未知 URI 不计量；TTS 另按字符消耗 `tts_chars`；写卡消耗 `card_writes`。

生成参考中的权限列描述 OAuth HTTP 预检。兼容 JWT/API Token/stdio 继续由领域服务校验权限，`tts_engines` 没有操作专属权限检查。APKG 导入基础要求 content:write，保留图片时追加 media:write。自动 TTS 涉及 content:read、content:write 和 tts:generate，挂载 BGM 涉及 content:read 与 content:write。

## 2. 客户端配置示例

### 多用户服务器上的个人连接

1. 登录 App 并进入要授权的工作区。打开「设置 → 账户管理 → AI 助手 / MCP」，复制服务地址；例如前缀为 `/study` 时，地址为 `https://example.com/study/mcp`。服务端挂载要求见第 8 节。
2. 在支持远程连接器的 Claude Desktop 中添加自定义连接器，粘贴地址。Claude Code 支持云连接器的版本也可运行下方第一条命令；服务器须可从 Claude 云端访问。Codex 使用后两条命令。其他客户端选择 Streamable HTTP 和 OAuth，客户端自动发现元数据并注册；若服务端关闭动态注册，使用管理员为该客户端预注册的 ID。
3. 浏览器中输入自己的邮箱与密码，将 App 中的工作区 ID 粘贴到登录表单。留空会使用该账户的默认工作区。授权页列出实际工作区和角色允许的请求权限，核对后允许。后续在 App 切换工作区不会改变此授权。OIDC-only 部署尚无浏览器 OAuth 登录入口。
4. 在同一帮助页打开「Agent 授权」查看和撤销个人连接。已有令牌及其刷新家族随授权一并失效。旧服务端或旧登录会话没有清单入口时，可使用支持 OAuth 撤销的客户端或联系管理员。

```sh
claude mcp add --web memoswish 'https://example.com/mcp'
codex mcp add memoswish --url 'https://example.com/mcp'
codex mcp login memoswish
```

App 读取 `/v1/server-info` 现有 features 中的 `mcp-oauth-workspace` 来确认服务器已启用支持工作区选择的密码授权。旧版仅报告编译能力，须在浏览器核对默认工作区。Claude Code 的本地 HTTP 客户端若使用 localhost 名称作 HTTP 回调，会被第 8 节的回调规则拒绝。

### 本地进程与兼容 Token

支持 stdio 的 MCP 客户端：

```json
{
  "mcpServers": {
    "memoswish": {
      "command": "/path/to/memoswishd",
      "args": ["--data-dir", "/path/to/Memoswish/server/data", "mcp-stdio"]
    }
  }
}
```

远程客户端使用 Streamable HTTP。先配置[带认证的 HTTPS 反向代理](operations/self-hosted.md#认证公网入口)。按该指南部署单实例时，以服务账户停止 daemon，再从实例目录用该实例的配置为已注册用户创建 API Token。将示例邮箱替换为该用户的邮箱，并按客户端实际用途选择权限。创建后重新启动 daemon。

```bash
(
  cd "${LT_INSTALL:?Set the instance directory}" || exit
  ./memoswishd --config memoswishd.toml token create --name my-agent \
    --email account@example.org --scopes content:read,content:write,media:read,media:write,tts:generate,feed:read
)
```

将客户端 URL 设为 `https://<deployment-domain>/mcp`，请求头设为 `Authorization: Bearer ltk_...`。在本机进行单用户调试时，可访问 `http://127.0.0.1:8787/mcp`，省略认证头。

## 3. 工具清单

`card_upsert` 和 `card_save` 可挂载当前工作区已有的发音录音。标题使用 `title_pronunciation_audio`，Text 与 Quote 使用 `pronunciation_audio`，并提供相应语言标签。省略录音沿用符合条件的旧内容，`null` 清除。上传用 [REST 媒体入口](protocol.md#录音发音231)或便携导入。若只编辑录音，可在 `card_upsert` 设置 `auto_tts: false`。

工具名称、描述、参数 Schema、注解及条件权限由实际目录和 OAuth 预检代码生成，见 [MCP 工具参考](generated/mcp-tools.md)。新增工具后运行 `scripts/gen-references --write`，普通快速层测试会拒绝漂移及目录、分发、预检之间的缺项。

## 4. 推荐的 Agent 工作流

1. `deck_list` → 没有合适卡组则 `deck_create`。
2. 自己把资料切成微卡（正面：一个词 / 一个问题；正文一句话；背面：释义、例句或代码），`card_upsert` 批量写入（默认带 TTS）。简单列表可用 `material_slice` 预览后 `commit=true`。
3. `bgm_match`（例如词汇卡 `calm`、编程卡 `focus`、成语卡 `upbeat`）→ `bgm_assign` 到整个卡组，`policy=switch_on_theme`、`theme_key=<deck_id>`。
4. `feed_preview` 检查顺序与资产，`learning_stats` 观察学习效果。

## 5. MCP Resources 与 Prompts

URI、资源模板、提示名称与参数见 [生成参考](generated/mcp-tools.md)。资源依当前租户列举，提示文本中的工具仍按各自权限执行。

## 7. Anki 包上传

`deck_import_apkg` 接收标准 base64 编码的 `.apkg`，解码前限制为 13981016 字节，解码后最多 10485760 字节。不接受服务端文件路径。HTTP 传输的 16 MiB 请求上限容纳该负载。所有入口按实际生成卡片数消耗 `card_writes`，MCP 额外保留每次工具调用的 `mcp_calls` 计量与租户限流。

支持当前 Anki 默认导出的 `.anki21b` 和旧版 `.anki2` / `.anki21`。超过 500 张卡片时从 `part=0` 起逐部分导入，直到覆盖 `cards_total`。结果包含 `deck`、`notes_read`、`cards_imported`、`cards_total`、`cards_skipped`、`progress_restored`、`media_imported`、`audio_omitted`、`warnings` 和 `warnings_truncated`。默认 `language=und`，可提供 `title` 覆盖新卡组名。音频省略、缺失图片和保真降级通过英文警告报告，不自动合成 TTS。

无效 base64 与超长编码返回 JSON-RPC `-32602`。进入领域分发后的包内容、权限和额度错误采用 `isError=true` 的工具结果。OAuth 权限预检失败按第 1 节返回 HTTP 403。

已接收 APKG 导入由应用层共享任务追踪器持有。stdio EOF 或 HTTP 服务返回后，daemon 先关闭新应用操作准入，等待已有导入完成计量、上传、发布或补偿，再关闭 PUT 准入并排空底层写入。两个阶段共用 `object_store.put_shutdown_timeout_secs` 的现有预算；SDK 的响应排空截止不代表应用导入已完成。预算耗尽会记录告警，持久任务记录、暂存输入、精确上传回执与原始结果用于恢复进程崩溃或强制退出后尚未完成的工作。stdio 的坏 JSON、非法 UTF-8 和超长行返回安全错误后继续读取，空行忽略，真实 EOF 或 I/O 失败才结束输入。


## 8. MCP OAuth 授权（mcp-oauth）

先设置 `mode="multi_tenant"`、启用 MCP HTTP，并按 `server/config/memoswishd.example.toml` 配置 `[oauth]`。issuer 与 public_base_url 填写同一 HTTPS 安装地址，resource 为该地址加 `/mcp`。使用子路径时，代理还需转发[域名根下两个精确的发现地址](operations/self-hosted.md#与已有站点共用域名)。TLS 可由反向代理终止，Cookie 始终 Secure。公共地址取配置，不使用 Host/Forwarded。

根部署升级时保留已发布 issuer 的拼写，包括原有的末尾斜杠。子路径部署发布去掉末尾斜杠的 issuer，resource 也以 `/mcp` 结尾。

OAuth 发现与授权端点、HTTP 方法和注册条件见 [生成的 HTTP 端点参考](generated/http-endpoints.md)。

注册字段：`client_name`（1–128 字节）、`redirect_uris`（1–8 个、每个 ≤2048 字节）、`token_endpoint_auth_method`（默认 none）、`grant_types`（默认 authorization_code，可再含 refresh_token）、`response_types`（仅 code）、`scope`（省略时仅注册常规工作区权限）。JSON/表单/查询上限 16 KiB。回调只接受 HTTPS 和数字 loopback HTTP；拒绝通配符、用户信息、fragment 及自定义 scheme。HTTP 回调拒绝 localhost，仅允许数字 loopback 地址；HTTPS 回调允许 localhost。授权阶段除规范 loopback HTTP 的端口例外外精确匹配；兑换时若提供回调，须与本次授权回调完整匹配。机密只返回一次并以摘要存储，客户端 90 天到期。

授权请求必须有 `response_type=code`、`client_id`、`redirect_uri`、明确 `scope`、`code_challenge_method=S256`、`code_challenge` 和唯一 `resource`；可带 ≤1024 字节的 state。兑换码时提供客户端身份、resource 和 43–128 个 RFC 7636 字符的 code_verifier；redirect_uri 可省略，包括授权请求显式指定回调的多回调客户端，传入时仍精确匹配。refresh 必须绑定同一客户端/resource，可为访问令牌请求较小 scope，替换 refresh token 保留父 refresh scope。公开客户端不传机密；机密客户端严格使用注册的 client_secret_basic（client ID/secret 按表单转义后再 base64）或 client_secret_post（表单中的 client_id/client_secret）；混用方式返回 400 invalid_request。

访问令牌 `lto_at_` 为随机不透明凭据，默认 600 秒；refresh `lto_rt_` 每次旋转，授权家族最多 30 天、不滑动续期；授权码 120 秒。数据库只保留摘要及绑定元数据。授权码重放、已消费 refresh 重用和主动撤销会使整个家族失效，包括仍未过期的访问令牌。Cookie 会话 10 分钟，登录/同意页面显示账户和租户以及实际客户端权限，每次授权都再次交互确认。

OAuth 发现元数据和省略 scope 的客户端注册均使用普通权限 `feed:read feedback:write content:read content:write media:read media:write tts:generate`。客户端可在注册及授权时显式申请额外的 `community:publish`，经本人同意后使用。`*`、Token/成员/计费管理不允许。当前用户角色与 scope 共同决定权限。缺少权限的 OAuth 请求在工具计量和内容写入前返回 HTTP 403，并在 WWW-Authenticate 中提供 `error="insufficient_scope"` 和该操作完整 scope 集合。自动 TTS 需要 content:read/content:write/tts:generate；挂载 BGM 还需读取卡片；OAuth APKG 导入保守要求 content:write + media:write；OAuth `tts_engines` 要求 media:read。原有 API/JWT 工具错误格式保留。

未认证的 MCP POST/GET/HEAD/DELETE 返回 401，包含：

```http
WWW-Authenticate: Bearer realm="learntok", resource_metadata="https://learn.example.com/.well-known/oauth-protected-resource/mcp"
```

浏览器客户端同时将自己的 Origin 加入 `mcp.allowed_origins`（MCP Origin 校验）和 `cors_origins`（CORS）；CORS 允许 MCP-Protocol-Version 与兼容会话请求头，响应暴露 WWW-Authenticate 和版本头。OAuth 端点使用 no-store 与安全页面头，错误采用标准 `error`/`error_description` JSON。授权请求在 client/redirect 校验通过后的错误以 query 回调返回 error、原 state 和 iss；client/redirect 不可信或参数解析失败时返回本地错误。只支持 query 响应，其他 response_mode 返回 invalid_request。authorize/login/consent 不启用 CORS，token/discovery 等机器端点仍按 cors_origins 配置。JWT/API Token 是保留的兼容认证入口，不具备 OAuth 受众保证；OAuth Token 不能用于 `/v1/*` 或 App refresh，stdio 与单用户免登保持原行为。

将 `dynamic_registration=false` 可关闭 DCR 并省略发现中的 registration_endpoint。通过 `[[oauth.pre_registered_clients]]` 配置公开客户端；同 ID 的元数据不可原地更改，应使用新 ID。数据库删除旧客户端会级联撤销其授权，仅从配置移除不会撤销已注册客户端。环境覆盖见 [生成的配置参考](generated/configuration.md)。客户端元数据文档（CIMD）未实现且不会宣告支持。MCP OAuth 由独立的 `mcp-oauth` 编译特性和运行开关启用。见[服务端构建说明](../server/README.md#认证与编译特性)。

匿名端点按固定分类共享进程令牌桶（各突发 60、每秒补充 1），客户端与浏览器会话分别最多 10,000 行；启动和每 60 秒清理到期状态。代理应禁用敏感 URL/表单/认证头/Cookie 的访问日志，配置 HTTPS 与共享限流；不要把 `/oauth/*` 缓存到 CDN。服务端支持账户导出与擦除。owner 删除整个租户，其他成员删除本人。204 表示清理完成，202 表示外部清理仍待重试。

## 内容版本前提

协议 2.3 引入可选的版本前提。`card_upsert.cards[].expected_revision` 和 `card_delete.expected_revision` 比较卡片版本。`bgm_generate.expected_revision` 与 `bgm_upload.expected_revision` 比较同 ID 私有曲库版本。缺省保留 LWW，显式不匹配产生工具 conflict，message 含当前 revision。曲库注册返回新的 BgmTrack.revision。

`bgm_assign.assignment.expected_revisions`、`tts_synthesize.options.expected_revisions` 是 card ID 到正整数版本的映射，未知目标键拒绝。BGM 挂载批次原子，响应保留 updated/card_ids 并新增含 revision 的 cards。整 deck 使用目标快照，超过 500 张明确失败。TTS 即使未提供映射，也必须以准备前读取的版本挂载。

`card_upsert` 的内容批次原子，自动媒体阶段继续按逐卡 TTS、BGM 批次执行，后续失败可能保留已提交内容和媒体。更新指定 ID 缺失返回 not_found，重复卡片 ID 和零版本拒绝。

## 信息流预览兼容边界

feed_preview 通过应用门面的独立预览操作生成原页封套，明确 mode=preview，使用保留句柄 preview:non-learning，next_cursor 为空，省略 delivery_id/policy_version。重复工具调用不创建学习会话、页回执、投递或曝光；该句柄不能提交新反馈。读取前和返回前核验原凭据及捕获的账户/成员世代，保留 stdio 撤销屏障与认证资产 URL 渲染。旧消费者可读取原 items，但不得把预览当学习页。

## 持久 TTS 提交

`tts_submit` 接受 `{request_id, card_ids, options?}`，目标为 1–100 个唯一现有卡片；options 沿用 `tts_synthesize`，显式版本必须匹配目标且为正数。整个批次、请求者和共享合成预留原子接受，执行和结果逐项独立。提交返回有序 `TtsSubmission`，不等待 provider 或挂载。相同 tenant/user/request_id 和原命令返回首次映射；目标顺序、选项或前提改变返回 conflict。重试先检查原身份，不重新读取当前卡片或解析默认配置。

`tts_submission_status` 接受 `{request_id}`，仅当前授权的原所有者及相同世代可读。每项无 receipt 表示 pending；终态为 attached、conflict、not_found、requester_revoked 或 failed。complete 只表示每项已有持久终态。最小回执保留原目标、前置版本、结果版本及逻辑资产身份，无历史 Card、原始错误或交付 URL。后续卡片变更不重写事实。原凭据失效后不会用后继凭据自动挂载；后继可以在当前权限下查看结果。

工作区媒体额度耗尽时，`failed` 回执带有 `error_code: "storage_quota_exceeded"`。查询及用相同 `request_id` 重放提交都会返回已保存的额度拒绝。释放存储或调高媒体额度后，用新的 `request_id` 提交。其他失败及旧版本中已写入的通用失败回执省略 `error_code`。

两个工具均要求 `tts:generate content:read content:write` 与当前角色权限。数据库恢复覆盖已发布但尚未挂载的项目；SQL 故障仍为 pending，连接断开不取消已接受责任。原 `tts_synthesize` 响应保持兼容。持久提交和状态查询通过 MCP 提供。

`deck_import` 与 `deck_import_apkg` 可提供 `request_id`。相同原始能力与输入重放原始结果，冲突不产生第二个导入，pending 返回现有可重试错误。内容提交与 CardWrites 统一计量，自动 TTS 后续失败独立记录。字段、长度和重试边界见[协议](protocol.md)。

## 便携内容包工具

`deck_export_portable({deck_id, exclude_archived?})` 返回一个完整 PortableDeckPack structuredContent 和简短文本，包含媒体字节；完整 JSON-RPC 响应受 16 MiB 上限约束。导出要求 content:read，并在释放前复核原凭据。与 HTTP 便携导出一致，默认包含有权读取的归档卡。传入 `exclude_archived: true` 会在计算 500 张卡及字节预算前排除归档卡，并保留所导出卡片的来源署名。服务端的归档卡和学习历史继续保留。

`deck_import_portable({pack,request_id?})` 使用持久幂等标识，返回新 Deck；完整媒体闭包校验先于准入，有媒体要求 content:write 与 media:write，无媒体仅需 content:write。严格拒绝 auto_tts 参数，不自动生成音频。旧 deck_import/deck_export 仍为 1.0 引用交换，不提供媒体便携。格式和组合预算见[便携协议](protocol.md)。

## 持久解释

`card_explain` 的可选 `request_id` 和响应 `operation` 与 REST 共用语义。`explanation_lookup` 接受 request_id，只读当前主体的最小处置，不执行提供者。`explanation_reconcile` 接受 request_id 与 evidence（ExplainReconcileRequest），要求 billing:manage 和 content:read，仅允许当前主体原请求的肯定证据核账。参数、状态及错误沿用 [线协议](protocol.md)；工具列表从源码生成，见 [MCP 参考](generated/mcp-tools.md)。

## 私有草稿能力

既有 `card_upsert` / `material_slice` 的新增 `content_lifecycle`、`publish` 均为可选布尔字段，缺失/null 解析为 None，显式 false 保留。执行命令时才将 None 按 false 处理；只有 content_lifecycle=true 选择严格路径，严格路径内只有 publish=true 才发布。旧路径继续创建即发布，不受 publish 的缺失/null/false 影响。

服务端能力 `content_lifecycle` 与协议 2.17 对应。新增 `card_save`（严格 CardSave，默认草稿）、`card_publish`（card_id、expected_revision、publish）及 `card_report`（card_id、observed_revision、text、sources）。旧 `card_upsert` / `material_slice` 未传 content_lifecycle 时行为不变；传 true 后生成内容默认草稿，publish=true 才发布，更新须提交读取到的 revision，媒体使用现有独立 TTS/BGM 命令。`material_slice` 的服务端启发式记录与 Agent 自报来源分开，均不表示事实已核实。先 draft → card_get 检查 → card_publish，不在 recipe 中放凭据。

## 社区发布提案

1. 实例须启用社区与 MCP OAuth。工作区 Owner 或 Admin 在 App 的社区发布页保存公开笔名。客户端在注册和授权请求的 `scope` 中显式加入 `community:publish`，本人在浏览器核对工作区及授权。同一账户的既有授权不会扩权。通配符 API Token、旧 JWT、第一方会话和单独的 `content:write` 均不能调用这两个工具。
2. 调用 `community_publish_propose`。2.27 起可用每张所选卡片的 `public_tags` 显式选入源卡标签，标签随卡背出现在本人审批预览中。参数使用 [CommunityProposalRequest](../protocol/schemas/community-proposal-request.schema.json)，含源卡组、观察到的卡组修订、有序卡片 ID 与修订、公开文案、已保存的笔名、署名、来源及权利声明。遇到工作区草稿，错误返回所选草稿 ID。先审阅，使用另行授权的 `card_publish` 在工作区发布，再用新修订重试。
3. 将返回的 `confirmation_url` 交给本人。地址位于配置的社区安装基址，省略社区基址时沿用 OAuth 安装基址。回执还含 `proposal_id`、对服务器保存的规范 JSON 计算的 SHA-256 `snapshot_digest` 和 `expires_at`。`summary` 列出暂存快照的标题、卡数、省略项数、发布目标和许可。每个账户跨客户端、授权和工作区合计每 15 分钟最多创建 10 个代理提案，批准和拒绝均不提前释放名额。
4. 本人在浏览器登录或在 App 社区发布页打开待审提案，核对客户端、受众、快照、署名和 CC BY-SA 4.0 许可后确认发布。确认链接只打开页面。批准绑定服务端原件、账户、工作区和原授权，并在事务内复查修订与目标版本。改稿后须重新提案。
5. 用创建提案时的同一授权调用 `community_publication_status({"proposal_id":"…"})`。结果为 `pending`、`approved`、`rejected` 或 `expired`。批准后 `publication` 给出公开卡组 ID 与版本。过期未批准记录清理后返回 `not_found`。

发布者可用 `community_owner_card_reports` 查询当前工作区中本人发布作品的开放逐卡报告。授权须同时含 `content:read` 和显式 `community:publish`，当前角色须为 Owner 或 Admin。参数为可选 `limit` 与 `cursor`，返回按卡聚合的分类计数与报告时的公开卡面，通过 `next_cursor` 翻页。说明和举报者身份只交给实例运营者。

## 业务取消、进度与恢复

stdio 在工具请求帧交给 SDK 前同步登记控制守卫，经请求扩展传给 handler。请求与取消即使已一起缓冲，取消也会记录到原控制句柄；不依赖 handler 已经开始执行。

HTTP 保持 sessionless；取消通过另一次认证的 `notifications/cancelled` POST 关联当前工具调用。控制命名空间包含原凭据、租户、用户、scope、角色与认证/成员世代。刷新或换发凭据不会继承旧调用控制权。stdio 每条连接独立。整数 ID `1` 与字符串 ID `"1"` 不相同，重复活动 ID 拒绝；未知、已完成或外部 ID 不影响他人。全进程最多 256 个活动调用，同一授权最多 32 个，控制 ID 编码最多 128 字节；容量不足拒绝而不逐出工作。在途取消当前限于单实例部署。

准备阶段及进入持久接收事务前观察取消时，不新增业务责任。已进入接收事务则等其解析，接受赢得竞态后继续由应用拥有者执行发布、结算与恢复。取消通知没有“已退款”确认；SQL 提交结果未知时按原业务身份查询，不能推断回滚。APKG 阻塞准备仍实际持有许可证直到结束。普通连接断开也不撤销已接收工作。

恢复使用原始 `request_id`：

| 工作 | 提交 / 查询 | 重放边界 |
| --- | --- | --- |
| TTS | `tts_submit` / `tts_submission_status` | 原调用者和原命令恢复原映射，修改命令冲突 |
| 导入 | 带 request_id 的 `deck_import`、`deck_import_apkg`、`deck_import_portable` / `deck_import_status({request_id})` | 原凭据及主体查询 `pending`、`committed`、`failed` 处置；无泛化任务列表 |
| 解释 | 带 request_id 的 `card_explain` / `explanation_lookup` | 只自动尝试一次，保留预算及未确认的费用责任；查询不调用提供者 |

旧无键写入、`card_upsert`、提交型 `material_slice`、`tts_synthesize` 等复合操作保留兼容，丢响应或取消后禁止自动重放；无法保证重新执行不会重复业务花费。每次准入仍照常消耗 `mcp_calls`，包括安全业务重放；它与 CardWrites/TTS/解释结算分别计算。

需要进度时在请求 `params._meta.progressToken` 传整数或不超过 128 字节的字符串，`0` 和空字符串均有效。服务端仅向原请求发送阶段更新，progress 是已发出阶段更新次数，严格递增，未知 total 省略，不是百分比。有界 watch 合并中间阶段，不保存历史；取消/完成后停止。HTTP 发生通知时可切换为 SSE，即使 Accept 偏好 JSON。无 token 的请求无进度通知。`logging` 能力未宣告，合法 `logging/setLevel` 返回 `-32601`，非法 level 返回 `-32602`。未宣告的 `completion/complete` 也返回 method-not-found；订阅、tasks、elicitation 与 discovery 扩展不认定支持。

独立客户端执行入口见[互操作测试](../server/tests/mcp-interop/README.md)。

严格作者命令 `card_save`、`card_publish` 以及 content_lifecycle=true 的 `card_upsert` / 提交型 `material_slice` 在开始 CardWrites 计量前检查取消；从计量开始至事务完成均归应用拥有，取消或断连不丢弃提交 future，也不表示退款。结果丢失后按 card_get / card_list 与当前 revision 核对，不自动重放。`card_report` 在限流后、写入前检查取消。严格内容/APKG 导入沿用原 SQL 接收边界；准备期间取消不留下预留，已持久化的 pending 导入由后台维护任务恢复。

## 语音引擎诊断与 BGM 裁剪

`tts_engines` 新增 `diagnostics`，返回 engine/configured/state/voices；state 区分 unconfigured/unchecked/available/unavailable/demo。泛用命令未经探测不标 available；不回显配置路径、URL 或 stderr。

`bgm_clip` 需要 media:read 和 media:write，输入 request_id、track_id、start_frame、end_frame、可选 title；返回继承权利声明的 BgmTrack。半开帧范围成为完整循环资产；同 ID 改命令冲突。`bgm_upload` 可提供来源声明 `provenance`，其声明未经核实。PCM 限制、时序质量与包版本见[语音指南](operations/speech.md)。
