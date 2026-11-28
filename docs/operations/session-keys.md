# 第一方会话、密钥轮换与恢复

opaque access 默认有效 900 秒，会话族默认 30 天。刷新不会延长会话族期限。迁移旧 JWT 时，在所有副本设置相同的固定 UTC 截止时间 `sessions.legacy_verify_until`，保留密钥并验证旧凭据在截止后被拒绝。

## 轮换

先按 [冷备份](backup-restore.md) 停机备份数据库、有效配置和资产；不要使用脱敏的 config 输出充当密钥备份。在安装目录使用现有 memoswishd 可执行文件，密钥只写入指定新配置，不打印。

```bash
memoswishd --config memoswishd.toml rotate-keys --id rotation-20261107 --output memoswishd.rotated.toml
```

该命令独占创建 0600 输出并保留全部旧 key，原配置不变。JWT active ID 和 AEAD active ID 一起更换，各自使用独立随机 key。所有副本配置同一 keyring 后再接入流量。kid-less JWT 仍只使用原 jwt_secret；kid 命中保留 jwt_keys，未知 ID 不回退。

OIDC 的 encryption_keys 是 ID → {secret, verify_until}；active encryption_key_id 不设退役时间。旧 encryption_key 只处理未加版本的密文，legacy_encryption_until 为其固定退役截止。新写 `v1.<kid>.<nonce+ciphertext>`，认证 version/kid/原 context。密钥重用到其他 context 会被拒绝。

配置新 key 后，在无并行旧写入者的维护窗口，使用支持 OIDC 的构建执行：

```bash
memoswishd --config memoswishd.rotated.toml reencrypt-keys
```

按表和主键每批至多 100 行，批次持注册锁；转换 attempt、handoff、pending link、身份撤销凭据、擦除 job（包括嵌套凭据）。失败中止当前批，旧 key 仍可解密；修复后重跑。已使用 active key 的密文保持不变，命令幂等。不能把命令开始或一次成功当成可以销毁所有历史 key 的证据：先停止旧副本写入、重跑到无变化、检查可恢复备份仍需的 key，并处理旧数据保留期限，再删除旧 key 或设置绝对 verify_until。不要在仍需重加密时提前设过期时间。

## 备份与撤销恢复

冷备份 snapshot-config 序列化完整 JWT/AEAD keyring、legacy 截止及 sessions 配置；数据库保存账户世代、族撤销与已消费父证据，普通重启不重置。密钥配置和数据库必须来自同一恢复点，恢复演练后确认旧 refresh 重放仍返回 401。旧备份可能早于安全撤销：怀疑凭据泄露时，在恢复后沿既有账户安全事件提升账户世代，强制全部第一方会话重登；不要以更换 AEAD key 代替会话撤销。恢复旧备份所需的历史解密 key 要按备份保留策略单独保管。
