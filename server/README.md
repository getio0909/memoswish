# memoswishd — Memoswish 服务端

Rust（Tokio + Axum）实现的 Memoswish 服务端：为 App 提供 HTTP API，并内嵌 MCP Server 供 AI Agent 管理学习资料、BGM 与发音。

## 快速开始

```bash
cd server
cargo run -p memoswishd -- serve          # 默认 127.0.0.1:8787，SQLite 存于 ./data；需要演示卡组时先运行 memoswishd seed
curl http://127.0.0.1:8787/v1/server-info
curl "http://127.0.0.1:8787/v1/feed?limit=3"
```

局域网或远程设备请使用[带认证的 HTTPS 部署](../docs/operations/self-hosted.md)。将单用户模式暴露到回环以外，任何能连接服务的人都拥有所有者权限。

## 配置

见 [config/memoswishd.example.toml](config/memoswishd.example.toml)。优先级：命令行 > 环境变量 > 配置文件 > 默认值。

配置键、合成默认值、构建条件和环境覆盖映射见 [生成的配置参考](../docs/generated/configuration.md)。命令行参数见下文，部署语义见各专题。

## 认证与编译特性

Memoswish 是单一 Apache-2.0 开源产品。默认构建包含 `mcp-oauth` 和 `oidc`，两者的运行时开关默认关闭，可在 `multi_tenant` 模式独立开启。MCP OAuth 另需启用 MCP HTTP。最小构建示例：

`cargo build --locked -p memoswishd --no-default-features --features self-hosted,sqlite,mcp-oauth`。

需要 S3 或 Redis 时，分别添加 `--features s3` 或 `--features redis`。持久客户端、授权、刷新凭据、身份与撤销任务沿用原有存储。请保留 OIDC 配置及密钥，直到待办撤销完成。

## 资源策略

每次部署用一套配置，各租户独立累计 TTS 字符、MCP 调用和卡片写入。默认继续计量，月度上限留空。显式配置非负整数时按 UTC 自然月执行，零会阻止新增用量。在途 TTS 和导入预留与已结算用量共用同一账期。全部副本须使用相同的限额配置。

以下 TOML 示例为多租户部署配置上限，请按实际用量调整。环境变量覆盖名见[配置参考](../docs/generated/configuration.md)。

```toml
mode = "multi_tenant"
tenant_asset_quota_bytes = 104857600
tenant_import_quota_bytes = 52428800

[resource_policy]
monthly_tts_chars = 20000
monthly_mcp_calls = 1000
monthly_card_writes = 2000
agent_proposals_per_15_minutes = 5
```

两个字节上限沿用原配置键，默认零表示关闭限制。对象配额适用于 embedded 配置的本地对象存储；导入正文和暂存配额在导入受理时检查，适用于 SQLite 和 PostgreSQL。代理提案按账户跨工作区计数，使用滚动十五分钟窗口，上限可设为 0 至 10，默认 10。审批、拒绝或删除工作区均不会提前归还名额。

升级前停止旧进程。曾从源码启用未发布的 `commercial-quota` 特性的安装，须在升级前在 `[resource_policy]` 中配置原先生效的月度限额。旧构建的 `free`、`pro`、`team` 套餐限制 TTS 字符数和 MCP 调用数，`free` 和 `pro` 还限制卡片写入。新上限适用于该部署的每个租户。

双库迁移 0043 把旧套餐归一为 `self_hosted`，保留计量、在途预留和结算。横向部署在提交归一化前固定共享资源策略，若升级中断，重试须使用相同策略。默认构建（包括配置了 `default_plan = "free"` 的安装）可按原配置升级，继续不限额计量。用量响应保留 `plan` 字段供旧客户端读取，未知历史标识仍会限制付费解释，付费解释预算继续由 `[ai.budget]` 配置。

