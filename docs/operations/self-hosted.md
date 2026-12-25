# 单实例自托管

使用 Tier 2 尽力支持的 GHCR 镜像可直接复制 [Compose 快速安装目录](../../deploy/compose/README.zh-CN.md)，按指南完成本机体验或公网 HTTPS 部署。

本指南适用于 Linux 原生 embedded/all_in_one、SQLite 和本地资产。私有本机所有者路径无需上游账户、Redis 或邮件。服务仅监听回环，远程使用私有隧道。公网部署使用下文的认证配置。

## 私有本机安装

从仓库根运行，准备与源码配套的 `memoswishd`。设置 `LT_BINARY` 为二进制绝对路径，`LT_INSTANCE` 为只含字母、数字和连字符的独立实例名。当前用户应为专用服务账户，具有可运行的 `systemd --user`。默认实例文件保存在 `$HOME/.local/share/memoswish/$LT_INSTANCE`，父目录须由该用户控制。配置与数据不得交给其他用户写入。

```bash
set -euo pipefail
umask 077
case "$LT_INSTANCE" in ''|*[!a-zA-Z0-9-]*) exit 2;; esac
LT_INSTALL="$HOME/.local/share/memoswish/$LT_INSTANCE"
mkdir -p "$HOME/.local/share/memoswish"
mkdir -m 700 "$LT_INSTALL"
install -m 700 "$LT_BINARY" "$LT_INSTALL/memoswishd"
install -m 600 "${LT_CONFIG:-deploy/single-instance/local.toml}" "$LT_INSTALL/memoswishd.toml"
mkdir -p "$HOME/.config/systemd/user"
LT_UNIT="$HOME/.config/systemd/user/memoswish-self-host@.service"
if test -e "$LT_UNIT"; then
  cmp deploy/single-instance/memoswish-self-host@.service "$LT_UNIT"
else
  install -m 600 deploy/single-instance/memoswish-self-host@.service "$LT_UNIT"
fi
systemctl --user daemon-reload
systemctl --user start "memoswish-self-host@$LT_INSTANCE.service"
```

启动后从本机读取 `http://127.0.0.1:8788/readyz`，200 表示依赖可用。`/livez` 仅代表进程生命周期。业务为 `http://127.0.0.1:8787`，App 的服务器地址填写此值。多个实例需要各自修改两个监听端口，通过 `LT_CONFIG` 指定配置副本。单用户无 Bearer 即本地所有者，禁止直接绑定公网或套用公网 Caddyfile。

```bash
set -euo pipefail
systemctl --user restart "memoswish-self-host@$LT_INSTANCE.service"
systemctl --user is-active "memoswish-self-host@$LT_INSTANCE.service"
```

unit 的 `UMask=0077` 保护新数据，应用原生排他锁保护安装。停机预算 75 秒覆盖应用配置的 65 秒，调整两者时保留退出余量。`seed`、`token create`、`mcp-stdio`、备份命令也需要安装锁，应先停服务。服务不提供 reload。需要开机运行时，启用该服务并配置服务账户的 user manager 在开机时启动。

## 认证公网入口

认证安装先将 `LT_CONFIG` 设为 [bootstrap.toml](../../deploy/single-instance/bootstrap.toml) 的私有副本绝对路径，执行上面的 `install` 配方。该配置使用 multi_tenant、legacy 密码、`registration_open = true`、`oauth.enabled = false`，两个 listener 均绑定回环。`proxy_trust.trusted_peers = []` 且不设置 `normalized_header`，直接请求按 socket 对端计来源。整个引导期间仅允许可信本机用户访问，Caddy 在切换最终配置后启动。

App 直连 `http://127.0.0.1:8787`，注册自己的首个账户，注销后重新登录验证密码。对应 HTTP 入口为 `POST /v1/auth/sessions/register` 与 `POST /v1/auth/sessions`；既有 JWT 客户端也可使用 `POST /v1/auth/register` 与 `POST /v1/auth/login`。请求仅携带正常内容头和凭据，无需转发头。注册接口创建普通工作区所有者。旧 `local` 数据需用 DeckPack 显式转入新工作区。

