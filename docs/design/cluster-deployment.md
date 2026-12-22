# 集群部署

单实例使用进程生命周期的安装目录锁。横向部署把 API、worker、maintenance 和 migrator 分开。API 接收请求，worker 领取持久任务（包括 API 交接的外部解释），maintenance 收尾擦除与保留任务；只有 migrator 能迁移数据库并初始化共享资源。

运行角色先核对规范迁移历史和共享配置身份，再接受流量。数据库 claim 和提交时的所有权检查可防止过期 worker 发布结果。对象存储必须支持条件写入，并能按精确版本读取和删除。共享对象 `shared/deployment-v4.resource-policy.sha256` 绑定三个租户月度上限和每账户提案上限。迁移进程或通过现有身份校验的首个副本以条件写入建立摘要。并发启动的副本核对已记录的摘要，配置不匹配则停止启动。更新上限时，停止所有副本并按[资源策略变更步骤](../../server/README.md#资源策略)运行迁移命令。

部署步骤见[角色配置](../operations/deployment.md)，关停与健康状态见[探针说明](../operations/lifecycle-probes.md)。
