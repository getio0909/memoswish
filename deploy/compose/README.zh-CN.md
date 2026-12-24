# 用 Compose 运行 Memoswish

[English](README.md)

将整个目录复制到部署机器上，保留隐藏文件 `.env.example`。准备 Docker Engine **28 或更高版本**及 Compose 插件，或配有 Compose provider 的 rootless Podman。下列命令使用 Linux shell、OpenSSL、curl 和本地磁盘。发行镜像内的服务以 UID 10001 运行，默认将 SQLite 数据库和媒体保存在项目的 `data` 卷。

[分发与支持级别](../../docs/design/editions.md)将 Linux x86_64 服务端归档列为 Tier 1；本指南使用的 GHCR 镜像属于 Tier 2，按尽力支持。

## 五分钟本机体验

在复制好的目录内选择引擎，用自己的邮箱和密码管理器生成的强密码创建工作区。使用 rootless Podman 时，将第一行改为 `export ENGINE=podman`。

```sh
export ENGINE=docker
./init.sh
project=$(./backup.sh project-name)
dc() { "$ENGINE" compose -p "${project:?}" "$@"; }
dc --profile bootstrap run --rm bootstrap owner@example.com
dc up -d
curl --noproxy '*' --retry 15 --retry-connrefused --retry-delay 1 -fsS http://127.0.0.1:8787/readyz
```

看到 `ok` 后，在 Android App 的服务器设置中填写**服务器根地址**，用刚创建的邮箱和密码登录并选择工作区。

| 客户端 | 服务器地址 |
| --- | --- |
| 同一台电脑 | `http://127.0.0.1:8787` |
| 这台电脑上的 Android Studio 模拟器 | 在电脑上执行 `adb -e reverse tcp:8787 tcp:8787`，App 填 `http://127.0.0.1:8787` |
| USB 连接的 Android 手机 | 在电脑上执行 `adb -d reverse tcp:8787 tcp:8787`，App 填 `http://127.0.0.1:8787` |

此模式仅供一台电脑使用，8787 只发布在宿主回环。通过 Wi-Fi 或移动网络连接的手机请使用下节的 HTTPS。Docker 28 以前的版本对回环映射的隔离较弱。项目网络只接入本安装的容器。

引导命令提示输入密码，临时服务只监听**自身容器的回环地址**。它通过注册接口创建工作区所有者，验证密码登录，然后退出，全程没有发布端口。日常运行的两种配置均为 `multi_tenant`，要求认证并关闭注册。`single_user` 会把本机所有者权限授予匿名请求。签名密钥由 daemon 首次启动时生成，保存在 `data` 卷的 `jwt_secret`（0600）。`init.sh` 用 OpenSSL 生成可选数据库密码，保存到 `.env.postgres-password`（0400），项目设置保存在 `.env`。请一同备份这些文件和数据卷。

## 公网服务器与自动 HTTPS

1. 将域名的 DNS **A** 记录指向服务器。IPv6 同样可达时再添加 **AAAA**。放通入站 TCP **80 和 443**，有 NAT 时配置转发。rootless Podman 需要完整的网络组件，并能绑定这两个端口；也可以由宿主或路由器把外部 80/443 转发到 `MEMOSWISH_HTTP_PUBLISH` 和 `MEMOSWISH_HTTPS_PUBLISH` 指定的高位端口。
2. 全新安装先执行 `./init.sh` 和上节的私有引导命令。若已在本机体验，在本机配置下执行 `dc down`，保留原项目名、卷、`.env` 和密码文件，原账户和卡组可以继续使用。
3. 在 `.env` 将 `MEMOSWISH_DOMAIN=learn.example.com` 改为实际域名。显式选择公网清单，排除本机端口映射。以后每次打开维护终端都使用相同的清单。

```sh
export COMPOSE_FILE=compose.yaml:public.yaml
dc config >/dev/null
dc up -d
dc exec -T memoswishd curl --noproxy '*' --retry 15 --retry-connrefused --retry-delay 1 -fsS http://127.0.0.1:8788/readyz
curl -sS -o /dev/null -w '%{http_code}\n' https://learn.example.com/v1/decks
```

内部探针应返回 `ok`，Caddy 取得证书后，从外部匿名访问卡组应返回 **401**。在 App 填写 `https://learn.example.com` 并登录。公网根路径返回 404。Caddy 仅转发业务路由，在 `caddy_data` 保存并续订证书。它与 daemon 共用网络命名空间，业务上游和健康探针均在容器回环。daemon 只信任该对端规范化的来源地址，Caddy 覆盖客户端转发头。密码配置使用 legacy，支持登录，未配置邮件找回。MCP OAuth 与业务共用同一 HTTPS 域名。定期更新服务端、引擎和代理镜像。

