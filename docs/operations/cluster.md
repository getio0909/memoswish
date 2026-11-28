# 多实例部署与升级

准备专用 PostgreSQL、Redis 和私有 S3 桶，并给各角色提供一致的共享配置。迁移使用直连 PostgreSQL 的管理连接。连接池预算应覆盖所有副本、升级期间同时在线的进程和 migrator 的额外连接。

升级前先停止流量，排空 API 与 worker，记录尚未完成的任务并冷备份。运行与新版本配套的 migrator，核对迁移账本后再启动 worker、maintenance 和 API。恢复时使用匹配的二进制、原密钥和数据库。

[角色配置与命令](deployment.md) · [维护调度](maintenance-scheduling.md) · [探针与关停](lifecycle-probes.md) · [指标](metrics.md)
