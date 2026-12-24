# 第一次读 Memoswish

Memoswish 是一款刷卡学习应用，以 Apache-2.0 许可开源。上下滑动换卡，翻面看解释；卡片语音有逐词时间戳时，可以跟着高亮阅读。停留、翻面、滑动等操作会为 FSRS 提供复习线索，学过的卡会再次出现。你可以从自己的卡组开始，也可以在社区找一组卡，试刷几张再加入个人库。

Memoswish 有自己的交互设计。在学习流中，默认可以一直读、听、滑。近期决定包括可选的「没记住」反馈、跟随卡片的听读模式，以及由用户选择来源的 AI 辅助。当前功能见[功能地图](FEATURE_MAP.md)。这些方向如何取舍，见[产品原则与近期决定](adr/0088-product-principles-and-near-term-decisions.md)。

## 卡片怎样来到手机

- **App** 用 Flutter 显示学习流、个人库和社区。它会缓存卡片和素材，离线时把学习反馈放进当前账户的待同步队列。
- **Rust 服务端** 管理卡片、账户、媒体、学习排程和社区。自托管时可选 SQLite 或 PostgreSQL。同一服务也能按公共实例方式部署，提供公开浏览、注册、分享页和治理。
- **HTTP JSON 契约** 是 App 与服务端之间的约定。Rust 生成 Schema 和样例，两端据此测试。
- **MCP** 让获授权的工具可以创建内容、查询、提交发布提案等。社区提案由有权限的人员确认。公开的内容是发布快照，加入个人库后，在自己的工作区学习。

要查某项功能的设计、代码和测试，打开[功能地图](FEATURE_MAP.md)。想了解服务端如何组装，见[全栈架构](architecture.md)。

## 改动怎样进入主线

提交问题或补丁前，请阅读[贡献指南](../CONTRIBUTING.md)。[当前设计](design/README.md)说明实现，[架构决策](adr/)解释取舍，[测试指南](testing.md)列出验证入口。

## 注册社区账户

从公共网站的注册链接或 App 的连接页开户。阅读当前隐私告知和服务条款，选择支持的地区并确认已达到该地区的法定成年年龄。使用邮箱格式的登录 ID 和口令登录 App。如果从 MCP 客户端跳到注册页，开户后点返回链接，登录并确认授权。[MCP 连接指南](mcp.md) · [公共实例运行说明](operations/public-instance.md)

## 经常遇到的词

| 词 | 含义 |
| --- | --- |
| 学习流 / Study feed | 连续滑动的卡片页，只包含本人的卡片和已加入的卡组。社区预览在社区页单独浏览。 |
| FSRS | 间隔重复算法，根据学习反馈安排下次复习。 |
| 工作区 / tenant | 卡片和权限的隔离范围。一个账户可以按成员身份进入工作区。 |
| 社区副本 / fork | 加入个人工作区的卡组，保存来源和版本信息。 |
| DeckPack | Memoswish 的卡组交换格式，便携版本可携带素材。 |
| MCP | Model Context Protocol，供授权工具使用服务端能力的接口。 |
| CAS | Compare-and-set，写入时检查预期修订，避免覆盖并行修改。 |
| ADR | Architecture Decision Record，记录决定、原因与适用范围。 |

*English summary. Memoswish is an open-source swipe-to-learn app. Use the [feature map](FEATURE_MAP.md) to find the design, code and tests for a capability.*