登录验证后执行[停机配方](self-hosted-recovery.md)。准备 [public.toml](../../deploy/single-instance/public.toml) 的私有副本，将域名、MCP hosts/origins、OAuth issuer/public_base_url/resource 改为实际值，保留 `registration_open = false`、`trusted_peers = ["127.0.0.1"]`、`normalized_header = "x-real-ip"` 和 `oauth.enabled = true`。`bind`、`health_bind`、`data_dir` 与引导时一致。设置 `LT_PUBLIC_CONFIG` 为该副本绝对路径，`LT_INSTALL` 为原实例目录，执行下块和上面的 `restart` 配方，再引入 Caddy。

```bash
set -euo pipefail
install -m 600 "$LT_PUBLIC_CONFIG" "$LT_INSTALL/memoswishd.toml"
```

通过 Caddy 验证匿名 `/v1/decks` 返回 401、MCP 返回 OAuth challenge、再次注册返回 403，原账户仍可登录。最终配置下直连密码入口缺少规范 IP 头会返回 400，使用 Caddy 入口验证登录。代理覆盖客户端提供的规范头并清除转发链。

`password_profile = "legacy"` 支持密码登录，无邮件恢复。需要邮箱验证与远程恢复时按[密码生命周期](password-lifecycle.md)配置 `enabled` 和真实 SMTP。OIDC-only 可选择 `disabled` 并配置受支持的 OIDC，单用户路径无需 SMTP。访问清单与撤销参见[凭据与隐私](self-hosted-tasks.md)。

