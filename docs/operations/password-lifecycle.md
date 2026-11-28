# 密码验证、恢复与部署过渡

## 配置与升级

单用户无需邮件。OIDC-only 明确设置 `password_profile="disabled"`、`registration_open=false`，原口令留存但入口关闭；这是运营者主动选择。旧密码部署缺省 `legacy`，保留原登录/注册并打印过渡提醒，绝不因升级后没有 SMTP 静默禁用登录。先停止写入者、冷备份、执行规范迁移，再重新启动。旧密码、账户 ID、成员、既有安全世代保持；旧地址不推断本地验证。

多租户启用邮件生命周期：配置 SMTP 并确认提供者支持隐式 TLS（通常 465），设置 `password_profile="enabled"`。`registration_open` 独立控制新注册，不影响已有密码登录/验证/恢复。验证前登录仍可用。没有可访问邮箱的旧账户先做本地恢复，不能用猜测的旧地址或 OIDC claim 代替本地证明。

```toml
mode = "multi_tenant"
password_profile = "enabled"
registration_open = false

[smtp]
host = "smtp.example.invalid"
port = 465
from = "Memoswish <accounts@example.invalid>"
max_in_flight = 4
timeout_secs = 15
```

横向部署必须协调所有副本使用一致的 password profile 与 SMTP 配置。集成沿用 角色生命周期 的永久身份规则，保留 v1/v2 字节，新增 v3 password-origin/password 摘要绑定这些字段；凭据只参与内存中的哈希计算，不作为 marker 明文或诊断输出。旧安装须由 migrator 以 legacy profile 和默认空 SMTP 显式升级；全新安装可通过 password-origin 保留自定义配置并恢复中断的引导。运行角色只验证，不补写或删除 marker。该兼容策略不提供既有永久配置的在线修改入口，详情见[部署设计](../design/cluster-deployment.md)。

真实用户名/密码通过受保护配置或 `MEMOSWISH_SMTP_USERNAME` / `MEMOSWISH_SMTP_PASSWORD` 注入。另有 HOST/FROM 环境覆盖和 `MEMOSWISH_PASSWORD_PROFILE`；不把凭据放 URL、命令参数、日志或问题报告。主机名/证书必须验证；没有开发明文降级配置。配置打印、Debug、错误链与 HTTP 错误不输出 SMTP 秘密。

在 App 登录页或账户页打开“密码与邮箱验证”：输入原密码，发送验证邮件，再输入一次性码验证。重发替换旧码；码在锁后数据库观察时到期即失效。忘记密码先申请恢复，再输入恢复邮件中的码和新密码。申请始终返回同一确认，不能据此判断账户存在或邮件已送达。未收到邮件可明确重发，旧码可能失效。重置/改密成功后正常登录，原 App/API Token/OAuth grant 全部访问失效；验证本身不撤销访问。

## 受控本地运维修复

只允许能控制安装目录与数据库的操作员，在确认账户归属后对明确全局 user ID 操作。不得根据别人自报邮箱直接重置，也不能提供远程“管理员代重置”服务。停止所有 API/worker/maintenance 写入者，冷备份。embedded 入口必须取得既有数据目录排他锁；horizontal 必须先按隔离维护流程停止全部副本，使用已验证的 embedded 维护配置指向同一数据库，数据库连接仍受部署访问控制。不能以切换 profile 绕过任何仍在运行的写入者。

将新口令存入仅操作员可读的受保护临时输入文件或密码管理器管道，不在 shell 历史/参数/环境中写明文。下面命令的输入路径仅为示意，执行前以本机真实受保护文件替换：

```bash
memoswishd --config /secure/memoswish.toml password-recover --user-id EXPLICIT_GLOBAL_USER_ID < /secure/new-password-input
```

输入为 UTF-8，最多一个结尾换行；不回显密码，不生成并打印临时口令。入口不迁移、不开 HTTP、不跑后台恢复。失败不报告成功。成功推进版本和安全世代，撤销全部访问并清除邮箱验证；操作员安全删除输入副本，账户持有人登录后重新证明目标邮箱。保留不含秘密的账户 ID、操作时间、安全转换世代和恢复记录。目录锁不能代替横向集群的全副本停止证明。

## 旧快照与恢复抑制

恢复安装始终隔离。独立恢复日志必须覆盖快照之后的密码安全转换。为每个受影响账户提供 `password_security` 抑制，`minimum_generation` 必须严格高于该账户日志覆盖范围内最后签发世代，而不是从旧快照猜测。例如：

```json
{"sequence":1,"action":{"kind":"password_security","user_id":"EXPLICIT_GLOBAL_USER_ID","minimum_generation":9}}
```

此条目放入既有 [有序抑制批次](backup-restore.md) 并按快照 SHA-256 和连续序列覆盖验证。重放将账户世代提升到至少提供值、清除快照口令/邮箱验证/挑战/近期认证并撤销旧 App/API/OAuth；幂等重放不降低世代。随后通过受控本地入口设置新密码并重新验证邮箱，不能自动恢复旧口令。
