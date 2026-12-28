# HTTP 端点参考

<!-- 由 scripts/gen-references 生成，禁止手改。 -->

由服务端代码离线生成。运行 `scripts/gen-references --write` 更新，`scripts/gen-references --check` 只检查漂移。生成机制见 [说明](README.md)。

路径、方法和 handler 从 Rust 路由表达式提取，运行条件取自注册函数旁的元数据。

GET 包含 Axum 自动提供的 HEAD。通配兜底也列入清单。注册不代表调用一定成功，例如关闭动态注册后 `/oauth/register` 仍注册，具体响应由 handler 决定。

认证与错误行为见 [协议](../protocol.md)、[MCP](../mcp.md)，行为测试见 [REST](../../server/crates/memoswishd/src/tests.rs)、[OAuth](../../server/crates/memoswishd/src/oauth_tests.rs)、[OIDC](../../server/crates/memoswishd/src/oidc_tests.rs) 和[MCP HTTP](../../server/crates/memoswish-mcp/src/http.rs)。

| 方法 | 路径 | Handler | 注册条件 | 来源 |
| --- | --- | --- | --- | --- |
| GET | `/` | `home` | 所有构建 | [源码](../../server/crates/memoswishd/src/web.rs) |
| HEAD | `/` | `home（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/web.rs) |
| GET | `/.well-known/oauth-authorization-server` | `server_metadata` | # [cfg (feature = "mcp-oauth")]，feature mcp-oauth，mode = multi_tenant，oauth.enabled = true，mcp.http_enabled = true | [源码](../../server/crates/memoswishd/src/oauth.rs) |
| HEAD | `/.well-known/oauth-authorization-server` | `server_metadata（GET 自动提供）` | # [cfg (feature = "mcp-oauth")]，feature mcp-oauth，mode = multi_tenant，oauth.enabled = true，mcp.http_enabled = true | [源码](../../server/crates/memoswishd/src/oauth.rs) |
| GET | `/.well-known/oauth-protected-resource` | `resource_metadata` | # [cfg (feature = "mcp-oauth")]，feature mcp-oauth，mode = multi_tenant，oauth.enabled = true，mcp.http_enabled = true | [源码](../../server/crates/memoswishd/src/oauth.rs) |
| HEAD | `/.well-known/oauth-protected-resource` | `resource_metadata（GET 自动提供）` | # [cfg (feature = "mcp-oauth")]，feature mcp-oauth，mode = multi_tenant，oauth.enabled = true，mcp.http_enabled = true | [源码](../../server/crates/memoswishd/src/oauth.rs) |
| GET | `/.well-known/oauth-protected-resource/mcp` | `resource_metadata` | # [cfg (feature = "mcp-oauth")]，feature mcp-oauth，mode = multi_tenant，oauth.enabled = true，mcp.http_enabled = true | [源码](../../server/crates/memoswishd/src/oauth.rs) |
| HEAD | `/.well-known/oauth-protected-resource/mcp` | `resource_metadata（GET 自动提供）` | # [cfg (feature = "mcp-oauth")]，feature mcp-oauth，mode = multi_tenant，oauth.enabled = true，mcp.http_enabled = true | [源码](../../server/crates/memoswishd/src/oauth.rs) |
| GET | `/admin` | `&#124; &#124; async { Html (include_str ! (concat ! (env ! ("OUT_DIR") , "/admin.html"))) }` | 所有构建 | [源码](../../server/crates/memoswishd/src/admin.rs) |
| HEAD | `/admin` | `&#124; &#124; async { Html (include_str ! (concat ! (env ! ("OUT_DIR") , "/admin.html"))) }（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/admin.rs) |
| GET | `/admin/script.js` | `&#124; &#124; async { ([(header :: CONTENT_TYPE , "text/javascript; charset=utf-8")] , include_str ! ("admin.js")) }` | 所有构建 | [源码](../../server/crates/memoswishd/src/admin.rs) |
| HEAD | `/admin/script.js` | `&#124; &#124; async { ([(header :: CONTENT_TYPE , "text/javascript; charset=utf-8")] , include_str ! ("admin.js")) }（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/admin.rs) |
| GET | `/admin/style.css` | `&#124; &#124; async { ([(header :: CONTENT_TYPE , "text/css; charset=utf-8")] , include_str ! ("admin.css")) }` | 所有构建 | [源码](../../server/crates/memoswishd/src/admin.rs) |
| HEAD | `/admin/style.css` | `&#124; &#124; async { ([(header :: CONTENT_TYPE , "text/css; charset=utf-8")] , include_str ! ("admin.css")) }（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/admin.rs) |
| GET | `/admin/{*rest}` | `&#124; &#124; async { axum :: http :: StatusCode :: NOT_FOUND }` | 所有构建 | [源码](../../server/crates/memoswishd/src/admin.rs) |
| HEAD | `/admin/{*rest}` | `&#124; &#124; async { axum :: http :: StatusCode :: NOT_FOUND }（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/admin.rs) |
| GET | `/assets/{*key}` | `asset` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| HEAD | `/assets/{*key}` | `asset（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| GET | `/c/{id}` | `share` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| HEAD | `/c/{id}` | `share（GET 自动提供）` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| GET | `/community/confirm.js` | `confirm_script` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| HEAD | `/community/confirm.js` | `confirm_script（GET 自动提供）` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| GET | `/community/confirm/{id}` | `confirm` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| HEAD | `/community/confirm/{id}` | `confirm（GET 自动提供）` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| GET | `/healthz` | `&#124; &#124; async { "ok" }` | 所有构建 | [源码](../../server/crates/memoswishd/src/health.rs) |
| HEAD | `/healthz` | `&#124; &#124; async { "ok" }（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/health.rs) |
| GET | `/legal/acceptable-use` | `acceptable_use` | 所有构建 | [源码](../../server/crates/memoswishd/src/legal.rs) |
| HEAD | `/legal/acceptable-use` | `acceptable_use（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/legal.rs) |
| GET | `/legal/policy.json` | `policy_metadata` | 所有构建 | [源码](../../server/crates/memoswishd/src/legal.rs) |
| HEAD | `/legal/policy.json` | `policy_metadata（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/legal.rs) |
| GET | `/legal/privacy` | `privacy` | 所有构建 | [源码](../../server/crates/memoswishd/src/legal.rs) |
| HEAD | `/legal/privacy` | `privacy（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/legal.rs) |
| GET | `/legal/style.css` | `style` | 所有构建 | [源码](../../server/crates/memoswishd/src/legal.rs) |
| HEAD | `/legal/style.css` | `style（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/legal.rs) |
| GET | `/legal/terms` | `terms` | 所有构建 | [源码](../../server/crates/memoswishd/src/legal.rs) |
| HEAD | `/legal/terms` | `terms（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/legal.rs) |
| GET | `/livez` | `live` | 所有构建 | [源码](../../server/crates/memoswishd/src/health.rs) |
| HEAD | `/livez` | `live（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/health.rs) |
| DELETE | `/mcp` | `handle` | 所有构建，mcp.http_enabled = true | [源码](../../server/crates/memoswish-mcp/src/http.rs) |
| GET | `/mcp` | `handle` | 所有构建，mcp.http_enabled = true | [源码](../../server/crates/memoswish-mcp/src/http.rs) |
| HEAD | `/mcp` | `handle（GET 自动提供）` | 所有构建，mcp.http_enabled = true | [源码](../../server/crates/memoswish-mcp/src/http.rs) |
| POST | `/mcp` | `handle` | 所有构建，mcp.http_enabled = true | [源码](../../server/crates/memoswish-mcp/src/http.rs) |
| GET | `/metrics` | `full_metrics` | 所有构建 | [源码](../../server/crates/memoswishd/src/health.rs) |
| GET | `/metrics` | `metrics` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| HEAD | `/metrics` | `full_metrics（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/health.rs) |
| HEAD | `/metrics` | `metrics（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| GET | `/oauth/authorize` | `authorize` | # [cfg (feature = "mcp-oauth")]，feature mcp-oauth，mode = multi_tenant，oauth.enabled = true，mcp.http_enabled = true | [源码](../../server/crates/memoswishd/src/oauth.rs) |
| HEAD | `/oauth/authorize` | `authorize（GET 自动提供）` | # [cfg (feature = "mcp-oauth")]，feature mcp-oauth，mode = multi_tenant，oauth.enabled = true，mcp.http_enabled = true | [源码](../../server/crates/memoswishd/src/oauth.rs) |
| POST | `/oauth/authorize` | `consent` | # [cfg (feature = "mcp-oauth")]，feature mcp-oauth，mode = multi_tenant，oauth.enabled = true，mcp.http_enabled = true | [源码](../../server/crates/memoswishd/src/oauth.rs) |
| POST | `/oauth/login` | `login` | # [cfg (feature = "mcp-oauth")]，feature mcp-oauth，mode = multi_tenant，oauth.enabled = true，mcp.http_enabled = true | [源码](../../server/crates/memoswishd/src/oauth.rs) |
| POST | `/oauth/register` | `register` | # [cfg (feature = "mcp-oauth")]，feature mcp-oauth，mode = multi_tenant，oauth.enabled = true，mcp.http_enabled = true | [源码](../../server/crates/memoswishd/src/oauth.rs) |
| POST | `/oauth/revoke` | `revoke` | # [cfg (feature = "mcp-oauth")]，feature mcp-oauth，mode = multi_tenant，oauth.enabled = true，mcp.http_enabled = true | [源码](../../server/crates/memoswishd/src/oauth.rs) |
| POST | `/oauth/token` | `token` | # [cfg (feature = "mcp-oauth")]，feature mcp-oauth，mode = multi_tenant，oauth.enabled = true，mcp.http_enabled = true | [源码](../../server/crates/memoswishd/src/oauth.rs) |
| GET | `/readyz` | `ready` | 所有构建 | [源码](../../server/crates/memoswishd/src/health.rs) |
| HEAD | `/readyz` | `ready（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/health.rs) |
| GET | `/signup` | `show` | 所有构建 | [源码](../../server/crates/memoswishd/src/signup.rs) |
| HEAD | `/signup` | `show（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/signup.rs) |
| POST | `/signup` | `submit` | 所有构建 | [源码](../../server/crates/memoswishd/src/signup.rs) |
| GET | `/startupz` | `startup` | 所有构建 | [源码](../../server/crates/memoswishd/src/health.rs) |
| HEAD | `/startupz` | `startup（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/health.rs) |
| DELETE | `/v1/account` | `delete_account` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| GET | `/v1/account/access/{kind}` | `list` | 所有构建 | [源码](../../server/crates/memoswishd/src/access.rs) |
| HEAD | `/v1/account/access/{kind}` | `list（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/access.rs) |
| DELETE | `/v1/account/access/{kind}/{id}` | `revoke` | 所有构建 | [源码](../../server/crates/memoswishd/src/access.rs) |
| POST | `/v1/account/close` | `close_account` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| DELETE | `/v1/account/empty` | `account_close_empty` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| GET | `/v1/account/empty/export` | `account_export_empty` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| HEAD | `/v1/account/empty/export` | `account_export_empty（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| GET | `/v1/account/export` | `export_account` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| HEAD | `/v1/account/export` | `export_account（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| GET | `/v1/account/export/full` | `export_personal_account` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| HEAD | `/v1/account/export/full` | `export_personal_account（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| GET | `/v1/account/identities` | `identities` | # [cfg (feature = "oidc")]，feature oidc，mode = multi_tenant，oidc.enabled = true | [源码](../../server/crates/memoswishd/src/oidc.rs) |
| HEAD | `/v1/account/identities` | `identities（GET 自动提供）` | # [cfg (feature = "oidc")]，feature oidc，mode = multi_tenant，oidc.enabled = true | [源码](../../server/crates/memoswishd/src/oidc.rs) |
| DELETE | `/v1/account/identities/{provider}` | `unlink` | # [cfg (feature = "oidc")]，feature oidc，mode = multi_tenant，oidc.enabled = true | [源码](../../server/crates/memoswishd/src/oidc.rs) |
| GET | `/v1/account/lifecycle-policy` | `lifecycle_policy` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| HEAD | `/v1/account/lifecycle-policy` | `lifecycle_policy（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| GET | `/v1/account/memberships` | `memberships` | 所有构建 | [源码](../../server/crates/memoswishd/src/sessions.rs) |
| HEAD | `/v1/account/memberships` | `memberships（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/sessions.rs) |
| GET | `/v1/account/password` | `status` | 所有构建 | [源码](../../server/crates/memoswishd/src/password_routes.rs) |
| HEAD | `/v1/account/password` | `status（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/password_routes.rs) |
| POST | `/v1/account/password` | `change` | 所有构建 | [源码](../../server/crates/memoswishd/src/password_routes.rs) |
| GET | `/v1/account/profile` | `account_profile` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| HEAD | `/v1/account/profile` | `account_profile（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| POST | `/v1/auth/account-sessions` | `account_login` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| POST | `/v1/auth/account-sessions/oidc/{provider}/complete` | `complete_account` | # [cfg (feature = "oidc")]，feature oidc，mode = multi_tenant，oidc.enabled = true | [源码](../../server/crates/memoswishd/src/oidc.rs) |
| POST | `/v1/auth/account-sessions/oidc/{provider}/exchange` | `exchange_account` | # [cfg (feature = "oidc")]，feature oidc，mode = multi_tenant，oidc.enabled = true | [源码](../../server/crates/memoswishd/src/oidc.rs) |
| POST | `/v1/auth/account-sessions/refresh` | `account_refresh` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| POST | `/v1/auth/account-sessions/workspace` | `account_workspace` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| POST | `/v1/auth/login` | `login` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| GET | `/v1/auth/oidc/{provider}/callback` | `callback_get` | # [cfg (feature = "oidc")]，feature oidc，mode = multi_tenant，oidc.enabled = true | [源码](../../server/crates/memoswishd/src/oidc.rs) |
| HEAD | `/v1/auth/oidc/{provider}/callback` | `callback_get（GET 自动提供）` | # [cfg (feature = "oidc")]，feature oidc，mode = multi_tenant，oidc.enabled = true | [源码](../../server/crates/memoswishd/src/oidc.rs) |
| POST | `/v1/auth/oidc/{provider}/callback` | `callback_post` | # [cfg (feature = "oidc")]，feature oidc，mode = multi_tenant，oidc.enabled = true | [源码](../../server/crates/memoswishd/src/oidc.rs) |
| POST | `/v1/auth/oidc/{provider}/complete` | `complete` | # [cfg (feature = "oidc")]，feature oidc，mode = multi_tenant，oidc.enabled = true | [源码](../../server/crates/memoswishd/src/oidc.rs) |
| POST | `/v1/auth/oidc/{provider}/events` | `events` | # [cfg (feature = "oidc")]，feature oidc，mode = multi_tenant，oidc.enabled = true | [源码](../../server/crates/memoswishd/src/oidc.rs) |
| POST | `/v1/auth/oidc/{provider}/exchange` | `exchange` | # [cfg (feature = "oidc")]，feature oidc，mode = multi_tenant，oidc.enabled = true | [源码](../../server/crates/memoswishd/src/oidc.rs) |
| POST | `/v1/auth/oidc/{provider}/link/start` | `link` | # [cfg (feature = "oidc")]，feature oidc，mode = multi_tenant，oidc.enabled = true | [源码](../../server/crates/memoswishd/src/oidc.rs) |
| GET | `/v1/auth/oidc/{provider}/start` | `launch` | # [cfg (feature = "oidc")]，feature oidc，mode = multi_tenant，oidc.enabled = true | [源码](../../server/crates/memoswishd/src/oidc.rs) |
| HEAD | `/v1/auth/oidc/{provider}/start` | `launch（GET 自动提供）` | # [cfg (feature = "oidc")]，feature oidc，mode = multi_tenant，oidc.enabled = true | [源码](../../server/crates/memoswishd/src/oidc.rs) |
| POST | `/v1/auth/oidc/{provider}/start` | `start` | # [cfg (feature = "oidc")]，feature oidc，mode = multi_tenant，oidc.enabled = true | [源码](../../server/crates/memoswishd/src/oidc.rs) |
| POST | `/v1/auth/password/reset` | `request_reset` | 所有构建 | [源码](../../server/crates/memoswishd/src/password_routes.rs) |
| POST | `/v1/auth/password/reset/confirm` | `reset` | 所有构建 | [源码](../../server/crates/memoswishd/src/password_routes.rs) |
| POST | `/v1/auth/password/verification` | `request_verification` | 所有构建 | [源码](../../server/crates/memoswishd/src/password_routes.rs) |
| POST | `/v1/auth/password/verification/confirm` | `verify` | 所有构建 | [源码](../../server/crates/memoswishd/src/password_routes.rs) |
| POST | `/v1/auth/password/verification/resend` | `request_verification` | 所有构建 | [源码](../../server/crates/memoswishd/src/password_routes.rs) |
| POST | `/v1/auth/refresh` | `refresh_token` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| POST | `/v1/auth/register` | `register` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| DELETE | `/v1/auth/sessions` | `logout_everywhere` | 所有构建 | [源码](../../server/crates/memoswishd/src/sessions.rs) |
| GET | `/v1/auth/sessions` | `list` | 所有构建 | [源码](../../server/crates/memoswishd/src/sessions.rs) |
| HEAD | `/v1/auth/sessions` | `list（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/sessions.rs) |
| POST | `/v1/auth/sessions` | `login` | 所有构建 | [源码](../../server/crates/memoswishd/src/sessions.rs) |
| DELETE | `/v1/auth/sessions/current` | `logout` | 所有构建 | [源码](../../server/crates/memoswishd/src/sessions.rs) |
| POST | `/v1/auth/sessions/oidc/{provider}/complete` | `complete_session` | # [cfg (feature = "oidc")]，feature oidc，mode = multi_tenant，oidc.enabled = true | [源码](../../server/crates/memoswishd/src/oidc.rs) |
| POST | `/v1/auth/sessions/oidc/{provider}/exchange` | `exchange_session` | # [cfg (feature = "oidc")]，feature oidc，mode = multi_tenant，oidc.enabled = true | [源码](../../server/crates/memoswishd/src/oidc.rs) |
| POST | `/v1/auth/sessions/oidc/{provider}/link/complete` | `complete_link_ack` | # [cfg (feature = "oidc")]，feature oidc，mode = multi_tenant，oidc.enabled = true | [源码](../../server/crates/memoswishd/src/oidc.rs) |
| POST | `/v1/auth/sessions/refresh` | `refresh` | 所有构建 | [源码](../../server/crates/memoswishd/src/sessions.rs) |
| POST | `/v1/auth/sessions/register` | `register` | 所有构建 | [源码](../../server/crates/memoswishd/src/sessions.rs) |
| POST | `/v1/auth/sessions/workspace` | `workspace` | 所有构建 | [源码](../../server/crates/memoswishd/src/sessions.rs) |
| DELETE | `/v1/auth/sessions/{session_id}` | `revoke` | 所有构建 | [源码](../../server/crates/memoswishd/src/sessions.rs) |
| GET | `/v1/bgm` | `list_bgm` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| HEAD | `/v1/bgm` | `list_bgm（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| DELETE | `/v1/cards/{card_id}` | `delete_card` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| GET | `/v1/cards/{card_id}` | `get_card` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| HEAD | `/v1/cards/{card_id}` | `get_card（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| POST | `/v1/cards/{card_id}/explain` | `explain_card` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| GET | `/v1/cards/{id}/pronunciation/{revision}/{block}` | `crate :: server_speech :: workspace_track` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| HEAD | `/v1/cards/{id}/pronunciation/{revision}/{block}` | `crate :: server_speech :: workspace_track（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| POST | `/v1/cards/{id}/pronunciation/{revision}/{block}` | `crate :: server_speech :: workspace_track` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| GET | `/v1/cards/{id}/pronunciation/{revision}/{block}/{clip}` | `crate :: server_speech :: workspace_clip` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| HEAD | `/v1/cards/{id}/pronunciation/{revision}/{block}/{clip}` | `crate :: server_speech :: workspace_clip（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| POST | `/v1/community/approvals` | `approve` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| GET | `/v1/community/author-profile` | `profile` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| HEAD | `/v1/community/author-profile` | `profile（GET 自动提供）` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| PATCH | `/v1/community/author-profile` | `set_profile` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| PUT | `/v1/community/blocked-author` | `block` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| GET | `/v1/community/blocked-authors` | `blocked_authors` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| HEAD | `/v1/community/blocked-authors` | `blocked_authors（GET 自动提供）` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| GET | `/v1/community/decks` | `decks` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| HEAD | `/v1/community/decks` | `decks（GET 自动提供）` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| GET | `/v1/community/decks/{id}` | `deck` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| HEAD | `/v1/community/decks/{id}` | `deck（GET 自动提供）` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| GET | `/v1/community/decks/{id}/versions/{version}/cards/{index}/pronunciation/{block}` | `crate :: server_speech :: public_track` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| HEAD | `/v1/community/decks/{id}/versions/{version}/cards/{index}/pronunciation/{block}` | `crate :: server_speech :: public_track（GET 自动提供）` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| POST | `/v1/community/decks/{id}/versions/{version}/cards/{index}/pronunciation/{block}` | `crate :: server_speech :: public_track` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| GET | `/v1/community/decks/{id}/versions/{version}/cards/{index}/pronunciation/{block}/{clip}` | `crate :: server_speech :: public_clip` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| HEAD | `/v1/community/decks/{id}/versions/{version}/cards/{index}/pronunciation/{block}/{clip}` | `crate :: server_speech :: public_clip（GET 自动提供）` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| GET | `/v1/community/decks/{id}/versions/{version}/pronunciation/{clip}` | `public_pronunciation` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| HEAD | `/v1/community/decks/{id}/versions/{version}/pronunciation/{clip}` | `public_pronunciation（GET 自动提供）` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| GET | `/v1/community/feed` | `feed` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| HEAD | `/v1/community/feed` | `feed（GET 自动提供）` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| GET | `/v1/community/fork-diff` | `fork_diff` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| HEAD | `/v1/community/fork-diff` | `fork_diff（GET 自动提供）` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| GET | `/v1/community/fork-overlap` | `fork_overlap` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| HEAD | `/v1/community/fork-overlap` | `fork_overlap（GET 自动提供）` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| POST | `/v1/community/fork-updates` | `update_fork` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| POST | `/v1/community/forks` | `fork` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| GET | `/v1/community/forks/{id}` | `current_fork` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| HEAD | `/v1/community/forks/{id}` | `current_fork（GET 自动提供）` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| PUT | `/v1/community/hidden-deck` | `hide` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| GET | `/v1/community/hidden-decks` | `hidden_decks` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| HEAD | `/v1/community/hidden-decks` | `hidden_decks（GET 自动提供）` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| GET | `/v1/community/owner/card-reports` | `owner_card_reports` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| HEAD | `/v1/community/owner/card-reports` | `owner_card_reports（GET 自动提供）` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| GET | `/v1/community/proposals` | `pending` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| HEAD | `/v1/community/proposals` | `pending（GET 自动提供）` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| POST | `/v1/community/proposals` | `propose` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| DELETE | `/v1/community/proposals/{id}` | `reject` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| GET | `/v1/community/proposals/{id}` | `proposal` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| HEAD | `/v1/community/proposals/{id}` | `proposal（GET 自动提供）` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| GET | `/v1/community/published` | `published` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| HEAD | `/v1/community/published` | `published（GET 自动提供）` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| POST | `/v1/community/reports` | `report` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| PUT | `/v1/community/subscription` | `subscribe` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| GET | `/v1/community/subscriptions` | `subscriptions` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| HEAD | `/v1/community/subscriptions` | `subscriptions（GET 自动提供）` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| POST | `/v1/community/unpublish` | `unpublish` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| POST | `/v1/content/cards` | `save` | 所有构建 | [源码](../../server/crates/memoswishd/src/content_lifecycle.rs) |
| POST | `/v1/content/cards/{id}/publication` | `publication` | 所有构建 | [源码](../../server/crates/memoswishd/src/content_lifecycle.rs) |
| GET | `/v1/content/cards/{id}/reports` | `reports` | 所有构建 | [源码](../../server/crates/memoswishd/src/content_lifecycle.rs) |
| HEAD | `/v1/content/cards/{id}/reports` | `reports（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/content_lifecycle.rs) |
| POST | `/v1/content/cards/{id}/reports` | `report` | 所有构建 | [源码](../../server/crates/memoswishd/src/content_lifecycle.rs) |
| GET | `/v1/content/cards/{id}/revisions` | `revisions` | 所有构建 | [源码](../../server/crates/memoswishd/src/content_lifecycle.rs) |
| HEAD | `/v1/content/cards/{id}/revisions` | `revisions（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/content_lifecycle.rs) |
| POST | `/v1/content/decks` | `create_deck` | 所有构建 | [源码](../../server/crates/memoswishd/src/content_lifecycle.rs) |
| POST | `/v1/content/decks/{id}` | `edit_deck` | 所有构建 | [源码](../../server/crates/memoswishd/src/content_lifecycle.rs) |
| POST | `/v1/content/decks/{id}/cards` | `add_cards` | 所有构建 | [源码](../../server/crates/memoswishd/src/content_lifecycle.rs) |
| POST | `/v1/content/import` | `import` | 所有构建 | [源码](../../server/crates/memoswishd/src/content_lifecycle.rs) |
| POST | `/v1/content/import/apkg` | `import_apkg` | 所有构建 | [源码](../../server/crates/memoswishd/src/content_lifecycle.rs) |
| GET | `/v1/content/starters` | `starters` | 所有构建 | [源码](../../server/crates/memoswishd/src/content_lifecycle.rs) |
| HEAD | `/v1/content/starters` | `starters（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/content_lifecycle.rs) |
| POST | `/v1/content/starters/{id}/install` | `install` | 所有构建 | [源码](../../server/crates/memoswishd/src/content_lifecycle.rs) |
| GET | `/v1/decks` | `list_decks` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| HEAD | `/v1/decks` | `list_decks（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| POST | `/v1/decks` | `create_deck` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| POST | `/v1/decks/import` | `import_deck` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| POST | `/v1/decks/import/apkg` | `import_apkg` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| POST | `/v1/decks/import/portable` | `import_portable` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| DELETE | `/v1/decks/{deck_id}` | `delete_deck` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| GET | `/v1/decks/{deck_id}/cards` | `deck_cards` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| HEAD | `/v1/decks/{deck_id}/cards` | `deck_cards（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| GET | `/v1/decks/{deck_id}/export` | `export_deck` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| HEAD | `/v1/decks/{deck_id}/export` | `export_deck（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| GET | `/v1/decks/{deck_id}/export/portable` | `export_portable` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| HEAD | `/v1/decks/{deck_id}/export/portable` | `export_portable（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| POST | `/v1/diagnostics/reports` | `receive` | 所有构建 | [源码](../../server/crates/memoswishd/src/diagnostics.rs) |
| GET | `/v1/explanations/{request_id}` | `explanation_operation` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| HEAD | `/v1/explanations/{request_id}` | `explanation_operation（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| POST | `/v1/explanations/{request_id}/reconcile` | `reconcile_explanation` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| GET | `/v1/feed` | `feed` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| HEAD | `/v1/feed` | `feed（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| POST | `/v1/feedback` | `feedback` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| GET | `/v1/history` | `history` | 所有构建 | [源码](../../server/crates/memoswishd/src/library.rs) |
| HEAD | `/v1/history` | `history（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/library.rs) |
| GET | `/v1/learning/cards/{id}/control` | `control` | 所有构建 | [源码](../../server/crates/memoswishd/src/learning_controls.rs) |
| HEAD | `/v1/learning/cards/{id}/control` | `control（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/learning_controls.rs) |
| POST | `/v1/learning/cards/{id}/control` | `set_control` | 所有构建 | [源码](../../server/crates/memoswishd/src/learning_controls.rs) |
| GET | `/v1/learning/decks` | `study_list` | 所有构建 | [源码](../../server/crates/memoswishd/src/learning_controls.rs) |
| HEAD | `/v1/learning/decks` | `study_list（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/learning_controls.rs) |
| POST | `/v1/learning/decks/{id}/control` | `set_study_deck` | 所有构建 | [源码](../../server/crates/memoswishd/src/learning_controls.rs) |
| GET | `/v1/learning/decks/{id}/progress` | `progress` | 所有构建 | [源码](../../server/crates/memoswishd/src/learning_controls.rs) |
| HEAD | `/v1/learning/decks/{id}/progress` | `progress（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/learning_controls.rs) |
| POST | `/v1/learning/decks/{id}/progress` | `restore_progress` | 所有构建 | [源码](../../server/crates/memoswishd/src/learning_controls.rs) |
| GET | `/v1/learning/hidden` | `hidden` | 所有构建 | [源码](../../server/crates/memoswishd/src/learning_controls.rs) |
| HEAD | `/v1/learning/hidden` | `hidden（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/learning_controls.rs) |
| GET | `/v1/learning/preferences` | `preferences` | 所有构建 | [源码](../../server/crates/memoswishd/src/learning_controls.rs) |
| HEAD | `/v1/learning/preferences` | `preferences（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/learning_controls.rs) |
| POST | `/v1/learning/preferences` | `retention` | 所有构建 | [源码](../../server/crates/memoswishd/src/learning_controls.rs) |
| GET | `/v1/library` | `library` | 所有构建 | [源码](../../server/crates/memoswishd/src/library.rs) |
| HEAD | `/v1/library` | `library（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/library.rs) |
| POST | `/v1/library/{card_id}/favorite` | `favorite` | 所有构建 | [源码](../../server/crates/memoswishd/src/library.rs) |
| GET | `/v1/me` | `me` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| HEAD | `/v1/me` | `me（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| GET | `/v1/me/feed-preferences` | `preferences` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| HEAD | `/v1/me/feed-preferences` | `preferences（GET 自动提供）` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| PATCH | `/v1/me/feed-preferences` | `set_preferences` | 所有构建，community.enabled 为 true | [源码](../../server/crates/memoswishd/src/community.rs) |
| POST | `/v1/media/pronunciation` | `upload_pronunciation` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| GET | `/v1/privacy/policy` | `policy` | 所有构建 | [源码](../../server/crates/memoswishd/src/privacy.rs) |
| HEAD | `/v1/privacy/policy` | `policy（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/privacy.rs) |
| GET | `/v1/privacy/state` | `state` | 所有构建 | [源码](../../server/crates/memoswishd/src/privacy.rs) |
| HEAD | `/v1/privacy/state` | `state（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/privacy.rs) |
| POST | `/v1/privacy/state` | `update` | 所有构建 | [源码](../../server/crates/memoswishd/src/privacy.rs) |
| GET | `/v1/server-info` | `server_info` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| HEAD | `/v1/server-info` | `server_info（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| GET | `/v1/starred` | `starred` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| HEAD | `/v1/starred` | `starred（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| GET | `/v1/stats` | `stats` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| HEAD | `/v1/stats` | `stats（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| GET | `/v1/stats/activity` | `learning_activity` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| HEAD | `/v1/stats/activity` | `learning_activity（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| GET | `/v1/usage` | `usage` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| HEAD | `/v1/usage` | `usage（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| POST | `/v1/workspace/delete` | `delete_workspace` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| GET | `/v1/workspace/export` | `export_workspace` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| HEAD | `/v1/workspace/export` | `export_workspace（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| POST | `/v1/workspace/leave` | `leave_workspace` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| POST | `/v1/workspace/transfer-ownership` | `transfer_ownership` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| DELETE | `/v1/{*rest}` | `not_found` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| GET | `/v1/{*rest}` | `not_found` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| HEAD | `/v1/{*rest}` | `not_found（GET 自动提供）` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |
| POST | `/v1/{*rest}` | `not_found` | 所有构建 | [源码](../../server/crates/memoswishd/src/api.rs) |

## 挂载条件

以下条件直接提取自 API 组装分支，保留编译属性。运行配置校验见 [AppState](../../server/crates/memoswishd/src/app.rs)。

| 条件表达式 | 编译属性 |
| --- | --- |
| `state . config . mcp . http_enabled` | `` |
| `let Some (oidc) = state . oidc . clone ()` | `# [cfg (feature = "oidc")]` |
| `let Some (oauth) = state . oauth . clone ()` | `# [cfg (feature = "mcp-oauth")]` |
