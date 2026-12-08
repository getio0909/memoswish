# 共享本地化、阅读与操作基础设施

移动端界面与验收基准见[界面规范](../../../docs/design/ui-standards.md)。

## 文案与生成

[中文目录](../lib/presentation/l10n/app_zh.arb)与[英文目录](../lib/presentation/l10n/app_en.arb)是已迁移文案的事实来源。目录覆盖现有 S 文案库存，包含占位符、用途选择、数量、日期和百分比格式。卡片正文、提供者名称及服务端诊断消息保持原始含义。

新文案使用 ARB 和 `stringsOf(context)`。旧 `core/strings.dart` 及兼容 API 已移除；连接、卡组、统计、解析和操作结果保留类型化状态，展示时按当前语言解析。生成器、intl 与 Flutter 本地化只进入 presentation，core/domain/engine 保持原有依赖边界。SDK 自动生成的上游注释保留原样。

[语言解析](../lib/presentation/l10n/localization.dart)归一化 zh/en 的地区变体，其他或损坏标签回退中文，已有设置存储格式保持兼容。`MemoswishApp` 安装完整 Material、Cupertino 和 Widgets 委托。切换语言重建文案，不重新创建 Navigator 或会话。信息流错误保留类型并按展示时的语言映射，音频恢复读取类型化中断字段。

## 卡片与阅读

紧凑卡面继续使用纵向刷卡。显式“阅读完整内容”按钮打开[独立阅读页](../lib/presentation/feed/reader_screen.dart)，直接读取已加载快照，两个卡面、字幕、标签、属性与全部块可纵向滚动并选择。原文开关提供未截断源内容，无需 AI 请求。阅读页注册现有 SessionResources 退役入口，退役时清空展示并释放焦点，正常应用同时关闭私有路由。

[布局令牌](../lib/presentation/layout/reading_layout.dart)使用 48 logical pixels 的操作触达下限、760 的最大阅读宽度和窄屏内边距。横屏采用侧边可滚动操作区，竖屏操作区换行。文字始终遵循 TextScaler。紧凑卡面允许裁剪超长预览，完整内容通过阅读入口访问。代码和表格各自支持横向滚动。

## 输入与语义

[共享操作约定](../lib/presentation/accessibility/study_actions.dart)由 Material 按钮提供 Tab/Shift-Tab 遍历、Enter/Space 激活、标签及标准 tap 语义。局部快捷键如下。

| 快捷键 | 操作 |
| --- | --- |
| Alt+↑ / Alt+↓ | 上一张 / 下一张 |
| Alt+F | 翻转 |
| Alt+S | 重点收藏 |
| Alt+E | AI 解析 |
| Alt+H | 隐藏，宿主提供回调时可用 |
| Alt+R | 阅读完整内容 |

按钮、快捷键和手势复用宿主捕获的卡片/世代回调。导航通过原控制器和 viewport，按键或按钮产生的速度为零。编辑框、输入法组合、阅读页文本选择和模态路由保留输入优先级，快捷键忽略 repeat。预加载卡片退出焦点及语义树，隐藏卡面不参与遍历，切换活动卡片后焦点进入新卡片。

收藏接口沿用当前加重点行为。解析按钮继续走现有隐私和预算检查。阅读入口不触发解析。karaoke 只暴露稳定整句语义，逐字高亮子树不重复播报，也不注册 liveRegion。翻转、爱心及字幕动效遵循减少动态效果设置。

## 受控渲染与预算

[块分发](../lib/presentation/feed/widgets/code_block.dart)复用 flutter_markdown_plus、flutter_math_fork 和 re_highlight。Markdown 支持标题、强调、列表、引用、围栏代码与表格。受控图片 builder 对所有内嵌图片显示替代文字，typed ImageBlock 继续走已验证的范围缓存。typed 与 Markdown 链接共用 `policyDestination` 和可注入 `policyLauncherProvider`，仅允许通过校验的 HTTPS 地址，浏览器不接收 API 凭据。原始 HTML 按 Markdown 数据处理。

[渲染预算](../lib/presentation/feed/widgets/rendering_budget.dart)是本地富文本展示预算，超过后显示完整原文。

| 类型 | 输入边界 |
| --- | --- |
| Markdown | 16,384 UTF-16 code units，块前缀、段落内强调/链接的保守嵌套上界及实际 AST 元素深度最多 32 |
| 高亮 | 8,192 UTF-16 code units，最多 200 行、每行最多 512 code units，显式注册 bash/dart/javascript/json/python/rust |
| TeX | 2,048 UTF-16 code units，花括号深度最多 32，最多 100 次宏展开 |
| typed 表格 | 最多 400 个布局单元，额外列完整保留 |

高亮对整段源码解析后按行拆分样式，保留 CRLF、Unicode、多行 token、行号及高亮行底色。未知语言降级原始代码。公式通过 TextScaler 缩放基础字号，并关闭依赖的重复线性缩放。错误公式显示本地化提示及源文本，异常信息不进入 UI。

Markdown 在递归解析前扫描空格或制表符分隔的引用、列表、任务框、脚注定义前缀及跨行强调/链接标记；缩进按列、同段落的兄弟强调也保守计入上界，因此密集但浅层的内容也可能回退。[受限渲染适配器](../lib/presentation/feed/widgets/bounded_markdown.dart)复用现有公开 Document/MarkdownBuilder API，在构建前以显式栈再次核验混合 AST 深度，并在同一同步边界捕获解析及构建的所有抛出值（包括 Error）。预算超限或失败均保留完整原文，不展示依赖异常；半途创建的链接手势立即释放。紧凑卡片与阅读页共用此路径。

## 应用显示名称

产品名统一在 [brand/names.json](../../../brand/names.json) 维护。在 `apps/mobile/` 运行 `node tool/l10n.mjs --generate`，同步 ARB 的 `appName` 和 `brand`，并更新 Flutter 本地化、Android 的 `product_name.xml`、iOS 和 macOS 的 `InfoPlist.strings`、iOS 默认显示名配置以及 Linux 和 Windows 的标题头文件。运行 `node tool/l10n.mjs --check` 核对生成文件。

## 社区卡组试学

目录的发现和关注使用独立标签页。搜索和语言、话题筛选保留在列表错误上方，重试保留当前搜索条件。点卡片标题或正文可打开预览，加入、继续和更新仍使用各自的按钮。“只看自己的知识”由设置的学习偏好同步到账户。

卡组预览按标题、学习简介、作者与语言及张数、样卡、开始学习和查看全部的顺序排布。试学使用公开快照的前至多三张卡。横向滑动和上一张、下一张共用页码，点卡面或按钮可查看答案。命令可原样复制。仍可在 200% 字号下纵向滚动长卡面，减少动态效果时用按钮翻页或翻面会直接切换。完整简介、来源、署名、权利声明及修改说明可在“来源与许可”展开。

已登录用户读取目录详情接口，访客直接使用匿名首刷已提供的公开快照。试学的翻面和翻页保存在界面内，不创建学习会话、反馈或 FSRS 记录。访客点“开始学习”才保存带卡组版本的登录意图。加入后从新进度开始。更多菜单保留关注、复制链接和既有的账户审核操作。
