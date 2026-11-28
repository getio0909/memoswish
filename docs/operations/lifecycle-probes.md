# 角色生命周期、探针与密钥文件

## 配置与秘密注入

默认配置 → TOML → 已登记环境别名 → CLI，主数据库别名 `MEMOSWISH_DATABASE_URL` 优先于 `DATABASE_URL`。未知 TOML 字段、未知产品环境名、非 Unicode 产品环境值和最终组合非法均失败。测试、工具和客户端变量采用代码中的独立消费清单，不能覆盖 daemon 字段。配置、feed、引擎及密钥的只读预检先于安装锁、建库、迁移和 provider 联系。业务角色的业务/探针监听器若有可静态判定的同端口地址重叠，也在预检拒绝；端口 0 允许分别分配临时端口，其他进程占用与 DNS 可达性仍属于运行故障。

自动管理的 `<data_dir>/jwt_secret` 必须为可读普通文件、仅所有者可访问、有效 UTF-8 且去除首尾空白后至少 32 字节。读取失败、目录、socket、FIFO、符号链接（含悬空链接）均失败，保留原路径和身份。旧密钥不因启动失败重新生成。确认不存在才创建私有 staging，完整写入、同步后以不覆盖方式发布，再同步父目录。目录必须受运营方信任；同一 UID 的主动恶意写入不属于文件权限隔离边界。崩溃可能留下 `.learntok-key-*` 私有 staging，只能在确认无创建者且核对来源后人工清理，禁止按名称通配删除。

非 Unix 平台拒绝自动管理密钥及无法证明私有权限的离线文件输出；可从受保护 TOML 或环境明确注入 `jwt_secret`。显式 `--config` / `MEMOSWISH_CONFIG` 支持 Kubernetes projected Secret 的链接布局；受控配置路径与自动管理 key 路径是两个不同的信任边界。运营方负责配置文件、挂载及父目录权限。`rotate-keys` 和 `snapshot-config` 的含密钥输出采用相同私有、不覆盖发布，不覆盖原配置，保留旧 keyring 与绝对截止。原始输出仅进入指定文件，不能收集到普通日志。

```toml
# 仅为非敏感部署片段；身份凭据应来自 Secret 挂载的 TOML。
health_bind = "127.0.0.1:8788"

[object_store]
put_shutdown_timeout_secs = 65
```

## 探针语义

所有角色启动独立的内部监听器。默认 `health_bind = "127.0.0.1:0"` 使用回环随机端口，实际地址写入启动日志。生产部署应显式设置固定端口，供本机探针和监控访问，也可用 `MEMOSWISH_HEALTH_BIND` 覆盖。API/all_in_one 业务端口保留相同探针。内部监听器提供[完整指标](metrics.md)，必须保持私有。

| 路径 | 成功条件 | 失败响应 |
| --- | --- | --- |
| `/healthz` | listener 存活，保持 `ok` 兼容 | 连接已停止时不可达 |
| `/livez` | starting/running/draining | terminal failure/stopped 返回 503 |
| `/startupz` | 初始化成功；migrator 已进入可执行维护阶段 | starting/failure/stopped 返回 503 |
| `/readyz` | running 且本角色必要依赖检查成功 | draining、busy、依赖不可用或超时返回固定 503 原因码 |

readiness 只读固定 DB 键，不根据租户是否存在判定健康。horizontal 检查共享存储的 bootstrap marker；migrator 尚未发布 marker 时允许继续维护。Redis 探针键在每个 Health 实例内固定并随克隆共享，各副本分别计额，不消耗用户额度，沿用既有 TTL。成功脚本返回的探针额度耗尽仍表示 Redis 可用，因此连续探测不会因共享 quota 摘除健康副本；真实故障及超时遵循已配置的路由类别 fail-open/closed。可选 AI/TTS provider 不参与角色 readiness，失败仍走既有业务错误。探针仅允许一个依赖采样在途，整次采样复用 admission.timeout_ms；不会返回 URL、凭据、数据库原始错误或租户内容。连接任务有容量上限，关闭时受到同一 deadline 约束。

migrator 的 readiness 表示可以继续本次维护，不表示迁移和 bootstrap 已完成；Job 成功以退出码 0 为准。SIGTERM 可在初始化阶段请求取消；重试仍必须通过 SQLx 严格迁移历史校验，不能跳过 dirty/未知历史。