如需允许访客自行创建账户，按[公开注册](#公开注册)设置来源限速、存储额度及运维删除入口。

使用 [public.toml](../../deploy/single-instance/public.toml) 与 [Caddyfile](../../deploy/single-instance/Caddyfile)。该模板启用 MCP OAuth，需要含 `sqlite,mcp-oauth` 编译特性的配套二进制。Caddy 2.11.9 仅代理业务 listener。配置域名实际指向此主机，运营者负责 DNS、外部防火墙、80/443 及证书持久目录。默认自动 HTTPS，无 HTTP 重定向。Caddy 的管理 HTTP 关闭，配置通过受控进程重启生效。内部 `8788`、Prometheus、`/admin` 及其资源不对外映射，管理台从私有回环访问。

### 与已有站点共用域名

本节配置原生单实例。Compose 用法见[与已有站点共用域名](../../deploy/compose/README.zh-CN.md#与已有站点共用域名)。

例如根站点保留在 `https://learn.example.com/`，App 连接 `https://learn.example.com/memoswish/`，MCP 客户端连接 `https://learn.example.com/memoswish/mcp`。在 Caddy 的环境中设置 `MEMOSWISH_BASE_PATH=/memoswish`。留空使用根部署。可使用多段路径，每段由字母、数字或 `-._~` 组成，禁止空段和点路径。随附的启动脚本接受末尾斜杠。daemon 始终监听原有路由。

在 `public.toml` 的 `[oauth]` 下设置以下三项。CORS 和 MCP 的 allowed_origins 仍填 `https://learn.example.com`，allowed_hosts 填 `learn.example.com`。启用 OIDC 时，将 `[oidc].public_base_url` 设为同一安装地址，并在身份提供方登记 `https://learn.example.com/memoswish/v1/auth/oidc/<provider>/callback`。App 的 return URI 和 MCP 客户端自己的回调保留其注册值。

```toml
[oauth]
enabled = true
issuer = "https://learn.example.com/memoswish"
public_base_url = "https://learn.example.com/memoswish"
mcp_resource = "https://learn.example.com/memoswish/mcp"
```

沿用已有 Caddy 时，将模板中的 `(memoswish_routes)` 和 `(memoswish_upstream)` 两个片段复制到站点块外，在已有站点的兜底 `handle` 前导入路由。片段通过 `handle_path` 剥离安装路径并仅代理业务白名单。为 Memoswish 预留下表中的安装前缀和两条授权发现路径，以及它们的所有大小写变体。例如，`/Memoswish` 与 `/memoswish` 会命中同一组 Caddy 路径匹配规则。域名根、其他服务的发现地址及 ACME 挑战仍由已有站点处理。[完整 Caddyfile](../../deploy/single-instance/Caddyfile) · [Caddy 路径匹配](https://caddyserver.com/docs/caddyfile/matchers#path)

```caddyfile
learn.example.com {
    import memoswish_routes
    handle {
        root * /srv/www
        file_server
    }
}
```

| 对外 GET 路径 | 转发到业务 listener 的路径 |
| --- | --- |
| `/memoswish/v1/server-info` | `/v1/server-info` |
| `/.well-known/oauth-authorization-server/memoswish` | `/.well-known/oauth-authorization-server` |
| `/.well-known/oauth-protected-resource/memoswish/mcp` | `/.well-known/oauth-protected-resource/mcp` |

从公网读取第一行应看到本实例的能力，后两行应分别返回带路径的 issuer 和 resource。登录、注册和资产都使用同一安装地址。`/memoswish/readyz` 等探针应返回 404。同源站点共用浏览器的安全边界；OAuth/OIDC 的 `__Host-` 绑定 Cookie 使用 `Path=/`。同一域名下仅放置信任的站点。迁移已有安装后，App 按新地址重新连接，MCP 按新 resource 重新授权。

### 验证并启动 Caddy

在仓库根设置 `LT_TOOLS` 为尚不存在的工具目录绝对路径，`LT_CADDY_HOME` 为私有证书/状态目录，`LT_CADDY_CONFIG` 为部署的 Caddyfile 绝对路径。将 `MEMOSWISH_DOMAIN` 设为实际部署域名（仅主机名，例如 `cards.example.org`）。Caddy 验证和启动必须使用同一域名，并与 daemon 配置中的 MCP hosts/origins 及 OAuth issuer、public_base_url、resource 的主机名一致。使用受控服务账户运行 Caddy，持久保存证书和状态目录。

```bash
set -euo pipefail
node scripts/self-hosted-tools.mjs "$LT_TOOLS"
```

在 Linux 默认的特权端口设置下，Caddy 以服务账户监听 `:443` 需要 `CAP_NET_BIND_SERVICE`。Debian 上先安装 `libcap2-bin`。由管理员将已校验的 Caddy 安装到 root 持有且未以 `nosuid` 挂载的目录，授予文件 capability 并验证。替换 Caddy 二进制后，重新授予并验证该权限。

```bash
set -euo pipefail
LT_CADDY=/usr/local/libexec/memoswish/caddy
sudo install -d -o root -g root -m 0755 "$(dirname "$LT_CADDY")"
sudo install -o root -g root -m 0755 "$LT_TOOLS/caddy" "$LT_CADDY"
sudo /usr/sbin/setcap cap_net_bind_service=+ep "$LT_CADDY"
sudo /usr/sbin/setcap -v cap_net_bind_service=+ep "$LT_CADDY"
```

回到服务账户的 shell，将 `LT_CADDY` 设为 `/usr/local/libexec/memoswish/caddy`，再验证配置并启动。使用非特权端口时，可省略 `LT_CADDY`，直接运行 `$LT_TOOLS/caddy`。

```bash
set -euo pipefail
source scripts/legacy-environment.sh
env MEMOSWISH_DOMAIN="${MEMOSWISH_DOMAIN:?Set the deployment hostname}" \
  HOME="$LT_CADDY_HOME" XDG_DATA_HOME="$LT_CADDY_HOME/data" XDG_CONFIG_HOME="$LT_CADDY_HOME/config" \
  scripts/run-caddy "${LT_CADDY:-$LT_TOOLS/caddy}" validate --config "$LT_CADDY_CONFIG" --adapter caddyfile
```

```bash
set -euo pipefail
source scripts/legacy-environment.sh
exec env MEMOSWISH_DOMAIN="${MEMOSWISH_DOMAIN:?Set the deployment hostname}" \
  HOME="$LT_CADDY_HOME" XDG_DATA_HOME="$LT_CADDY_HOME/data" XDG_CONFIG_HOME="$LT_CADDY_HOME/config" \
  scripts/run-caddy "${LT_CADDY:-$LT_TOOLS/caddy}" run --config "$LT_CADDY_CONFIG" --adapter caddyfile
```

公网部署使用默认的 [ACME 片段](../../deploy/single-instance/tls-acme.caddy)。上线时从外部客户端验证证书链和域名，运行期间监控证书续期。

此配置只信任直接连接 daemon 的 `127.0.0.1` 代理。Caddy 覆盖 `X-Real-IP` 并清除客户端转发链。不要加入 CDN 或通用 XFF 解析。Host、Origin、issuer 固定在应用配置中，`strict_sni_host` 拒绝 TLS SNI 与 Host 不一致的请求。代理保留 `WWW-Authenticate`、`Retry-After`、SSE 原生刷新、Range/ETag，没有静态资产目录映射或业务重试设置。SSE 不使用 `flush_interval -1`，保持客户端断开后的上游取消语义。详细语义见 [Caddy reverse_proxy](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy)及[全局服务器选项](https://caddyserver.com/docs/caddyfile/options)。

## 本地告警

下载脚本支持 Linux x86_64，只接受新目录，并按[工具清单](../../deploy/single-instance/tools.json)校验文件摘要。

```bash
set -euo pipefail
"$LT_TOOLS/promtool" check config deploy/single-instance/prometheus.yml
"$LT_TOOLS/promtool" check rules deploy/single-instance/alerts.yml
"$LT_TOOLS/promtool" test rules deploy/single-instance/alerts.test.yml
```

设置 `LT_PROM_CONFIG` 为配置绝对路径、`LT_PROM_DATA` 为私有 TSDB 目录、`LT_PROM_BIND` 为 `127.0.0.1:9090` 或其他空闲回环端口。Prometheus 使用 `prometheus.yml` 和同目录的规则文件。

```bash
set -euo pipefail
exec "$LT_TOOLS/prometheus" --config.file="$LT_PROM_CONFIG" --storage.tsdb.path="$LT_PROM_DATA" --storage.tsdb.retention.time=1h --web.listen-address="$LT_PROM_BIND"
```

完整 scrape 指向 `health_bind`，不使用业务 `/metrics`。默认 15 秒抓取/评估、应用约 60 秒维护采样，180 秒样本新鲜度、900 秒清理年龄及持续 5 分钟是可调整的运维示例。规则覆盖丢失目标/样本、DB 失败、provider 失败、未知/未来时间和新鲜样本下的清理停滞。无流量及 counter reset 不应伪造失败。

通过本机 Prometheus 的 `/api/v1/alerts` 检查 `state=firing`。本配方在本地评估告警规则，远程通知接收器须单独配置。标签和解释见[指标参考](metrics.md)，规则测试格式见 [Prometheus 官方说明](https://prometheus.io/docs/prometheus/latest/configuration/unit_testing_rules/)。

继续阅读[学习与运维任务](self-hosted-tasks.md)、[升级与排障](self-hosted-recovery.md)。

## 公开注册

小型公网实例可在最终公网配置副本中启用自助注册。保留代理的客户端 IP 头覆盖规则及应用的可信对端配置。将以下值并入相应 TOML 段落，按实例资源调整字节额度，然后重启服务。

```toml
mode = "multi_tenant"
password_profile = "legacy"
registration_open = true
tenant_asset_quota_bytes = 268435456
tenant_import_quota_bytes = 134217728

[admission]
password_source_burst = 5
password_source_refill_secs = 30
```

`GET /v1/server-info` 的 `registration_open` 是实际生效值，App 用它决定是否提供注册入口。通过公网 HTTPS 验证一次注册和登录。旧部署缺省关闭注册，两项存储额度缺省为零，表示不限；开放注册而没有设置额度时，启动日志会提醒。来源预算默认允许连续 20 次尝试，每 5 秒补回一次。注册和登录共用同一来源预算，IPv6 同一 /64 共用来源。同一来源同时提交时，最多两个请求排队 3 秒，仍未轮到才返回 429。另有按规范化邮箱的账户预算：连续 10 次，每 10 秒补回一次。曾经成功登录过该账户的来源使用另一份同样大小的预算，因此他人在别处猜密码不会把账户本人挡在常用网络之外；这项记录只存进程内的摘要，重启后清空。超过尝试预算返回 429 和 `Retry-After`。进程内来源额度随重启重置。

每个新注册账号有自己的工作区。额度按工作区计量，加入共享工作区的成员共享该工作区的额度。

- `tenant_asset_quota_bytes` 限制本地工作区资产，包括媒体、导入附件、旧文件及残留对象。替换按新文件大小计，移除对象后释放额度。此项适用于 embedded 配置的本地对象存储。
- `tenant_import_quota_bytes` 在接纳导入时检查工作区现有卡组及卡片正文、保留的导入回执、待处理导入及本次规范化输入。它适用于 SQLite 和 PostgreSQL。提交时重写资产键或 PostgreSQL JSONB 格式化可能增加字节数，因此接近额度时接纳的导入，提交后用量可能略超额度。下一次导入按已提交字节重新检查。日常直接编辑卡组或卡片沿用既有规则。两项额度各自计算，包含的是应用逻辑字节。
- 超过额度返回 `storage_quota_exceeded`。释放相关存储或调高额度后可再导入。如果请求已有终态额度拒绝回执，重试时使用新的请求 ID。

环境变量分别为 `MEMOSWISH_TENANT_ASSET_QUOTA_BYTES`、`MEMOSWISH_TENANT_IMPORT_QUOTA_BYTES`、`MEMOSWISH_PASSWORD_SOURCE_BURST` 和 `MEMOSWISH_PASSWORD_SOURCE_REFILL_SECS`。完整字段见[配置参考](../generated/configuration.md)。

### 删除滥用账户

`account-delete` 适用于 embedded 多租户安装。App 通过 opaque 会话注册时，服务端在事务提交后向 stderr 写入 INFO 级别的 `tenant registered` 事件，日志目标为 `memoswish::auth::service`。旧 JWT 注册也使用同一事件。开放注册前，确认受保护的服务日志保留此事件。注册事件只记录 `user_id` 和 `tenant_id`，便于从已确认的注册事件提取要删除的账户和初始工作区 ID。

将核对过的 ID 分别设为 `LT_USER_ID`、`LT_TENANT_ID`。用服务账户停止全部写入者，再从原安装目录用生产配置运行下面的命令。[停机配方](self-hosted-recovery.md#协调升级)

```bash
./memoswishd --config memoswishd.toml account-delete \
  --user-id "$LT_USER_ID" --confirm-workspace "$LT_TENANT_ID"
```

每个要随账户删除的独占工作区都须提供一个 `--confirm-workspace`，空集合省略该参数。账户是共享工作区的唯一所有者时，先按现有生命周期规则转移所有权。命令在一个事务内关闭账户及撤销访问，其他成员的共享资料仍归原工作区。重新启动服务后，持久擦除任务继续清理对象和上游凭据。核对任务状态见[擦除运维](erasure-cleanup.md)。该命令按账户 ID 删除，邮箱仍可按当前注册策略重新注册。