已有 horizontal 安装须保留原 `default_plan` 值。迁移进程或首次启动的副本将生效的月度及提案上限写入共享对象存储，后续副本使用相同限额才能启动。更新策略时，先停止所有副本，更新配置并以迁移凭据运行 `memoswishd --config config.toml migrate --update-resource-policy`，再用相同限额启动所有副本。若要移除已记录的全部月度上限，使用该更新命令并设置 `acknowledge_unlimited = true`。

## CLI

```text
memoswishd serve                                   # HTTP API + /mcp
memoswishd mcp-stdio [--token ltk_...]             # MCP over stdio
memoswishd token create --name agent [--scopes content:write,tts:generate] [--ttl-days 30] [--email u@x]
memoswishd schema export --out ../protocol         # 导出 Schema 和 fixture JSON
memoswishd seed                                    # 写入演示卡组
memoswishd config                                  # 打印生效配置（脱敏）
```

在仓库根运行 `make contracts` 可重新生成完整的 `protocol/` 目录，包括 README。

## Docker

本机部署需要 Docker Engine 28.0.0 或更高版本。更早的版本可能允许同一二层网段上的主机访问绑定到回环的端口。使用 rootless Podman 时也应保留 `127.0.0.1:8787:8787` 映射。[Docker 端口发布说明](https://docs.docker.com/engine/network/port-publishing/)

在 `server/` 下执行。通过环境或 Compose 的本地 `.env` 设置并保存 `POSTGRES_PASSWORD`，使用可直接放入 URL 的随机密码（可用 `openssl rand -hex 32` 生成）。全新安装可直接启动，默认入口为 `http://127.0.0.1:8787`。

Compose 在宿主机只发布回环端口，但 daemon 监听所有容器接口。`single_user` 模式会将未提供 Bearer 凭据的连接视为本地所有者。仅将该容器接入可信网络，需要跨信任边界访问时使用[带认证的 HTTPS 部署](../docs/operations/self-hosted.md#认证公网入口)。

```bash
docker compose -f deploy/docker-compose.yml up --build   # memoswishd + PostgreSQL
```

**升级已有安装。** PostgreSQL 镜像只在初始化空卷时设置角色密码。继续使用原 Compose 项目名和命名卷。若安装时用了 `-p` 或 `COMPOSE_PROJECT_NAME`，以下步骤沿用原值。

1. 通过环境或 `.env` 为 Compose 提供旧的 `POSTGRES_PASSWORD`。如果 daemon 仍在运行，用 `docker compose -f deploy/docker-compose.yml stop memoswishd` 停止写入。再运行 `docker compose -f deploy/docker-compose.yml up -d postgres`，只启动 PostgreSQL。退出前台快速启动后也执行这一步。
2. 运行 `docker compose -f deploy/docker-compose.yml exec -T postgres pg_isready -h 127.0.0.1 -U memoswish -d memoswish`，等到报告 `accepting connections` 后再备份。备份 `assets` 卷和配置，并在受保护的备份目录内将 `docker compose -f deploy/docker-compose.yml exec -T postgres pg_dump -Fc -U memoswish memoswish` 的输出保存到新的备份文件，用 `pg_restore -l` 核对归档。
3. 执行 `docker compose -f deploy/docker-compose.yml exec postgres psql -U memoswish -d memoswish -c '\password memoswish'`，按提示输入同一个可用于 URL 的随机新密码两次。此命令通过容器内的本地套接字就地修改已有角色。
4. 轮换成功后，将 Compose 实际读取的 `POSTGRES_PASSWORD` 更新为新密码。如果已在 shell 中导出旧值，也要更新该值。执行 `docker compose -f deploy/docker-compose.yml up -d --build` 启动全栈，通过应用读取一条升级前已有的记录，确认连通性和数据。

## OIDC 与账户生命周期部署

使用含 `oidc` 的构建（默认已包含）和 `multi_tenant`，按示例启用 `[oidc]`；此开关与 `[oauth]` 的 MCP 授权独立。固定配置 Google、Apple 或 generic issuer，逐项设置 discovery 与端点主机白名单，不接受用户动态发行者。公开 Memoswish URL 必须是 HTTPS 根路径。Apple 配置 Services/App ID、Team/Key ID 和 PKCS8 P-256 PEM；在开发者后台注册 `/v1/auth/oidc/apple/callback` 和 `/v1/auth/oidc/apple/events`（apple 为实际 provider ID）。

OIDC 环境覆盖见 [生成的配置参考](../docs/generated/configuration.md)。提供者 JSON 可注入 client secret / Apple 私钥，不要将真实值放进仓库或命令日志。32 字节 OS 随机加密密钥使用无填充 base64url 编码，所有副本共享；保留密钥和稳定 provider ID/client profile，直到 Apple 撤销任务完成，不支持无迁移直接替换加密密钥。`memoswishd config` 会脱敏这些字段。

删除 owner 会删除整个租户和所有成员；其他角色仅删除本人，保留租户共享材料。返回 202 表示数据库已擦除、对象/Apple 清理待重试，204 才表示当前服务端清理完成。serve 在启动/每分钟自动扫尾；S3 物理擦除需 ListBucketVersions/DeleteObjectVersion 权限，对象锁阻止删除时不能报告完成。监控擦除任务并配置离线备份、CDN、客户端缓存和日志的独立保留政策。单用户擦除后不会重建 local 账户；新安装应显式选择空 data_dir。

默认匿名限流仅在单进程内生效。生产部署应在入口统一实施滥用防护。启用 Apple 或 Google 登录时，使用部署方管理的开发者配置，并在实际使用的移动设备上验证浏览器登录、应用回调和安全存储。详情见 [OIDC 协议](../docs/protocol.md)。

## 对象存储选择

默认 `object_store.backend = "local"` 使用 `<data_dir>/assets`。构建时添加 `--features s3`，即可在 TOML 中设置 `[object_store] backend = "s3"`，并在 `[object_store.s3]` 配置 endpoint、bucket、region、access_key_id、secret_access_key；完整可复制配置见 [示例](config/memoswishd.example.toml)。未编译 S3 时选择该后端会启动失败。

S3 环境覆盖及默认值见 [生成的配置参考](../docs/generated/configuration.md)。建议通过环境注入凭据，`memoswishd config` 对凭据脱敏。选中的 S3Store 实际用于媒体、导出及擦除，统一经过 TenantStore 的墓碑前后检查与有界 PUT 保护。

数据库与对象存储必须由相同的 Memoswish 部署管理。先提交持久墓碑，PUT 在写入前后检查墓碑。获准启动后调用方最多等待 60 秒。超时或取消后，后台任务继续完成写入、墓碑检查及必要补偿，即使写入晚于 61 秒排空窗口；晚到成功写入按 key/versionId 补偿。owner 擦除立即清扫资产并返回 202，持久任务从提交后首次观察起等待至少 61 秒，随后再次按版本清扫成功才完成；成员退出保留共享资产。窗口由数据库时钟计时，重启和副本共享同一截止时间。持续写入、权限或对象锁故障保持待重试。部署方需停止其他直接写桶的程序，提供 ListBucketVersions/DeleteObjectVersion 等权限，并监控持久清理任务。

`[object_store]` 的 `max_concurrent_puts` 默认 32，限制整个进程内同时拥有写入及补偿的任务数。创建任务前最多等待 `put_admission_timeout_ms`（默认 250 毫秒），饱和时返回可重试的 HTTP 503 `temporarily_unavailable`，带 `Retry-After: 1`。空位由后台任务持有至补偿结束，调用方超时或取消不会释放。HTTP 收到关闭信号时停止 PUT 准入，HTTP 请求结束或 MCP stdio 关闭后，最多再等待 `put_shutdown_timeout_secs`（默认 65 秒）让任务收尾。排空超时会记录英文告警，随后运行时退出不再等待阻塞线程；下次启动重新清扫所有永久墓碑及未完成任务，包括仍在排空窗口内的任务，并保留原截止时间。
