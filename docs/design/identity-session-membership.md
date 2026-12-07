# 身份、会话与当前成员模型

## 当前流程

单用户无 Bearer 时认证成本地 owner。多租户 App 兼容入口使用 JWT 或 `ltk_` API Token，新会话端点使用 `lts_at_` opaque access，MCP OAuth 使用独立的 `lto_at_` 令牌。MCP OAuth 与 OIDC 分别由独立的 `mcp-oauth`、`oidc` 特性提供，默认构建包含两者，运行配置均默认关闭。付费配额由 `commercial-quota` 独立选择，弃用的 `commercial-saas` 别名保留原有认证、付费策略及存储能力。工作区 JWT 验证 profile 及双世代后，从同一成员关系取得当前角色，API Token 与 OAuth 凭据绑定签发时的双世代，权限与当前角色相交。账户 JWT 只用于账户路由，不能进入工作区/MCP 准入。MCP delegated token 还受 grant/scope/audience 约束。

浏览器 OIDC 经过 start、上游 callback、一次性 PKCE handoff、complete。显式关联在 start 校验无限制 App JWT，并按该 JWT 摘要确认五分钟内的交互认证；callback 只暂存待关联数据。complete 验证原 App JWT 的摘要、目标租户/用户、认证世代及 PKCE 绑定，attempt 期限持久化为 start TTL 与原交互认证期限的较小值；完成持锁后按数据库时钟重新核对，窗口到期后不能完成。native exchange 共用规范身份解析和完成入口。provider ID 只是配置入口，issuer/subject 才是规范身份。普通 OIDC 使用 jsonwebtoken 的 AWS-LC 后端验证 RS256/ES256；网络、密钥轮换、受信 audience 和 nonce 仍由登录服务核验。

解析和解绑使用数据库 `oauth_registry` 注册锁。attempt 有序列、阶段、过期时间及规范身份绑定。兼容 complete 本地准备 JWT，opaque complete 准备会话凭据后进入同一注册锁保护的事务，核对 phase=2、身份归属、解绑序列、认证世代及有效期，原子应用暂存关联、消费 attempt 和登记最近认证摘要；opaque 路径还在同事务创建账户会话及凭据对，提交后返回凭据。已消费到内存的 handoff 仍受完成事务检查。

解绑在事务中要求当前 JWT 的最近认证，禁止删除无密码账户最后一个可用登录方式。备用身份按当前 provider/issuer/client 映射和撤销状态计数，历史缺 client_id 的身份需重新交互认证。解绑清理规范身份全部别名的已解析 attempt/handoff 并写摘要序列屏障。早于屏障的匿名 callback、延迟关联和 handoff 不能完成，新认证可重新关联。普通解绑保留已发行 JWT，Apple 安全通知提升全局账户 generation 并跨全部成员关系撤销凭据，普通移除成员保留账户世代。Apple 上游解绑撤销使用持久 job，202 表示本地完成且外部撤销待重试，204 表示清理完成。

App 每次系统浏览器认证使用独立 state/verifier、S256、精确 callback 验证。取消/切服递增世代，complete 前后检查，旧响应失效。Session 整体放安全存储，迁移先写入并读回再删 preferences 旧副本，会话持久化串行。App 通过 opaque 端点轮换和撤销会话族。旧 JWT 兼容入口在配置的截止时间前仍可续发符合条件的 JWT。参见[会话迁移与密钥操作](../operations/session-keys.md)。

App 的 API 和资产请求携带凭据时，远程地址必须使用 HTTPS。本机、私有地址、链路本地地址、共享地址段和 `*.local` 沿用地址分类器的 HTTP 例外。恢复远程 HTTP 会话时清除当前凭据并提示重新连接，快照与队列仍属于原地址。匿名发现及免登请求可继续使用显式远程 HTTP。[客户端传输回归](../../apps/mobile/test/data/credential_transport_test.dart)

本机私有存储由不可变 `AccountScope` 绑定 canonical server/tenant/user；令牌、角色和显示名不参与 namespace。refresh 保留范围，但创建新世代句柄。切换先关闭旧世代准入并等待排空，持久化成功且操作仍有效才安装新 Session。

代理可在共享域名下挂载安装路径。OAuth 发现地址及反向代理配置见[自托管指南](../operations/self-hosted.md#与已有站点共用域名)。
