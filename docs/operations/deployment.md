# 部署配置与进程角色

使用 Tier 2 尽力支持的 GHCR 镜像请参照 [Compose 快速安装](../../deploy/compose/README.zh-CN.md)。

公网入口可使用根地址或共享域名下的安装路径。业务路由由代理剥离前缀，OAuth 发现使用域名根下的两个精确路径。安装及核验见[原生部署](self-hosted.md#与已有站点共用域名)和 [Compose 部署](../../deploy/compose/README.zh-CN.md#与已有站点共用域名)。

horizontal 的共享部署指纹包含 OAuth 和 OIDC 配置原值。各角色使用完全相同的配置文本值，包括末尾斜杠。迁移已有横向安装的公开地址时，应先核对共享配置身份；直接更改 issuer 会触发现有部署身份校验。[部署身份实现](../../server/crates/memoswishd/src/bootstrap.rs)

## Embedded

默认 `profile = "embedded"`、`role = "all_in_one"`。沿用 SQLite、本地资产、进程生命周期目录锁、自动规范迁移、本地所有者、安全的演示数据引导、worker 和清理。无需 PostgreSQL、Redis、S3 或 Collector。已擦除的 local 租户不会重新创建。已有命令及配置名保持有效。

配置优先级为默认值、TOML、受支持环境别名、CLI。别名从源码生成于[配置参考](../generated/configuration.md)。布尔环境值接受 `1/true/yes` 与 `0/false/no`；JSON 别名覆盖整个数组。空数据库 URL 不回退，空密钥不触发自动生成。`MEMOSWISH_DATABASE_URL` 优先于 `DATABASE_URL`，即使前者为空也拒绝该有效值。未知 profile、role、plan、错误类型和未知 TOML 键现均拒绝；此前被忽略的拼写错误必须修正。错误仅给出受保护的结构信息，不回显 TOML、环境值或底层解析错误。

## Horizontal 的准备与启动

可从[完整配置模板](../../server/config/memoswishd.horizontal.example.toml)开始。需要带 `postgres,s3,redis` 的构建。所有角色均须明确使用 multi_tenant、PostgreSQL、私有 S3、JWT 共享密钥、Redis 准入，并关闭 demo seed 和 TTS 宿主自动探测。启用 OIDC/OAuth 时仍需各自独立特性和原有完整配置。禁止私有资产降级为 unsigned URL 或本地对象存储，禁止未知引擎回退。

显式 `migrate` 仅用于 horizontal；embedded 沿用启动时自动迁移与引导。

1. 先备份数据库、资产及原始密钥。使用直连 PG 的管理凭据和相同共享配置运行 `memoswishd --config deployment.toml migrate`。该命令执行规范迁移、内置共享 BGM、显式 OAuth 客户端初始化，成功后退出。不要通过 transaction pooler 运行 migrator。连接预算包含 migrator 的额外直连 session 锁连接。
2. 使用运行凭据分别启动 `memoswishd --config deployment.toml --role api serve`、`--role worker serve`、`--role maintenance serve`。只有 API 绑定业务 HTTP/MCP。worker/maintenance 通过库 transport 入口也会被拒绝。
3. runtime 只读校验当前二进制的完整规范 schema 历史及校验和，不隐式执行 DDL。缺表、空/旧/未来/dirty/缺口/WIP 历史均失败。升级必须显式先执行匹配版本的 migrator；不支持自动降级或修改已发布迁移。

Migrator 的共享初始化通过 PostgreSQL session advisory lock 串行化。先用原子条件创建固定 `shared/deployment-v1.config.sha256`，重读验证同一配置后才写 BGM 或客户端 SQL。该身份永久保留，不是租约；崩溃后不同配置不能接管半完成的初始化。BGM 先写对象再写 SQL，崩溃后沿用已有对象补齐 SQL；相同 OAuth 客户端重试幂等。最后使用签入 `If-None-Match: *` 的原子条件 PUT 在私有桶创建 `shared/deployment-v1.sha256`，再重读核对。后端必须支持该条件写入；冲突或未知结果不回退为覆盖。晚到的旧 PUT 也不能替换已存在的配置标识。运行角色仅读取此配置摘要，不引导共享资源，也不生成本地目录或密钥。摘要覆盖数据库目标/命名空间、共享认证、解密、引擎配置、限流及存储位置；不含数据库凭据、role、bind 或本地目录。不同的共享配置不能静默加入已有安装。该摘要不是秘密备份，恢复仍需原始密钥。runtime 同时核对永久配置身份与完成标识，缺少任一项即拒绝启动。当前拒绝就地改变这些共享输入；跨配置/密钥轮换的协调发布需要后续明确操作契约，不应手工删除摘要绕过验证。

API 的 TTS 提交和同步等待不领取或执行任务。worker 复用 SQL 租约、不可变 attempt、发布 fence、持久回执和配额状态；单个恢复通道顺序执行，不引入新队列、租约或完成计时窗口。同步超时保持既有 Unavailable/pending 语义及持久身份，重试不得换请求 ID。API 的擦除响应可以保持 accepted，maintenance 收尾后才能证明完成。

APKG/DeckPack 持久导入已接入角色边界，包括旧同步 REST/MCP 入口：API 校验、解析并原子受理 SQL staging，随后只读等待原始回执；worker 领取导入、上传媒体、提交内容、补偿对象并推进可选语音交接。API 与 maintenance 不领取导入、不执行上传补偿或语音交接；无 worker 时沿用既有有界等待和 Unavailable，不丢弃持久责任。每租户未完成导入上限由 `import_staging_limit`（默认 2，1–100）或 `MEMOSWISH_IMPORT_STAGING_LIMIT` 设置，非法值在安装写入前拒绝。API 的 BGM 直接上传仍遵守原有 PUT 跟踪和租户撤销补偿。

| 工作类型 | embedded / all_in_one | horizontal api | horizontal worker | horizontal maintenance | migrator |
| --- | --- | --- | --- | --- | --- |
| HTTP/MCP 业务 transport | 提供 | 提供 | 拒绝 | 拒绝 | 拒绝 |
| TTS 与持久导入 | 受理并执行 | 受理并等待 | 领取、执行、恢复 | 拒绝执行 | 不执行 |
| 擦除、到期清理 | 执行 | 只受理擦除 | 不执行 | 执行 | 不执行 |
| 保留 sweep、恢复抑制重放 CLI | 显式运行 | 拒绝 | 拒绝 | 显式运行 | 拒绝 |
| schema / 共享 bootstrap | 启动时 | 只读校验 | 只读校验 | 只读校验 | 显式运行 |

`retention-sweep` 与 `restore-suppressions` 仅允许 maintenance 或 embedded/all_in_one；它们保持独立维护入口，不启动应用、HTTP、provider 或后台恢复。两种 profile 均须提供已有安装目录并持有其进程生命周期排他锁；horizontal 恢复仍须停止其他 writer、保持恢复环境隔离，本地安装锁不能证明其他节点已停止。维护连接只验证规范 schema，不建库、不隐式迁移；先用匹配版本的显式迁移流程准备恢复库。保留期限来自单独的严格 JSON 策略文件，未知字段、版本、越界期限均拒绝，字段由[配置参考](../generated/configuration.md)生成；策略不是 daemon TOML 配置。抑制批次仍保留原有严格字段、快照摘要与序列覆盖验证。

## 数据库连接池

`db_max_connections` 是可省略的正整数。省略时，最终数据库 URL（含 `MEMOSWISH_DATABASE_URL` / `DATABASE_URL` 覆盖）决定默认：文件型 SQLite 为 8、普通和命名内存 SQLite 为 1、PostgreSQL 保持 10。显式正整数在迁移及运行期组装都保持原值，0 在配置验证阶段拒绝。内存库通常应保持单连接，尤其私有缓存不能保证不同连接看到同一状态。文件型 SQLite 使用 WAL，但仍共享单写者，连接上限本身不构成吞吐承诺。显式配置与默认值见[生成配置参考](../generated/configuration.md)。

同学习者发页先进入进程内有界 FIFO，再借数据库连接。队列满或等待超过 2 秒返回 503 与 `Retry-After: 1`。客户端使用原显式 request identity 或 session/cursor 重试。十个并发调用可进入同一学习者的 32 调用容量，实际延迟仍取决于候选查询和数据库。PostgreSQL 多实例继续依靠事务围栏，单实例排队不能提供跨实例排队顺序。并发模型与回归入口见[学习设计](../design/learning-events-feed.md)。

## S3 适配与限制

保留 reqwest 无重定向传输、精确 versionId 读/删、历史版本及删除标记清理和响应预算。使用 `rusty-s3 0.10.2` 的低层查询签名，不使用旧版 Bucket/action URL 构造或其 Debug。先校验绝对 HTTP(S) 端点与桶；保留端点路径前缀和端口；拒绝 userinfo、query、fragment 和桶内路径/authority 注入。应用对象键仍沿用 ASCII 安全键约束；Unicode、空格、百分号和加号键被明确拒绝，versionId 等查询值正常百分号编码。

嵌入 library 的宿主安装 tracing 时须复用公开的 `deployment::diagnostic_target_allowed` 过滤器；CLI 已强制应用该过滤器，`RUST_LOG=trace` 也不能打开传输库的签名诊断。

传输签名绑定 `x-amz-checksum-sha256`，S3 必须验证摘要头；签名 URL、provider 响应体及 reqwest 错误链不进入应用错误。私有 GET URL 的期限仍有界。测试 mock 使用独立 HMAC 验签器和 AWS 固定示例，不以匹配头格式作为密码学验证。

## 社区举报与运营处置

在部署配置的 `[community]` 段设置 `enabled = true` 和 `operator_user_ids = ["OPERATOR_ACCOUNT_ID"]`。账户 ID 可从本人的第一方会话资料中核对。空数组关闭运营入口。部署配置和数据库写权限由主机维护者保管。CLI 直接打开已有 SQLite 库，或经本机 Unix 套接字、回环 TCP 连接 PostgreSQL。反向代理无需添加路由。

1. 先取得维护者本人尚未过期的第一方访问令牌，再停止 embedded 服务以释放安装目录锁。使用该实例同一配置及已有数据库，通过受保护的标准输入交付令牌。PostgreSQL 的 TCP 主机名须只解析到回环地址，IPv4 和 IPv6 均可。CLI 沿用部署的 TLS 参数及证书主机名验证。没有 Unix 套接字支持的平台仅支持回环 IP 直连，启用证书名称验证时证书须覆盖该地址。下例的 `SESSION_FILE` 为本人可读的临时凭据文件，`CONFIG` 指向部署 TOML。
2. 每次列举报返回 JSON。用最后一条的 `report_id` 传给下一次的 `--after-id`，每页 1–50 条。核对 `report.public_deck_id`、`report.public_version` 和 `publisher_user_id`。后者为被举报发布者，内置起步内容的值为空。举报人另列于 `reporter_user_id`。
3. 下架与恢复指定一版，撤展要求当前版本匹配并停止整个作品分发。禁发同时撤下该账户各工作区的公开作品，驳回在审提案。封号再阻断日常业务访问与 OAuth 授权。私密申诉沿实例公告的联系渠道处理，用户可继续导出、销户。解禁后须重新提交曾被驳回的提案，已撤销的授权须重新授予。
4. 完成后删除临时凭据并恢复服务。用访客分享链接和登录账户复核结果。通过运营会话校验的处置及其结果、成功的举报清单读取均写入 `community_moderation_audit`。列出的举报正文、私有账户 ID 和审计记录仅在维护环境保留。

```sh
memoswishd --config "$CONFIG" moderate list-reports --limit 20 < "$SESSION_FILE"
memoswishd --config "$CONFIG" moderate hide "$PUBLIC_DECK_ID" "$VERSION" --reason "Pending rights review" < "$SESSION_FILE"
memoswishd --config "$CONFIG" moderate restore "$PUBLIC_DECK_ID" "$VERSION" --reason "Rights verified" < "$SESSION_FILE"
memoswishd --config "$CONFIG" moderate unpublish "$PUBLIC_DECK_ID" "$VERSION" --reason "Withdrawn" < "$SESSION_FILE"
memoswishd --config "$CONFIG" moderate ban-publish "$PUBLISHER_USER_ID" --reason "Repeated violations" < "$SESSION_FILE"
memoswishd --config "$CONFIG" moderate ban-account "$PUBLISHER_USER_ID" --reason "Account suspended" < "$SESSION_FILE"
memoswishd --config "$CONFIG" moderate lift-ban "$PUBLISHER_USER_ID" --reason "Appeal accepted" < "$SESSION_FILE"
```

实例运营者可为 `list-reports` 加 `--group-cards`。结果按本页的公开作品、版本和卡 ID 分组，提供原快照、逐条报告和已记录的修订版号。使用返回的 `after_id` 继续翻页，报告较多时同一卡片可跨页。默认输出继续为平铺列表。逐卡说明是运营数据，应按纯文本查看。发布者通过 [第一方 API](../protocol.md#34-社区分享与匿名刷流223) 或 [MCP](../mcp.md) 查看各卡的开放计数和快照。

`ban-account` 拒绝封禁当前运营者本人，审计结果为 `forbidden`。如运营账户已被封禁，请使用另一未被封禁的第一方账户恢复。若没有可用账户，先按实例开户流程创建符合准入条件的账户。主机维护者核验该账户身份，将其 ID 加入部署配置的 `operator_user_ids`，再用该账户自己的有效第一方令牌执行 `moderate lift-ban`，目标为被封禁运营者的账户 ID。随后用恢复账户执行 `list-reports` 确认访问，并按实际授权需要移除临时运营者配置。
