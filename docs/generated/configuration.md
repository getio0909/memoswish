# 配置与环境变量参考

<!-- 由 scripts/gen-references 生成，禁止手改。 -->

由服务端代码离线生成。运行 `scripts/gen-references --write` 更新，`scripts/gen-references --check` 只检查漂移。生成机制见 [说明](README.md)。

键与类型来自 Rust 配置结构，值来自合成默认实例。数组本身的默认值与数组元素的默认值分开列出，`<required>` 表示元素的必填字段。秘密字段统一标记，不读取环境、配置文件、密钥文件或生效配置。

配置优先级与使用方式见 [服务端 README](../../server/README.md#配置)。功能条件来自配置字段旁的元数据，启动校验见 [组装入口](../../server/crates/memoswishd/src/app.rs)。

| 键 | Rust 类型 | 默认值 | 环境变量 | 使用条件 | 来源 |
| --- | --- | --- | --- | --- | --- |
| `community.enabled` | `bool` | `false` | — | 所有构建 | [源码](../../server/crates/memoswishd/src/community.rs) |
| `community.operator_user_ids` | `Vec < String >` | `[]` | — | 所有构建 | [源码](../../server/crates/memoswishd/src/community.rs) |
| `community.seed_starters` | `bool` | `false` | — | 所有构建 | [源码](../../server/crates/memoswishd/src/community.rs) |
| `community.public_base_url` | `Option < String >` | `null` | — | 所有构建 | [源码](../../server/crates/memoswishd/src/community.rs) |
| `resource_policy.monthly_tts_chars` | `Option < i64 >` | `null` | `MEMOSWISH_MONTHLY_TTS_CHARS` | 所有构建 | [源码](../../server/crates/memoswish-auth/src/resource_limits.rs) |
| `resource_policy.monthly_mcp_calls` | `Option < i64 >` | `null` | `MEMOSWISH_MONTHLY_MCP_CALLS` | 所有构建 | [源码](../../server/crates/memoswish-auth/src/resource_limits.rs) |
| `resource_policy.monthly_card_writes` | `Option < i64 >` | `null` | `MEMOSWISH_MONTHLY_CARD_WRITES` | 所有构建 | [源码](../../server/crates/memoswish-auth/src/resource_limits.rs) |
| `resource_policy.acknowledge_unlimited` | `bool` | `false` | `MEMOSWISH_ACKNOWLEDGE_UNLIMITED` | 所有构建 | [源码](../../server/crates/memoswish-auth/src/resource_limits.rs) |
| `resource_policy.agent_proposals_per_15_minutes` | `u32` | `10` | `MEMOSWISH_AGENT_PROPOSALS_PER_15_MINUTES` | 所有构建 | [源码](../../server/crates/memoswish-auth/src/resource_limits.rs) |
| `import_staging_limit` | `i64` | `2` | `MEMOSWISH_IMPORT_STAGING_LIMIT` | 所有构建 | [源码](../../server/crates/memoswishd/src/config.rs) |
| `tenant_asset_quota_bytes` | `u64` | `0` | `MEMOSWISH_TENANT_ASSET_QUOTA_BYTES` | 所有构建 | [源码](../../server/crates/memoswishd/src/config.rs) |
| `tenant_import_quota_bytes` | `i64` | `0` | `MEMOSWISH_TENANT_IMPORT_QUOTA_BYTES` | 所有构建 | [源码](../../server/crates/memoswishd/src/config.rs) |
| `profile` | `crate :: deployment :: Profile` | `"embedded"` | `MEMOSWISH_PROFILE` | 所有构建 | [源码](../../server/crates/memoswishd/src/config.rs) |
| `role` | `crate :: deployment :: Role` | `"all_in_one"` | `MEMOSWISH_ROLE` | 所有构建 | [源码](../../server/crates/memoswishd/src/config.rs) |
| `admission.backend` | `String` | `"memory"` | `MEMOSWISH_ADMISSION_BACKEND` | 所有构建 | [源码](../../server/crates/memoswishd/src/admission.rs) |
| `admission.redis_url` | `Option < String >` | `<secret; never resolved>` | `MEMOSWISH_REDIS_URL` | 所有构建 | [源码](../../server/crates/memoswishd/src/admission.rs) |
| `admission.namespace` | `String` | `"learntok"` | — | 所有构建 | [源码](../../server/crates/memoswishd/src/admission.rs) |
| `admission.timeout_ms` | `u64` | `500` | — | 所有构建 | [源码](../../server/crates/memoswishd/src/admission.rs) |
| `admission.max_keys` | `usize` | `10000` | — | 所有构建 | [源码](../../server/crates/memoswishd/src/admission.rs) |
| `admission.password_source_burst` | `u32` | `20` | `MEMOSWISH_PASSWORD_SOURCE_BURST` | 所有构建 | [源码](../../server/crates/memoswishd/src/admission.rs) |
| `admission.password_source_refill_secs` | `u32` | `5` | `MEMOSWISH_PASSWORD_SOURCE_REFILL_SECS` | 所有构建 | [源码](../../server/crates/memoswishd/src/admission.rs) |
| `admission.work_failure` | `FailureMode` | `"closed"` | — | 所有构建 | [源码](../../server/crates/memoswishd/src/admission.rs) |
| `admission.auth_failure` | `FailureMode` | `"closed"` | — | 所有构建 | [源码](../../server/crates/memoswishd/src/admission.rs) |
| `admission.oauth_failure` | `FailureMode` | `"closed"` | — | 所有构建 | [源码](../../server/crates/memoswishd/src/admission.rs) |
| `admission.oidc_failure` | `FailureMode` | `"closed"` | — | 所有构建 | [源码](../../server/crates/memoswishd/src/admission.rs) |
| `password_profile` | `crate :: password_mail :: PasswordProfile` | `"legacy"` | `MEMOSWISH_PASSWORD_PROFILE` | 所有构建 | [源码](../../server/crates/memoswishd/src/config.rs) |
| `smtp.host` | `String` | `""` | `MEMOSWISH_SMTP_HOST` | 所有构建 | [源码](../../server/crates/memoswishd/src/password_mail.rs) |
| `smtp.port` | `u16` | `465` | — | 所有构建 | [源码](../../server/crates/memoswishd/src/password_mail.rs) |
| `smtp.username` | `String` | `<secret; never resolved>` | `MEMOSWISH_SMTP_USERNAME` | 所有构建 | [源码](../../server/crates/memoswishd/src/password_mail.rs) |
| `smtp.password` | `String` | `<secret; never resolved>` | `MEMOSWISH_SMTP_PASSWORD` | 所有构建 | [源码](../../server/crates/memoswishd/src/password_mail.rs) |
| `smtp.from` | `String` | `""` | `MEMOSWISH_SMTP_FROM` | 所有构建 | [源码](../../server/crates/memoswishd/src/password_mail.rs) |
| `smtp.max_in_flight` | `usize` | `4` | — | 所有构建 | [源码](../../server/crates/memoswishd/src/password_mail.rs) |
| `smtp.timeout_secs` | `u64` | `15` | — | 所有构建 | [源码](../../server/crates/memoswishd/src/password_mail.rs) |
| `password_work.workers` | `usize` | `2` | — | 所有构建 | [源码](../../server/crates/memoswish-auth/src/password.rs) |
| `password_work.queue` | `usize` | `48` | — | 所有构建 | [源码](../../server/crates/memoswish-auth/src/password.rs) |
| `password_work.max_bytes` | `usize` | `1024` | — | 所有构建 | [源码](../../server/crates/memoswish-auth/src/password.rs) |
| `proxy_trust.trusted_peers` | `Vec < IpAddr >` | `[]` | — | 所有构建 | [源码](../../server/crates/memoswishd/src/auth_defenses.rs) |
| `proxy_trust.normalized_header` | `Option < String >` | `null` | — | 所有构建 | [源码](../../server/crates/memoswishd/src/auth_defenses.rs) |
| `bind` | `String` | `"127.0.0.1:8787"` | `MEMOSWISH_BIND` | 所有构建 | [源码](../../server/crates/memoswishd/src/config.rs) |
| `health_bind` | `String` | `"127.0.0.1:0"` | `MEMOSWISH_HEALTH_BIND` | 所有构建 | [源码](../../server/crates/memoswishd/src/config.rs) |
| `mode` | `DeploymentMode` | `"single_user"` | `MEMOSWISH_MODE` | 所有构建 | [源码](../../server/crates/memoswishd/src/config.rs) |
| `data_dir` | `PathBuf` | `"data"` | `MEMOSWISH_DATA_DIR` | 所有构建 | [源码](../../server/crates/memoswishd/src/config.rs) |
| `database_url` | `Option < String >` | `<secret; never resolved>` | `DATABASE_URL`, `MEMOSWISH_DATABASE_URL` | SQLite URL 需 feature sqlite，PostgreSQL URL 需 feature postgres | [源码](../../server/crates/memoswishd/src/config.rs) |
| `db_max_connections` | `Option < u32 >` | `null` | — | 所有构建 | [源码](../../server/crates/memoswishd/src/config.rs) |
| `object_store.backend` | `String` | `"local"` | `MEMOSWISH_OBJECT_STORE` | 所有构建 | [源码](../../server/crates/memoswishd/src/config.rs) |
| `object_store.max_concurrent_puts` | `usize` | `32` | — | 所有构建 | [源码](../../server/crates/memoswishd/src/config.rs) |
| `object_store.put_admission_timeout_ms` | `u64` | `250` | — | 所有构建 | [源码](../../server/crates/memoswishd/src/config.rs) |
| `object_store.put_shutdown_timeout_secs` | `u64` | `65` | — | 所有构建 | [源码](../../server/crates/memoswishd/src/config.rs) |
| `object_store.s3.endpoint` | `String` | `"http://127.0.0.1:9000"` | `MEMOSWISH_S3_ENDPOINT` | feature s3，object_store.backend = s3 | [源码](../../server/crates/memoswish-storage/src/s3_config.rs) |
| `object_store.s3.bucket` | `String` | `"learntok"` | `MEMOSWISH_S3_BUCKET` | feature s3，object_store.backend = s3 | [源码](../../server/crates/memoswish-storage/src/s3_config.rs) |
| `object_store.s3.region` | `String` | `"us-east-1"` | `MEMOSWISH_S3_REGION` | feature s3，object_store.backend = s3 | [源码](../../server/crates/memoswish-storage/src/s3_config.rs) |
| `object_store.s3.access_key_id` | `String` | `<secret; never resolved>` | `MEMOSWISH_S3_ACCESS_KEY_ID` | feature s3，object_store.backend = s3 | [源码](../../server/crates/memoswish-storage/src/s3_config.rs) |
| `object_store.s3.secret_access_key` | `String` | `<secret; never resolved>` | `MEMOSWISH_S3_SECRET_ACCESS_KEY` | feature s3，object_store.backend = s3 | [源码](../../server/crates/memoswish-storage/src/s3_config.rs) |
| `object_store.s3.public_base_url` | `Option < String >` | `null` | `MEMOSWISH_S3_PUBLIC_BASE_URL` | feature s3，object_store.backend = s3 | [源码](../../server/crates/memoswish-storage/src/s3_config.rs) |
| `object_store.s3.presign_ttl_secs` | `u64` | `3600` | `MEMOSWISH_S3_PRESIGN_TTL_SECS` | feature s3，object_store.backend = s3 | [源码](../../server/crates/memoswish-storage/src/s3_config.rs) |
| `jwt_secret` | `Option < String >` | `<secret; never resolved>` | `MEMOSWISH_JWT_SECRET` | 所有构建 | [源码](../../server/crates/memoswishd/src/config.rs) |
| `jwt_ttl_secs` | `u64` | `604800` | — | 所有构建 | [源码](../../server/crates/memoswishd/src/config.rs) |
| `jwt_key_id` | `Option < String >` | `null` | — | 所有构建 | [源码](../../server/crates/memoswishd/src/config.rs) |
| `jwt_keys` | `std :: collections :: BTreeMap < String , memoswish_auth :: token :: VerificationKey >` | `{}` | — | 所有构建 | [源码](../../server/crates/memoswishd/src/config.rs) |
| `jwt_legacy_key_until` | `Option < i64 >` | `null` | — | 所有构建 | [源码](../../server/crates/memoswishd/src/config.rs) |
| `sessions.access_ttl_secs` | `i64` | `900` | — | 所有构建 | [源码](../../server/crates/memoswish-auth/src/sessions.rs) |
| `sessions.family_ttl_secs` | `i64` | `2592000` | — | 所有构建 | [源码](../../server/crates/memoswish-auth/src/sessions.rs) |
| `sessions.legacy_verify_until` | `Option < i64 >` | `null` | — | 所有构建 | [源码](../../server/crates/memoswish-auth/src/sessions.rs) |
| `registration_open` | `bool` | `false` | `MEMOSWISH_REGISTRATION_OPEN` | 所有构建 | [源码](../../server/crates/memoswishd/src/config.rs) |
| `default_plan` | `String` | `"self_hosted"` | — | 所有构建 | [源码](../../server/crates/memoswishd/src/config.rs) |
| `seed_demo` | `bool` | `false` | `MEMOSWISH_SEED_DEMO` | 所有构建 | [源码](../../server/crates/memoswishd/src/config.rs) |
| `cors_origins` | `Vec < String >` | `[]` | `MEMOSWISH_CORS_ORIGINS_JSON` | 所有构建 | [源码](../../server/crates/memoswishd/src/config.rs) |
| `tts.default_engine` | `String` | `"unconfigured"` | `MEMOSWISH_TTS_ENGINE` | 所有构建 | [源码](../../server/crates/memoswishd/src/config.rs) |
| `tts.auto_detect_espeak` | `bool` | `false` | — | 所有构建 | [源码](../../server/crates/memoswishd/src/config.rs) |
| `tts.commands` | `Vec < CommandTtsConfig >` | `[]` | — | 所有构建 | [源码](../../server/crates/memoswishd/src/config.rs) |
| `tts.commands[].external_transfer` | `bool` | `true` | — | 所有构建 | [源码](../../server/crates/memoswish-media/src/tts/command.rs) |
| `tts.commands[].id` | `String` | `"command"` | — | 所有构建 | [源码](../../server/crates/memoswish-media/src/tts/command.rs) |
| `tts.commands[].program` | `String` | `<required>` | — | 所有构建 | [源码](../../server/crates/memoswish-media/src/tts/command.rs) |
| `tts.commands[].args` | `Vec < String >` | `[]` | — | 所有构建 | [源码](../../server/crates/memoswish-media/src/tts/command.rs) |
| `tts.commands[].text_via_stdin` | `bool` | `false` | — | 所有构建 | [源码](../../server/crates/memoswish-media/src/tts/command.rs) |
| `tts.commands[].default_voice` | `String` | `"en-us"` | — | 所有构建 | [源码](../../server/crates/memoswish-media/src/tts/command.rs) |
| `tts.commands[].timeout_secs` | `u64` | `30` | — | 所有构建 | [源码](../../server/crates/memoswish-media/src/tts/command.rs) |
| `tts.http` | `Vec < HttpTtsConfig >` | `[]` | — | 所有构建 | [源码](../../server/crates/memoswishd/src/config.rs) |
| `tts.http[].id` | `String` | `"http"` | — | 所有构建 | [源码](../../server/crates/memoswish-media/src/tts/http.rs) |
| `tts.http[].endpoint` | `String` | `"https://api.openai.com/v1/audio/speech"` | — | 所有构建 | [源码](../../server/crates/memoswish-media/src/tts/http.rs) |
| `tts.http[].api_key` | `Option < String >` | `<secret; never resolved>` | — | 所有构建 | [源码](../../server/crates/memoswish-media/src/tts/http.rs) |
| `tts.http[].model` | `String` | `"tts-1"` | — | 所有构建 | [源码](../../server/crates/memoswish-media/src/tts/http.rs) |
| `tts.http[].default_voice` | `String` | `"alloy"` | — | 所有构建 | [源码](../../server/crates/memoswish-media/src/tts/http.rs) |
| `tts.http[].voices` | `Vec < String >` | `[]` | — | 所有构建 | [源码](../../server/crates/memoswish-media/src/tts/http.rs) |
| `tts.http[].cost_per_char` | `u32` | `1` | — | 所有构建 | [源码](../../server/crates/memoswish-media/src/tts/http.rs) |
| `tts.http[].timeout_secs` | `u64` | `30` | — | 所有构建 | [源码](../../server/crates/memoswish-media/src/tts/http.rs) |
| `tts.elevenlabs.base_url` | `String` | `null` | — | 所有构建 | [源码](../../server/crates/memoswish-media/src/tts/elevenlabs.rs) |
| `tts.elevenlabs.api_key_file` | `Option < PathBuf >` | `<secret; never resolved>` | — | 所有构建 | [源码](../../server/crates/memoswish-media/src/tts/elevenlabs.rs) |
| `tts.elevenlabs.api_key_env` | `Option < String >` | `<secret; never resolved>` | — | 所有构建 | [源码](../../server/crates/memoswish-media/src/tts/elevenlabs.rs) |
| `tts.elevenlabs.model_id` | `String` | `null` | — | 所有构建 | [源码](../../server/crates/memoswish-media/src/tts/elevenlabs.rs) |
| `tts.elevenlabs.voice_version` | `Option < String >` | `null` | — | 所有构建 | [源码](../../server/crates/memoswish-media/src/tts/elevenlabs.rs) |
| `tts.elevenlabs.voices` | `BTreeMap < String , String >` | `null` | — | 所有构建 | [源码](../../server/crates/memoswish-media/src/tts/elevenlabs.rs) |
| `tts.elevenlabs.timeout_secs` | `u64` | `null` | — | 所有构建 | [源码](../../server/crates/memoswish-media/src/tts/elevenlabs.rs) |
| `tts.elevenlabs.monthly_char_limit` | `i64` | `null` | — | 所有构建 | [源码](../../server/crates/memoswish-media/src/tts/elevenlabs.rs) |
| `tts.elevenlabs.daily_account_char_limit` | `i64` | `null` | — | 所有构建 | [源码](../../server/crates/memoswish-media/src/tts/elevenlabs.rs) |
| `mcp.http_enabled` | `bool` | `true` | — | 所有构建 | [源码](../../server/crates/memoswishd/src/config.rs) |
| `mcp.allowed_origins` | `Vec < String >` | `[]` | — | 所有构建 | [源码](../../server/crates/memoswishd/src/config.rs) |
| `mcp.allowed_hosts` | `Vec < String >` | `["localhost","127.0.0.1","::1"]` | — | 所有构建 | [源码](../../server/crates/memoswishd/src/config.rs) |
| `mcp.rate_limit_burst` | `u32` | `120` | — | 所有构建 | [源码](../../server/crates/memoswishd/src/config.rs) |
| `mcp.rate_limit_per_sec` | `f64` | `4.0` | — | 所有构建 | [源码](../../server/crates/memoswishd/src/config.rs) |
| `oauth.enabled` | `bool` | `false` | `MEMOSWISH_OAUTH_ENABLED` | 启用时需 feature mcp-oauth，mode = multi_tenant，mcp.http_enabled = true | [源码](../../server/crates/memoswish-auth/src/oauth_config.rs) |
| `oauth.issuer` | `String` | `""` | `MEMOSWISH_OAUTH_ISSUER` | 启用时需 feature mcp-oauth，mode = multi_tenant，mcp.http_enabled = true | [源码](../../server/crates/memoswish-auth/src/oauth_config.rs) |
| `oauth.public_base_url` | `String` | `""` | `MEMOSWISH_OAUTH_PUBLIC_BASE_URL` | 启用时需 feature mcp-oauth，mode = multi_tenant，mcp.http_enabled = true | [源码](../../server/crates/memoswish-auth/src/oauth_config.rs) |
| `oauth.mcp_resource` | `String` | `""` | `MEMOSWISH_OAUTH_MCP_RESOURCE` | 启用时需 feature mcp-oauth，mode = multi_tenant，mcp.http_enabled = true | [源码](../../server/crates/memoswish-auth/src/oauth_config.rs) |
| `oauth.dynamic_registration` | `bool` | `true` | `MEMOSWISH_OAUTH_DYNAMIC_REGISTRATION` | 启用时需 feature mcp-oauth，mode = multi_tenant，mcp.http_enabled = true | [源码](../../server/crates/memoswish-auth/src/oauth_config.rs) |
| `oauth.pre_registered_clients` | `Vec < PreRegisteredClient >` | `[]` | `MEMOSWISH_OAUTH_CLIENTS_JSON` | 启用时需 feature mcp-oauth，mode = multi_tenant，mcp.http_enabled = true | [源码](../../server/crates/memoswish-auth/src/oauth_config.rs) |
| `oauth.pre_registered_clients[].client_id` | `String` | `<required>` | — | 启用时需 feature mcp-oauth，mode = multi_tenant，mcp.http_enabled = true | [源码](../../server/crates/memoswish-auth/src/oauth_config.rs) |
| `oauth.pre_registered_clients[].client_name` | `String` | `<required>` | — | 启用时需 feature mcp-oauth，mode = multi_tenant，mcp.http_enabled = true | [源码](../../server/crates/memoswish-auth/src/oauth_config.rs) |
| `oauth.pre_registered_clients[].redirect_uris` | `Vec < String >` | `<required>` | — | 启用时需 feature mcp-oauth，mode = multi_tenant，mcp.http_enabled = true | [源码](../../server/crates/memoswish-auth/src/oauth_config.rs) |
| `oauth.pre_registered_clients[].scope` | `String` | `<required>` | — | 启用时需 feature mcp-oauth，mode = multi_tenant，mcp.http_enabled = true | [源码](../../server/crates/memoswish-auth/src/oauth_config.rs) |
| `oauth.authorization_code_ttl_secs` | `i64` | `120` | — | 启用时需 feature mcp-oauth，mode = multi_tenant，mcp.http_enabled = true | [源码](../../server/crates/memoswish-auth/src/oauth_config.rs) |
| `oauth.access_token_ttl_secs` | `i64` | `600` | — | 启用时需 feature mcp-oauth，mode = multi_tenant，mcp.http_enabled = true | [源码](../../server/crates/memoswish-auth/src/oauth_config.rs) |
| `oauth.refresh_token_ttl_secs` | `i64` | `2592000` | — | 启用时需 feature mcp-oauth，mode = multi_tenant，mcp.http_enabled = true | [源码](../../server/crates/memoswish-auth/src/oauth_config.rs) |
| `oidc.enabled` | `bool` | `false` | `MEMOSWISH_OIDC_ENABLED` | 启用时需 feature oidc，mode = multi_tenant | [源码](../../server/crates/memoswish-auth/src/oidc_config.rs) |
| `oidc.public_base_url` | `String` | `""` | `MEMOSWISH_OIDC_PUBLIC_BASE_URL` | 启用时需 feature oidc，mode = multi_tenant | [源码](../../server/crates/memoswish-auth/src/oidc_config.rs) |
| `oidc.encryption_key` | `String` | `<secret; never resolved>` | `MEMOSWISH_OIDC_ENCRYPTION_KEY` | 启用时需 feature oidc，mode = multi_tenant | [源码](../../server/crates/memoswish-auth/src/oidc_config.rs) |
| `oidc.encryption_key_id` | `String` | `<secret; never resolved>` | — | 启用时需 feature oidc，mode = multi_tenant | [源码](../../server/crates/memoswish-auth/src/oidc_config.rs) |
| `oidc.encryption_keys` | `std :: collections :: BTreeMap < String , crate :: token :: VerificationKey >` | `<secret; never resolved>` | — | 启用时需 feature oidc，mode = multi_tenant | [源码](../../server/crates/memoswish-auth/src/oidc_config.rs) |
| `oidc.legacy_encryption_until` | `Option < i64 >` | `null` | — | 启用时需 feature oidc，mode = multi_tenant | [源码](../../server/crates/memoswish-auth/src/oidc_config.rs) |
| `oidc.return_uris` | `Vec < String >` | `[]` | `MEMOSWISH_OIDC_RETURN_URIS_JSON` | 启用时需 feature oidc，mode = multi_tenant | [源码](../../server/crates/memoswish-auth/src/oidc_config.rs) |
| `oidc.providers` | `Vec < OidcProvider >` | `[]` | `MEMOSWISH_OIDC_PROVIDERS_JSON` | 启用时需 feature oidc，mode = multi_tenant | [源码](../../server/crates/memoswish-auth/src/oidc_config.rs) |
| `oidc.providers[].id` | `String` | `""` | — | 启用时需 feature oidc，mode = multi_tenant | [源码](../../server/crates/memoswish-auth/src/oidc_config.rs) |
| `oidc.providers[].name` | `String` | `""` | — | 启用时需 feature oidc，mode = multi_tenant | [源码](../../server/crates/memoswish-auth/src/oidc_config.rs) |
| `oidc.providers[].kind` | `String` | `"generic"` | — | 启用时需 feature oidc，mode = multi_tenant | [源码](../../server/crates/memoswish-auth/src/oidc_config.rs) |
| `oidc.providers[].issuer` | `String` | `""` | — | 启用时需 feature oidc，mode = multi_tenant | [源码](../../server/crates/memoswish-auth/src/oidc_config.rs) |
| `oidc.providers[].discovery_url` | `String` | `""` | — | 启用时需 feature oidc，mode = multi_tenant | [源码](../../server/crates/memoswish-auth/src/oidc_config.rs) |
| `oidc.providers[].client_id` | `String` | `""` | — | 启用时需 feature oidc，mode = multi_tenant | [源码](../../server/crates/memoswish-auth/src/oidc_config.rs) |
| `oidc.providers[].client_secret` | `String` | `<secret; never resolved>` | — | 启用时需 feature oidc，mode = multi_tenant | [源码](../../server/crates/memoswish-auth/src/oidc_config.rs) |
| `oidc.providers[].token_auth_method` | `String` | `"client_secret_post"` | — | 启用时需 feature oidc，mode = multi_tenant | [源码](../../server/crates/memoswish-auth/src/oidc_config.rs) |
| `oidc.providers[].native_client_ids` | `Vec < String >` | `[]` | — | 启用时需 feature oidc，mode = multi_tenant | [源码](../../server/crates/memoswish-auth/src/oidc_config.rs) |
| `oidc.providers[].allowed_hosts` | `Vec < String >` | `[]` | — | 启用时需 feature oidc，mode = multi_tenant | [源码](../../server/crates/memoswish-auth/src/oidc_config.rs) |
| `oidc.providers[].allow_private_network` | `bool` | `false` | — | 启用时需 feature oidc，mode = multi_tenant | [源码](../../server/crates/memoswish-auth/src/oidc_config.rs) |
| `oidc.providers[].algorithms` | `Vec < String >` | `["RS256"]` | — | 启用时需 feature oidc，mode = multi_tenant | [源码](../../server/crates/memoswish-auth/src/oidc_config.rs) |
| `oidc.providers[].apple_team_id` | `String` | `""` | — | 启用时需 feature oidc，mode = multi_tenant | [源码](../../server/crates/memoswish-auth/src/oidc_config.rs) |
| `oidc.providers[].apple_key_id` | `String` | `""` | — | 启用时需 feature oidc，mode = multi_tenant | [源码](../../server/crates/memoswish-auth/src/oidc_config.rs) |
| `oidc.providers[].apple_private_key` | `String` | `<secret; never resolved>` | — | 启用时需 feature oidc，mode = multi_tenant | [源码](../../server/crates/memoswish-auth/src/oidc_config.rs) |
| `feed.default_page` | `u32` | `10` | — | 所有构建 | [源码](../../server/crates/memoswish-feed/src/engine.rs) |
| `feed.max_page` | `u32` | `50` | — | 所有构建 | [源码](../../server/crates/memoswish-feed/src/engine.rs) |
| `feed.window_before` | `u8` | `3` | — | 所有构建 | [源码](../../server/crates/memoswish-feed/src/engine.rs) |
| `feed.window_after` | `u8` | `5` | — | 所有构建 | [源码](../../server/crates/memoswish-feed/src/engine.rs) |
| `feed.surprise_rate` | `f64` | `0.12` | — | 所有构建 | [源码](../../server/crates/memoswish-feed/src/engine.rs) |
| `feed.due_weight` | `f64` | `0.55` | — | 所有构建 | [源码](../../server/crates/memoswish-feed/src/engine.rs) |
| `feed.new_weight` | `f64` | `0.35` | — | 所有构建 | [源码](../../server/crates/memoswish-feed/src/engine.rs) |
| `feed.reinforce_weight` | `f64` | `0.1` | — | 所有构建 | [源码](../../server/crates/memoswish-feed/src/engine.rs) |
| `feed.recent_window` | `usize` | `20` | — | 所有构建 | [源码](../../server/crates/memoswish-feed/src/engine.rs) |
| `feed.scan_limit` | `u32` | `5000` | — | 所有构建 | [源码](../../server/crates/memoswish-feed/src/engine.rs) |
| `feed.desired_retention` | `f64` | `0.9` | — | 所有构建 | [源码](../../server/crates/memoswish-feed/src/engine.rs) |
| `feed.fsrs_parameters` | `Vec < f32 >` | `[]` | — | 所有构建 | [源码](../../server/crates/memoswish-feed/src/engine.rs) |
| `feed.signals.fast_swipe_ms` | `u32` | `1500` | — | 所有构建 | [源码](../../server/crates/memoswish-feed/src/signals.rs) |
| `feed.signals.reinforce_loops` | `u32` | `2` | — | 所有构建 | [源码](../../server/crates/memoswish-feed/src/signals.rs) |
| `feed.signals.slow_flip_ms` | `u32` | `8000` | — | 所有构建 | [源码](../../server/crates/memoswish-feed/src/signals.rs) |
| `feed.signals.idle_ms` | `u32` | `120000` | — | 所有构建 | [源码](../../server/crates/memoswish-feed/src/signals.rs) |
| `ai.base_url` | `Option < String >` | `null` | `MEMOSWISH_AI_BASE_URL` | 所有构建 | [源码](../../server/crates/memoswish-content/src/explain.rs) |
| `ai.api_key` | `Option < String >` | `<secret; never resolved>` | `MEMOSWISH_AI_API_KEY` | 所有构建 | [源码](../../server/crates/memoswish-content/src/explain.rs) |
| `ai.model` | `String` | `"gpt-4o-mini"` | `MEMOSWISH_AI_MODEL` | 所有构建 | [源码](../../server/crates/memoswish-content/src/explain.rs) |
| `ai.reasoning_effort` | `Option < ReasoningEffort >` | `null` | `MEMOSWISH_AI_REASONING_EFFORT` | 所有构建 | [源码](../../server/crates/memoswish-content/src/explain.rs) |
| `ai.budget.deployment_id` | `String` | `null` | — | 所有构建 | [源码](../../server/crates/memoswish-core/src/explanations.rs) |
| `ai.budget.provider_account` | `String` | `null` | — | 所有构建 | [源码](../../server/crates/memoswish-core/src/explanations.rs) |
| `ai.budget.pricing_version` | `String` | `null` | — | 所有构建 | [源码](../../server/crates/memoswish-core/src/explanations.rs) |
| `ai.budget.currency` | `String` | `null` | — | 所有构建 | [源码](../../server/crates/memoswish-core/src/explanations.rs) |
| `ai.budget.valid_until_ms` | `i64` | `null` | — | 所有构建 | [源码](../../server/crates/memoswish-core/src/explanations.rs) |
| `ai.budget.input_rate` | `i64` | `null` | — | 所有构建 | [源码](../../server/crates/memoswish-core/src/explanations.rs) |
| `ai.budget.output_rate` | `i64` | `null` | — | 所有构建 | [源码](../../server/crates/memoswish-core/src/explanations.rs) |
| `ai.budget.rate_denominator` | `i64` | `null` | — | 所有构建 | [源码](../../server/crates/memoswish-core/src/explanations.rs) |
| `ai.budget.tenant_limit` | `i64` | `null` | — | 所有构建 | [源码](../../server/crates/memoswish-core/src/explanations.rs) |
| `ai.budget.deployment_limit` | `i64` | `null` | — | 所有构建 | [源码](../../server/crates/memoswish-core/src/explanations.rs) |
| `ai.budget.provider_limit` | `i64` | `null` | — | 所有构建 | [源码](../../server/crates/memoswish-core/src/explanations.rs) |
| `ai.budget.unresolved_limit` | `i64` | `null` | — | 所有构建 | [源码](../../server/crates/memoswish-core/src/explanations.rs) |
| `ai.budget.cache_entry_bytes` | `i64` | `null` | — | 所有构建 | [源码](../../server/crates/memoswish-core/src/explanations.rs) |
| `ai.budget.cache_tenant_bytes` | `i64` | `null` | — | 所有构建 | [源码](../../server/crates/memoswish-core/src/explanations.rs) |
| `ai.budget.cache_deployment_bytes` | `i64` | `null` | — | 所有构建 | [源码](../../server/crates/memoswish-core/src/explanations.rs) |
| `ai.budget.cache_ttl_ms` | `i64` | `null` | — | 所有构建 | [源码](../../server/crates/memoswish-core/src/explanations.rs) |
| `privacy.hosted` | `bool` | `false` | — | 所有构建 | [源码](../../server/crates/memoswish-protocol/src/privacy.rs) |
| `privacy.notice_version` | `String` | `""` | — | 所有构建 | [源码](../../server/crates/memoswish-protocol/src/privacy.rs) |
| `privacy.terms_version` | `String` | `""` | — | 所有构建 | [源码](../../server/crates/memoswish-protocol/src/privacy.rs) |
| `privacy.privacy_url` | `String` | `""` | — | 所有构建 | [源码](../../server/crates/memoswish-protocol/src/privacy.rs) |
| `privacy.terms_url` | `String` | `""` | — | 所有构建 | [源码](../../server/crates/memoswish-protocol/src/privacy.rs) |
| `privacy.allowed_regions` | `Vec < String >` | `[]` | — | 所有构建 | [源码](../../server/crates/memoswish-protocol/src/privacy.rs) |
| `privacy.purpose_versions` | `BTreeMap < String , String >` | `{}` | — | 所有构建 | [源码](../../server/crates/memoswish-protocol/src/privacy.rs) |
| `legal.enabled` | `bool` | `false` | `MEMOSWISH_LEGAL_ENABLED` | 所有构建 | [源码](../../server/crates/memoswishd/src/legal.rs) |
| `legal.public_base_url` | `String` | `""` | `MEMOSWISH_LEGAL_PUBLIC_BASE_URL` | 所有构建 | [源码](../../server/crates/memoswishd/src/legal.rs) |
| `legal.acceptable_use_version` | `String` | `""` | `MEMOSWISH_LEGAL_ACCEPTABLE_USE_VERSION` | 所有构建 | [源码](../../server/crates/memoswishd/src/legal.rs) |
| `legal.effective_date` | `String` | `""` | `MEMOSWISH_LEGAL_EFFECTIVE_DATE` | 所有构建 | [源码](../../server/crates/memoswishd/src/legal.rs) |
| `legal.operator_name` | `String` | `""` | `MEMOSWISH_LEGAL_OPERATOR_NAME` | 所有构建 | [源码](../../server/crates/memoswishd/src/legal.rs) |
| `legal.operator_contact` | `String` | `""` | `MEMOSWISH_LEGAL_OPERATOR_CONTACT` | 所有构建 | [源码](../../server/crates/memoswishd/src/legal.rs) |
| `legal.report_contact` | `String` | `""` | `MEMOSWISH_LEGAL_REPORT_CONTACT` | 所有构建 | [源码](../../server/crates/memoswishd/src/legal.rs) |
| `legal.service_region` | `String` | `""` | `MEMOSWISH_LEGAL_SERVICE_REGION` | 所有构建 | [源码](../../server/crates/memoswishd/src/legal.rs) |
| `legal.shutdown_notice_days` | `u64` | `0` | `MEMOSWISH_LEGAL_SHUTDOWN_NOTICE_DAYS` | 所有构建 | [源码](../../server/crates/memoswishd/src/legal.rs) |
| `legal.retention.backup_max_age_days` | `u64` | `0` | `MEMOSWISH_LEGAL_BACKUP_MAX_AGE_DAYS` | 所有构建 | [源码](../../server/crates/memoswishd/src/legal.rs) |
| `legal.retention.access_log_days` | `u64` | `0` | `MEMOSWISH_LEGAL_ACCESS_LOG_DAYS` | 所有构建 | [源码](../../server/crates/memoswishd/src/legal.rs) |
| `legal.retention.expired_auth_metadata_days` | `u64` | `0` | `MEMOSWISH_LEGAL_EXPIRED_AUTH_METADATA_DAYS` | 所有构建 | [源码](../../server/crates/memoswishd/src/legal.rs) |
| `legal.retention.erasure_target_days` | `u64` | `0` | `MEMOSWISH_LEGAL_ERASURE_TARGET_DAYS` | 所有构建 | [源码](../../server/crates/memoswishd/src/legal.rs) |
| `diagnostic_forwarding.enabled` | `bool` | `false` | — | 所有构建 | [源码](../../server/crates/memoswishd/src/diagnostics.rs) |
| `diagnostic_forwarding.endpoint` | `String` | `""` | — | 所有构建 | [源码](../../server/crates/memoswishd/src/diagnostics.rs) |
| `diagnostic_forwarding.public_key` | `String` | `""` | — | 所有构建 | [源码](../../server/crates/memoswishd/src/diagnostics.rs) |
| `diagnostic_forwarding.purpose_version` | `String` | `""` | — | 所有构建 | [源码](../../server/crates/memoswishd/src/diagnostics.rs) |

## 环境覆盖映射

同一目标的变量按代码顺序优先选取。`MEMOSWISH_DATABASE_URL` 优先于 `DATABASE_URL`。JSON 变量覆盖整个数组。

| 环境变量 | 目标键 |
| --- | --- |
| `DATABASE_URL` | `database_url` |
| `MEMOSWISH_ACKNOWLEDGE_UNLIMITED` | `resource_policy.acknowledge_unlimited` |
| `MEMOSWISH_ADMISSION_BACKEND` | `admission.backend` |
| `MEMOSWISH_AGENT_PROPOSALS_PER_15_MINUTES` | `resource_policy.agent_proposals_per_15_minutes` |
| `MEMOSWISH_AI_API_KEY` | `ai.api_key` |
| `MEMOSWISH_AI_BASE_URL` | `ai.base_url` |
| `MEMOSWISH_AI_MODEL` | `ai.model` |
| `MEMOSWISH_AI_REASONING_EFFORT` | `ai.reasoning_effort` |
| `MEMOSWISH_BIND` | `bind` |
| `MEMOSWISH_CORS_ORIGINS_JSON` | `cors_origins` |
| `MEMOSWISH_DATABASE_URL` | `database_url` |
| `MEMOSWISH_DATA_DIR` | `data_dir` |
| `MEMOSWISH_HEALTH_BIND` | `health_bind` |
| `MEMOSWISH_IMPORT_STAGING_LIMIT` | `import_staging_limit` |
| `MEMOSWISH_JWT_SECRET` | `jwt_secret` |
| `MEMOSWISH_LEGAL_ACCEPTABLE_USE_VERSION` | `legal.acceptable_use_version` |
| `MEMOSWISH_LEGAL_ACCESS_LOG_DAYS` | `legal.retention.access_log_days` |
| `MEMOSWISH_LEGAL_BACKUP_MAX_AGE_DAYS` | `legal.retention.backup_max_age_days` |
| `MEMOSWISH_LEGAL_EFFECTIVE_DATE` | `legal.effective_date` |
| `MEMOSWISH_LEGAL_ENABLED` | `legal.enabled` |
| `MEMOSWISH_LEGAL_ERASURE_TARGET_DAYS` | `legal.retention.erasure_target_days` |
| `MEMOSWISH_LEGAL_EXPIRED_AUTH_METADATA_DAYS` | `legal.retention.expired_auth_metadata_days` |
| `MEMOSWISH_LEGAL_OPERATOR_CONTACT` | `legal.operator_contact` |
| `MEMOSWISH_LEGAL_OPERATOR_NAME` | `legal.operator_name` |
| `MEMOSWISH_LEGAL_PUBLIC_BASE_URL` | `legal.public_base_url` |
| `MEMOSWISH_LEGAL_REPORT_CONTACT` | `legal.report_contact` |
| `MEMOSWISH_LEGAL_SERVICE_REGION` | `legal.service_region` |
| `MEMOSWISH_LEGAL_SHUTDOWN_NOTICE_DAYS` | `legal.shutdown_notice_days` |
| `MEMOSWISH_MODE` | `mode` |
| `MEMOSWISH_MONTHLY_CARD_WRITES` | `resource_policy.monthly_card_writes` |
| `MEMOSWISH_MONTHLY_MCP_CALLS` | `resource_policy.monthly_mcp_calls` |
| `MEMOSWISH_MONTHLY_TTS_CHARS` | `resource_policy.monthly_tts_chars` |
| `MEMOSWISH_OAUTH_CLIENTS_JSON` | `oauth.pre_registered_clients` |
| `MEMOSWISH_OAUTH_DYNAMIC_REGISTRATION` | `oauth.dynamic_registration` |
| `MEMOSWISH_OAUTH_ENABLED` | `oauth.enabled` |
| `MEMOSWISH_OAUTH_ISSUER` | `oauth.issuer` |
| `MEMOSWISH_OAUTH_MCP_RESOURCE` | `oauth.mcp_resource` |
| `MEMOSWISH_OAUTH_PUBLIC_BASE_URL` | `oauth.public_base_url` |
| `MEMOSWISH_OBJECT_STORE` | `object_store.backend` |
| `MEMOSWISH_OIDC_ENABLED` | `oidc.enabled` |
| `MEMOSWISH_OIDC_ENCRYPTION_KEY` | `oidc.encryption_key` |
| `MEMOSWISH_OIDC_PROVIDERS_JSON` | `oidc.providers` |
| `MEMOSWISH_OIDC_PUBLIC_BASE_URL` | `oidc.public_base_url` |
| `MEMOSWISH_OIDC_RETURN_URIS_JSON` | `oidc.return_uris` |
| `MEMOSWISH_PASSWORD_PROFILE` | `password_profile` |
| `MEMOSWISH_PASSWORD_SOURCE_BURST` | `admission.password_source_burst` |
| `MEMOSWISH_PASSWORD_SOURCE_REFILL_SECS` | `admission.password_source_refill_secs` |
| `MEMOSWISH_PROFILE` | `profile` |
| `MEMOSWISH_REDIS_URL` | `admission.redis_url` |
| `MEMOSWISH_REGISTRATION_OPEN` | `registration_open` |
| `MEMOSWISH_ROLE` | `role` |
| `MEMOSWISH_S3_ACCESS_KEY_ID` | `object_store.s3.access_key_id` |
| `MEMOSWISH_S3_BUCKET` | `object_store.s3.bucket` |
| `MEMOSWISH_S3_ENDPOINT` | `object_store.s3.endpoint` |
| `MEMOSWISH_S3_PRESIGN_TTL_SECS` | `object_store.s3.presign_ttl_secs` |
| `MEMOSWISH_S3_PUBLIC_BASE_URL` | `object_store.s3.public_base_url` |
| `MEMOSWISH_S3_REGION` | `object_store.s3.region` |
| `MEMOSWISH_S3_SECRET_ACCESS_KEY` | `object_store.s3.secret_access_key` |
| `MEMOSWISH_SEED_DEMO` | `seed_demo` |
| `MEMOSWISH_SMTP_FROM` | `smtp.from` |
| `MEMOSWISH_SMTP_HOST` | `smtp.host` |
| `MEMOSWISH_SMTP_PASSWORD` | `smtp.password` |
| `MEMOSWISH_SMTP_USERNAME` | `smtp.username` |
| `MEMOSWISH_TENANT_ASSET_QUOTA_BYTES` | `tenant_asset_quota_bytes` |
| `MEMOSWISH_TENANT_IMPORT_QUOTA_BYTES` | `tenant_import_quota_bytes` |
| `MEMOSWISH_TTS_ENGINE` | `tts.default_engine` |

## CLI 与日志环境入口

名称来自 Clap 参数属性及实际 EnvFilter 默认环境入口，Token 字段仅列出名称。

| 环境变量 | CLI / 日志字段 |
| --- | --- |
| `MEMOSWISH_CONFIG` | `config` |
| `MEMOSWISH_TOKEN` | `token` |
| `RUST_LOG` | `EnvFilter` |

## 保留维护策略文件

`retention-sweep --policy` 读取独立 JSON，以下字段均为必填，不属于 daemon TOML 或环境覆盖。未知字段、版本及越界期限会拒绝；不从隐私合同占位符推导默认期限。

| 键 | Rust 类型 | 默认值 | 环境变量 | 使用条件 | 来源 |
| --- | --- | --- | --- | --- | --- |
| `version` | `u32` | `<required>` | — | embedded 或 maintenance；显式策略文件 | [源码](../../server/crates/memoswish-core/src/maintenance.rs) |
| `api_metadata_after_expiry_seconds` | `i64` | `<required>` | — | embedded 或 maintenance；显式策略文件 | [源码](../../server/crates/memoswish-core/src/maintenance.rs) |
| `failed_tts_payload_after_schedule_seconds` | `i64` | `<required>` | — | embedded 或 maintenance；显式策略文件 | [源码](../../server/crates/memoswish-core/src/maintenance.rs) |
