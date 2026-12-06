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

使用 [public.toml](../../deploy/single-instance/public.toml) 与 [Caddyfile](../../deploy/single-instance/Caddyfile)。该模板启用 MCP OAuth，需要含 `sqlite,mcp-oauth` 编译特性的配套二进制。Caddy 2.11.9 仅代理业务 listener。配置域名实际指向此主机，运营者负责 DNS、外部防火墙、80/443 及证书持久目录。默认自动 HTTPS，无 HTTP 重定向。Caddy 的管理 HTTP 关闭，配置通过受控进程重启生效。内部 `8788`、Prometheus、`/admin` 及其资源不对外映射，管理台从私有回环访问。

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
