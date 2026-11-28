# 集群部署

单实例使用进程生命周期的安装目录锁。横向部署把 API、worker、maintenance 和 migrator 分开。API 接收请求，worker 领取持久任务，maintenance 收尾擦除与保留任务；只有 migrator 能迁移数据库并初始化共享资源。

运行角色先核对规范迁移历史和共享配置身份，再接受流量。数据库 claim 和提交时的所有权检查可防止过期 worker 发布结果。对象存储必须支持条件写入，并能按精确版本读取和删除。部署步骤见[角色配置](../operations/deployment.md)，关停与健康状态见[探针说明](../operations/lifecycle-probes.md)。
