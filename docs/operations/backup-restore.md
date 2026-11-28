# 安装级备份与恢复

整机备份含账户凭据、媒体、学习记录、配置和密钥。停掉所有写入者，使用可信的原安装和受控目录保存备份，只在隔离环境恢复。校验摘要可发现损坏；备份来源和保密性需要另行保证。

## SQLite 支持条件

- Linux 本地文件系统，Node、sqlite3、util-linux flock、GNU mv，以及原安装的 memoswishd 二进制。仓库脚本与 SQLite 迁移文件须来自配套发行源码。`sqlite3` 必须支持 `VACUUM INTO`，即 SQLite 3.27 及以后。
- 使用默认 `<data_dir>/learntok.db` 与 `<data_dir>/assets`，配置中省略 `database_url`。外部 SQLite 路径、显式数据库 URL、S3、网络文件系统须另行设计恢复边界。
- 所有服务、MCP stdio 和写入 CLI 在启动前原生取得同一个数据目录的排他 flock，直至进程退出；后台维护也在持锁期间执行。备份期间停止这些进程，等待 HTTP 与 PUT 排空，保持配置及运行环境冻结。目录不得被替换或重命名。flock 是协作锁，外部 SQL/文件工具或使用其他数据目录的进程仍须由操作员停写。
- 二进制和完整 SQLx 迁移历史必须匹配。恢复工具拒绝其他二进制摘要、应用版本、缺失/未知/dirty 迁移及迁移校验和差异。跨发行版升级先用原二进制恢复，再按经过验证的升级路径迁移。
- 所有备份输入必须可信且保持只读。脚本校验损坏与遗漏，SHA256SUMS 的真实性由外部加密/签名系统保障。符号链接、硬链接、FIFO/设备及含控制字符或反斜线的文件名会被拒绝。

## 建立受支持的启动入口

memoswishd 默认/显式 serve、mcp-stdio、seed 和 token create 均在迁移、密钥生成、资产或清理之前原生取得数据目录排他锁。无需外层 flock 包装；旧的外层共享 flock 会与原生排他锁冲突，应从启动配置移除。所有写入者使用同一目录，目录不得在运行中替换或重命名。示例按安装实际位置替换：

```bash
install -d -m 700 /srv/memoswish/data
/opt/memoswish/memoswishd --data-dir /srv/memoswish/data \
  --config /etc/memoswish/memoswishd.toml serve
```

systemd 使用该直接命令，保留原有 User、EnvironmentFile、工作目录及停止超时。执行 stop 后确认全部服务、MCP 和 CLI 已退出。备份锁、恢复源 data 目录锁与写入者锁均为同一排他 flock；冲突立即失败，不等待。snapshot-config 是不连接数据库、不生成密钥的只读配置封装，因此可由已经持锁的备份进程调用。恢复到已存在的目标仍会失败。应用日志中的 memoswishd stopped 表示正常排空；异常退出后也须确认全部写入者已消失。

## 生成备份

下面的命令须在与原进程相同的工作目录、TOML 和环境覆盖下运行。服务管理器注入的密钥必须由同一秘密管理机制注入备份命令，不能用脱敏 `memoswishd config` 代替。目标父目录必须存在，目标目录必须尚不存在，并位于数据目录之外。

```bash
umask 077
scripts/backup-embedded /srv/memoswish/data /secure/backups/memoswish-2026-11-07 \
  --memoswishd /opt/memoswish/memoswishd \
  --config /etc/memoswish/memoswishd.toml
(cd /secure/backups/memoswish-2026-11-07 && sha256sum --check --strict SHA256SUMS)
```

脚本持目录排他锁贯穿整个操作。活跃服务持排他锁时直接失败。数据库由 `VACUUM INTO` 生成一致快照，复制整个本地数据树并排除源数据库及 WAL/SHM/journal，保留 SQL 内所有租户、学习、jobs、擦除任务及屏障。普通文件与目录限制权限并同步到磁盘，私有 sibling staging 完整验证后才发布新备份目录。

最小 CLI `snapshot-config --output NEW_FILE` 只供快照工具使用，不构建 AppState。它保存有效 TOML，包括环境覆盖、JWT、OIDC 加密密钥、提供者私钥和其他配置内凭据。缺 JWT 时不会生成新密钥。数据库存在 OIDC 凭据、待撤销凭据或在途登录时，工具要求原 OIDC 加密配置。配置中保存的数据目录归一化为 `data`，恢复启动时必须显式覆盖为新绝对目录。

备份目录包括 `data/`、`learntokd.toml`、`manifest.json` 和 `SHA256SUMS`。manifest 记录格式版本、二进制摘要、应用版本、创建时间及完整 SQLx 迁移历史。TTS 可执行程序、模型、CA、服务 unit、秘密管理器及系统级外部文件须由操作员另行备份，保持对应路径或在隔离恢复阶段重新配置。

备份目录含明文密钥，须落在加密卷或受限临时目录，完成后交给既有加密备份系统。需要单文件传输时可先用 `tar`/`zstd` 打包，再交由组织已部署的加密工具加密，解密和提取只在可信隔离目录内进行。外层签名/认证加密、密钥托管、离线副本、访问审计、保留期与删除策略由运维负责。禁止把备份或其秘密内容提交 Git、上传公共制品或打印到日志。

## 恢复到全新目录

使用原二进制和配套脚本，恢复目标尚不存在。恢复命令清除自身验证子进程的 `MEMOSWISH_*`/`DATABASE_URL` 覆盖，按快照配置校验密钥，避免当前开发环境替换恢复配置。