贡献者可参阅[本地 HTTPS 演练（英文）](TESTING.md)。

### 与已有站点共用域名

启动公网配置前，在 `.env` 设置 `MEMOSWISH_BASE_PATH=/memoswish`，并选择支持子路径部署的服务端镜像。留空则使用域名根路径。支持多段路径，启动脚本会去掉可选的末尾斜杠。

根部署沿用渲染后的 `config/public.toml` 中的 OAuth 地址，运营者仍可用环境变量覆盖。设置安装路径后，启动脚本按域名和安装路径派生 issuer、base URL 和 resource。

App 填写 `https://learn.example.com/memoswish`，MCP 客户端使用 `https://learn.example.com/memoswish/mcp`。上面的外部卡组检查改用 `/memoswish/v1/decks`，匿名请求应返回 401。Caddy 在转发业务请求前剥离前缀。使用域名根下的两条精确路径核验 OAuth 发现。

```sh
curl -fsS https://learn.example.com/.well-known/oauth-authorization-server/memoswish
curl -fsS https://learn.example.com/.well-known/oauth-protected-resource/memoswish/mcp
```

第一个响应应返回 issuer `https://learn.example.com/memoswish`，第二个响应应返回 resource `https://learn.example.com/memoswish/mcp`。为 Memoswish 预留安装前缀和两条发现路径的所有大小写变体。例如，`/Memoswish` 与 `/memoswish` 会命中同一组 Caddy 路径匹配规则。[Caddy 路径匹配](https://caddyserver.com/docs/caddyfile/matchers#path)

若已有站点也由同一 Caddy 提供，在 `import memoswish_routes` 后加入该站点的兜底 `handle`。同源应用共用浏览器信任边界。内部就绪探针仍在容器回环地址访问。原生部署及 OIDC 回调配置见[单实例自托管](../../docs/operations/self-hosted.md#与已有站点共用域名)。

## 可选 PostgreSQL

在新项目先运行 `./init.sh`，然后在**首次引导前**选择数据库。引导、启动、备份和升级使用相同清单。给现有 SQLite 安装增加 PostgreSQL 卷不会迁移数据。本机模式执行：

```sh
export COMPOSE_FILE=compose.yaml:compose.override.yaml:postgres.yaml
project=$(./backup.sh project-name)
dc() { "$ENGINE" compose -p "${project:?}" --profile postgres "$@"; }
dc --profile bootstrap run --rm bootstrap owner@example.com
dc up -d
dc exec -T postgres pg_isready -h 127.0.0.1 -U memoswish -d memoswish
```

公网模式改用 `COMPOSE_FILE=compose.yaml:public.yaml:postgres.yaml`，保留 `--profile postgres`。清单等待 PG 就绪。PostgreSQL 从只读 secret 读取密码，启动时为 UID 10001 生成权限为 0400 的 pgpass 文件，daemon 只读挂载该卷。5432 不发布到宿主机。PostgreSQL 17 保存在 `pgdata`，资产仍保存在 `data`。轮换时用 `openssl rand -hex 32` 生成新的 64 位十六进制口令，同步更新数据库角色及宿主密码文件，然后重新创建容器。

## 冷备份与恢复

从专用安装目录执行，备份完成前保持全部写入者停机。脚本使用发行镜像中的 GNU tar、宿主机的 GNU tar 和 coreutils，以及 `ENGINE` 指定的引擎。在维护终端按上文定义 `dc`，沿用原清单及数据库 profile。在当前运行实例的安装目录，`project-name` 优先取已导出的 `COMPOSE_PROJECT_NAME`，否则读取 `.env` 中未加引号的字面值。沿用启动时的选择，Compose 和卷备份工具共用解析出的项目名。

```sh
project=$(./backup.sh project-name) && dc down &&
  ./backup.sh backup "$project" /secure/backups/memoswish-backup && dc up -d
```

备份目录必须是安装目录外的新路径，父目录须已存在并限制访问。备份包含整个安装目录（含 `.env`、配置和清单）、完整 SQLite 及其日志文件或冷停的 PostgreSQL 数据文件、资产以及已有的 Caddy 数据和配置卷；归档保留数字属主。确认脚本成功并核对 `SHA256SUMS`，加密后异机保存。禁止公开备份，保留数据的安装不可使用 `down -v`。

仅恢复可信来源的备份。选择兼容的宿主、相同镜像版本、CPU 架构和 PostgreSQL 主版本，在**新项目**中先用回环验证。新终端先按上文选择引擎并定义 `dc`。每次将 `b` 设为本次快照路径，`target` 设为尚未使用的项目名。

```sh
b=/secure/backups/memoswish-backup
target=memoswish-restored
(cd "$b" && sha256sum -c SHA256SUMS) &&
  mkdir -m 700 "../$target" && tar --no-overwrite-dir -xzpf "$b/install.tgz" -C "../$target" &&
  cd "../$target" && unset COMPOSE_PROJECT_NAME &&
  sed -i "s/^COMPOSE_PROJECT_NAME=.*/COMPOSE_PROJECT_NAME=$target/" .env &&
  project=$(./backup.sh project-name) && ./backup.sh restore "$project" "$b"
```

选择空闲回环端口。SQLite 执行 `export COMPOSE_FILE=compose.yaml:compose.override.yaml`，PostgreSQL 使用上节本机清单及 profile。执行 `dc up -d`，核对就绪、登录、已知卡组和资产。重新开放前重放快照后独立记录的删除和撤销抑制操作。切换期间保持源端停机。恢复会拒绝已有目标卷；中途失败后换用另一个新项目名重试。

## 升级与回滚

1. 记录当前服务端标签和不可变镜像摘要，保留旧镜像。单独安排 Caddy 或 PostgreSQL 更新。记下一个已有卡组的 ID，把有效的工作区请求头（`Authorization: Bearer …`）存入安装目录外权限为 0600 的文件，用于内部验证。暂停本机写入者和后台任务。在正确的生产项目、清单及数据库 profile 下执行以下命令。每次升级选择新的备份目录。等待全部容器正常退出后再取快照，直至选定版本通过验证才恢复客户端访问。

```sh
workspace_header=/secure/workspace-header
live_files=${COMPOSE_FILE:-compose.yaml:compose.override.yaml}
b=/secure/backups/memoswish-before-upgrade
project=$(./backup.sh project-name) && dc down && ./backup.sh backup "$project" "$b" && (cd "$b" && sha256sum -c SHA256SUMS)
```

2. 确认校验成功后，在 `.env` 修改 `MEMOSWISH_VERSION`，可用 `TAG@sha256:DIGEST` 固定发行摘要。
3. 下面的命令为公网部署追加维护清单，保留原域名、网络命名空间和认证配置。维护期间 HTTP 仅返回 503，HTTPS 没有监听者。本机部署使用不发布端口的基础清单。沿用原来的 `dc` 函数及 PG profile。

```sh
case ":$live_files:" in
    *:public.yaml:*) export COMPOSE_FILE="$live_files:maintenance.yaml" ;;
    *:postgres.yaml:*) export COMPOSE_FILE=compose.yaml:postgres.yaml ;;
    *) export COMPOSE_FILE=compose.yaml ;;
esac
dc pull memoswishd
dc up -d
dc exec -T memoswishd curl --noproxy '*' --retry 15 --retry-connrefused --retry-delay 1 -fsS http://127.0.0.1:8788/readyz
dc exec -T memoswishd curl --noproxy '*' -fsS -H @- -H 'X-Real-IP: 127.0.0.1' http://127.0.0.1:8787/v1/decks < "$workspace_header"
```

4. 核对返回的卡组列表含原 ID，检查日志和已有资产。**决定采用新版后**，在维护配置下运行 `dc down`，再执行 `export COMPOSE_FILE="$live_files"` 和 `dc up -d` 开放写入。开放后如需再次回退，须另行保全已确认的新写入。
5. **验证失败**时保持入口关闭，执行 `dc down`。按上节恢复流程，将 `b` 指向本次升级快照，选择新的目标项目，校验并恢复。在恢复目录将 `MEMOSWISH_VERSION` 固定为原标签及摘要。保持源项目停机，在恢复项目重复第 3 步的私有验证，核对原卡组并重放适用的删除或撤销记录。确认使用恢复版本后，在该项目按第 4 步开放原公网入口。

## 排障

| 现象 | 检查 |
| --- | --- |
| 无法连接或始终未就绪 | 执行 `dc ps`、`dc logs --tail=80 memoswishd` 和容器内就绪探针，核对磁盘空间、卷权限和项目名。UID 10001 须能进入挂载的 `config/` 并读取模板；`.env` 单独保持私有。 |
| 引导失败 | 停止占用同一数据卷的 daemon。使用有效邮箱和单行强密码。若之前已注册成功，用原账户登录。 |
| HTTPS 失败或返回 502 | 检查 `dc logs --tail=80 caddy`、公网 A/AAAA、端口转发和 daemon 就绪状态。升级时保留证书卷。 |
| 公网注册返回 403 | 注册已按配置关闭，使用私有引导创建的账户登录。 |
| 仅电脑本机能连接 | 模拟器和 USB 手机使用上表地址，远程手机使用公网 HTTPS 地址。 |

用 `dc logs -f memoswishd` 查看实时日志，按容器引擎设置日志保留策略。安装目录、数据卷和备份包含密钥，对外提供诊断信息前须脱敏。
