# 依赖与安全例外

在仓库根运行 `make supply-chain-check`。第一步核对[结构化例外](exceptions.json)的截止时间、锁定版本、直接依赖和对应的 [cargo-deny 配置](../../deny.toml)。第二步使用 cargo-deny 0.20.2 检查整个 Rust 工作区的安全公告、重复依赖、许可和来源。

发布维护者负责台账中的 SQLite、Chrono 公告例外与 xxhash-rust、libfuzzer-sys 许可例外。RSA 公告例外已随 OIDC 验签迁移撤销。到达 `expires_at` 的 UTC 时刻，检查即失败。Chrono 例外只覆盖台账所列的停止维护公告、版本和依赖关系，其他公告仍按默认规则检查。

审查例外时，记录实际受影响的路径、缓解措施、上游状态和移除条件。过期或依赖关系变化时重新审查。[第三方清单](../licensing/README.md)另列 Dart 包及原生库的分发义务。

服务端发布工作流按架构执行冒烟测试，并核验容器镜像的 SBOM 和来源证明。镜像属于[二级支持](../design/editions.md#社区版-10-分发与支持)。

服务端锁定 `serde_json` 1.0.157，包含 RUSTSEC-2026-0649 和 RUSTSEC-2026-0650 的修复。完整 Cargo 和 Pub 依赖版本见[许可清单](../licensing/README.md)。

## 后量子密码 / Post-quantum posture

公开实例的 TLS 1.3 可与支持的对端协商 X25519MLKEM768，将 X25519 与 ML-KEM-768 组合用于密钥交换。服务端出站 HTTPS 首选该组，并保留经典组以连接旧对端。第一方 JWT 用 HS256（HMAC-SHA-256）认证；当前 App 会话使用不透明的随机令牌。OIDC 提供者、Android APK 和 Sigstore 的签名仍取决于各自的签发与验证平台。ML-DSA 的 JOSE 编码已于 2026 年 5 月发布为 RFC 9964。待提供者和 JOSE 库可互操作后，计划通过 AWS-LC 接入并验证密钥轮换。[RFC 9964](https://www.rfc-editor.org/info/rfc9964/)

The public instance negotiates X25519MLKEM768 with compatible TLS 1.3 peers. Outbound HTTPS prefers that hybrid key exchange and retains classical fallback. First-party JWTs use HMAC-SHA-256 (HS256), and current app sessions use opaque random tokens. Post-quantum signatures for OIDC, APKs and Sigstore depend on each issuer and verification platform. RFC 9964 specifies ML-DSA for JOSE. Adoption through AWS-LC will follow interoperable provider and JOSE library support, including key rotation tests. [RFC 9964](https://www.rfc-editor.org/info/rfc9964/)