```bash
scripts/restore-embedded /secure/backups/memoswish-2026-11-07 /srv/memoswish-restored \
  --memoswishd /opt/memoswish/memoswishd
(cd /srv/memoswish-restored && sha256sum --check --strict SHA256SUMS)
```

恢复仅发布目录。首次启动前保持网络隔离，对照下节处理删除与撤销记录，核对外部 TTS/证书文件、提供者和运行环境。启动时使用快照 TOML、显式数据目录和经过核对的环境，防止旧服务变量覆盖密钥或指向其他数据库。

```bash
/opt/memoswish/memoswishd --data-dir /srv/memoswish-restored/data \
  --config /srv/memoswish-restored/learntokd.toml --bind 127.0.0.1:8787 serve
```

验收密码登录、原有效 Token、租户隔离、媒体字节、学习反馈去重与投影，检查 pending 清理任务继续执行、墓碑仍拒绝复活。校验失败时源和既有目标保留，新目录不启动。正常失败会清理本次 staging 和目标预留目录；SIGKILL/断电可遗留 `.memoswish-recovery-*` 或 `<目标>.lock`，确认本次进程已退出后再由操作员检查并移除。发布后的父目录同步若发生 I/O 错误，目标可能已经存在，保持隔离并完整校验后处理，不覆盖重试。

## 擦除、撤销与旧恢复点

部署的分类保留期限、最小删除/用途撤回抑制记录和隔离恢复验收见[隐私保留政策](../privacy/retention-policy.md)。运营方从[隐私合同入口](../privacy/README.md)填写本部署政策，核对接收方及备份期限后再用于对外告知。

快照中的永久租户/用户墓碑、身份解绑屏障、认证世代和清理任务随 SQL 整体恢复。启动清理按完整租户前缀移除晚到资产，任务在已有状态机上重试，冷备份 不另设租约或排空时间常量。

快照之后发生的删除、账号关闭、解绑、密钥撤销或会话撤销不会出现在旧快照中。操作员须从独立保留的删除/撤销记录中核对并在隔离恢复环境重新执行相应受支持操作，再开放网络。没有这份记录时保持隔离，禁止将旧备份直接作为可服务实例。

## OSS PostgreSQL 自托管

支持单一专用 PostgreSQL 数据库和本地对象存储。所有 memoswishd 写入者使用同一 data_dir；外部 SQL/资产写入者和配置变更也必须在整个备份窗口停写。目录锁不能约束另一台机器或使用其他目录连接同一数据库的进程。即使 pg_dump 有一致 SQL 快照，完整安装边界仍要求冷停写。

安装 Node、util-linux flock、GNU mv、psql、pg_dump 和 pg_restore。客户端、源库、目标库必须为同一受支持主版本；工具拒绝主版本不符、应用版本/二进制摘要不符、缺失密钥或完整 SQLx 迁移历史不符。只支持原始发行二进制恢复；全局角色、授权、表空间和外部程序/模型仍由审阅过的基础设施配置重建。[PostgreSQL pg_dump 范围](https://www.postgresql.org/docs/18/app-pgdump.html)

工具对 PostgreSQL 使用同一入口，以 --database-url 选择 PG profile。连接 URL 应使用本机 peer 认证或 PGPASSFILE，避免在命令行包含密码。所有写入者退出后运行：

```bash
scripts/backup-embedded /srv/memoswish/data /secure/backups/memoswish-pg-new \
  --memoswishd /opt/memoswish/memoswishd --config /etc/memoswish/memoswishd.toml \
  --database-url postgres:///memoswish
```

备份含 database.dump（pg_dump --format=custom --no-owner --no-acl）、完整 data 本地对象存储与密钥文件、含环境有效值和原始密钥的 learntokd.toml、应用/PG 主版本、SQLx 迁移历史、OIDC 密钥需求的 manifest.json，以及完整文件集合 SHA256SUMS。原 JWT 密钥不存在时不会生成替代品；持久凭据或待撤销任务要求保存完整 OIDC 配置与原加密密钥。备份权限为目录 0700、普通文件 0600，须交加密备份系统保存。摘要不能代替备份来源认证。

操作员先建立隔离的全新空数据库，例如从 template0 创建，重新建立受审阅的角色前提，然后指定从未存在的新安装目录：

```bash
createdb --template=template0 memoswish_restore
scripts/restore-embedded /secure/backups/memoswish-pg-new /srv/memoswish-isolated-new \
  --memoswishd /opt/memoswish/memoswishd \
  --database-url postgres:///memoswish_restore
```

恢复先验证文件类型/完整清单、摘要、应用/模式/PG 版本及原密钥，再检查目标数据库没有用户表、函数、类型、额外 schema 或扩展（默认 plpgsql 除外）。使用 pg_restore --single-transaction --exit-on-error --no-owner --no-acl，随后核对恢复后的完整 SQLx 历史与 OIDC 持久状态，私有 staging 配置只重绑目标 database_url，发布之前重新封装校验和。源备份保持不变，不自动启动服务。[PostgreSQL pg_restore](https://www.postgresql.org/docs/18/app-pgrestore.html)

PG 数据库和文件系统没有跨资源原子提交。SQL 恢复失败会单事务回滚；若 SQL 成功后文件验证、发布或进程故障，则数据库可能已有恢复数据，但安装目录不会以成功发布。保持目标隔离，核对并由操作员丢弃本次专用目标数据库/半成品，重新建立全新目标重试，工具不自动删除数据库或覆盖已有表。只有完成文件发布和全部登录/媒体/学习/墓碑/清理验收，并核对快照后擦除/撤销后才能开放服务。
