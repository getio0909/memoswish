# 社区卡组与公共实例

社区展示可见的卡组版本及署名。用户可以浏览目录、打开公开分享页、试刷三张卡，再把选定版本加入自己的工作区。概念搜索会匹配卡组元数据和卡片内容，并返回命中证据。访客可访问公开预览和限流搜索。旧客户端和普通目录请求仍按原有认证及能力约定处理。[社区线协议](../protocol.md) · [ADR 0084](../adr/0084-community-concept-search.md)

公开学习流预览与个人学习投递相互独立。预览没有可用于 FSRS 的回执。App 的学习流只投递个人内容，社区卡片在社区页用 `mode=discover` 单独浏览。旧版 App 仍可请求混排页，开启「只看自己的知识」后不再包含社区预览。复制以公开作品、目标版本和工作区为依据，并保存署名。原地更新按稳定卡身份保留匹配卡的学习历史，差异预览会列出新增、修改、归档或保留本地的卡。加入前的重叠提示只显示当前账户在目标工作区中可验证归属的卡组。[ADR 0083](../adr/0083-in-place-community-fork-updates.md) · [ADR 0086](../adr/0086-community-update-previews-and-overlap-alerts.md)

发布件是独立快照，发布更新会形成新版本。个人 MCP 可创建发布提案，但最终发布须经有权限的人确认。逐卡报告指向学习者实际看到的公开版本及卡片。作者可查看待处理报告组，运营者可对照原版快照和纠错版本核对处置。[ADR 0085](../adr/0085-community-card-reports.md)

共享实现位于[服务端社区 HTTP](../../server/crates/memoswishd/src/community.rs)、[社区仓储](../../server/crates/memoswish-storage/src/community/)和 [App 社区界面](../../apps/mobile/lib/presentation/community/)。服务端[社区 HTTP 用例](../../server/crates/memoswishd/src/tests/community.rs)和 App [社区页面测试](../../apps/mobile/test/widget/community_screen_test.dart)覆盖相应入口。部署、注册与回退见[公共实例运行说明](../operations/public-instance.md)。