Kubernetes 的 HTTP 探针经 Pod IP 访问容器时，可在以下片段启用 `0.0.0.0:8788`。该端口同时提供完整指标。用支持的 NetworkPolicy 限制 Pod 间入站，并通过节点防火墙或等效控制限制节点访问，仅允许 kubelet 探针及受信任的指标采集器连接。禁止通过公网 Service、Ingress 或宿主端口发布 8788。

```yaml
# 片段适用于每个长期运行角色，须配套上述私有网络限制。
terminationGracePeriodSeconds: 75
containers:
  - name: memoswishd
    env:
      - name: MEMOSWISH_HEALTH_BIND
        value: "0.0.0.0:8788"
    ports:
      - name: health
        containerPort: 8788
    startupProbe:
      httpGet: {path: /startupz, port: health}
      periodSeconds: 2
      failureThreshold: 60
    readinessProbe:
      httpGet: {path: /readyz, port: health}
      periodSeconds: 5
      timeoutSeconds: 2
    livenessProbe:
      httpGet: {path: /livez, port: health}
      periodSeconds: 10
      timeoutSeconds: 2
```

上述宽限 75 秒覆盖默认关闭预算 65 秒及退出开销；调整配置时同步调整部署宽限。Kubernetes Job 的 migrator 不应以 readiness 代替退出状态，也不要因为初始化尚未完成而过早进行 liveness 重启。

## 关闭、恢复与共享身份升级

第一次关闭记录 monotonic deadline，来源仍为 `object_store.put_shutdown_timeout_secs`。HTTP/stdio、发现调度、应用操作、密码计算池及 PUT 共用剩余预算；重复信号和宿主取消等待不会获得新预算。关闭后 readiness 立即失败，并拒绝新业务、新任务登记及新密码计算。已接收的密码排队者继续执行，真实 Argon2 计算即使调用方已取消也持有容量直到结束；宿主预算耗尽只结束等待，不能中断 blocking 计算。已经登记的任务继续保有 heartbeat、fence、发布/补偿和 SQL durable pending 责任；耗尽预算不会把 pending 标成 complete。HTTP 期限后取消并等待实际连接任务，库宿主仍须保持 Tokio 运行时以便尚有持久责任的后台工作收尾；CLI 退出后由重启恢复。embedded 安装锁持续到进程退出，shutdown/Drop 不释放。

密码 workers/queue、来源及账户准入额度不参与 readiness；认证过载不触发健康副本摘除。独立 health-only listener 不经过业务认证或管理台 CSP 中间件，也不提供管理台资源。

共享配置的 v1 marker 保留原字节；v2 admission marker 另外绑定 v1 指纹及 `mcp.rate_limit_burst/per_sec`。已有 v1 安装升级前先排空旧 writer，再用默认 MCP 额度运行匹配版本 migrator，创建 v2 marker。v1 未记录自定义额度时无法证明其身份，因此拒绝非默认值升级。后续每个运行角色均要求匹配 v2 marker。

共享部署当前无法原地轮换 keyring。永久部署 marker 绑定了共享 JWT 和 OIDC 加密密钥配置。即使同时更新所有副本的密钥，运行角色与 migrator 启动时仍会因配置与 marker 不符而失败。遇到这类冲突时，保留永久 marker 并恢复与之匹配的共享配置。

旧安装只留下 v1 config 而没有 completion/admission 时也受默认额度升级限制，拒绝发生在任何对象发布前。全新安装允许自定义额度。首次 migrator 在确认所有 marker 均不存在后，先条件创建 `shared/deployment-v2.origin.sha256`，固定包含 v1 配置及 MCP 额度的摘要，再按 config → admission → 共享资源 → completion 顺序发布。初始化取消后保留该文件，由同配置 migrator 重启续做，不能删除或替换。旧安装不会补造来源。无来源但已有匹配 admission marker 的安装继续可用。

复用依据：[Tokio shutdown](https://tokio.rs/tokio/topics/shutdown)、[hyper-util 固定版本](https://github.com/hyperium/hyper-util/tree/v0.1.21)、[rustix 固定版本](https://github.com/bytecodealliance/rustix/tree/v1.1.6)、[Kubernetes probe 说明](https://kubernetes.io/docs/concepts/workloads/pods/probes/)。
