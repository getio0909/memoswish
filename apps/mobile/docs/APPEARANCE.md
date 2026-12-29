# 本机外观

设置中的主题支持浅色、深色、跟随系统。默认跟随系统，MaterialApp 同时配置配对主题，系统亮度事件实时生效。外观主题偏好按发行命名空间保存在本机 preferences，切换立即呈现。主题切换没有补间动画，页面及学习动画继续遵守现有 reduced-motion 策略。

背景是卡片下面的桌面，有天空（默认）、玫瑰、海洋、森林四种颜色和系统图库图片。图片可调整调暗与模糊。学习、社区和我的三页透出桌面，其他页面是盖在上面的白纸；对话框、抽屉、编辑器使用主题表面。文本、字幕、表格、统计与初始连接页使用当前主题语义颜色。代码块使用配对浅色/深色底板及语法主题，已挂载块随亮度切换更新缓存，保留原文、行号、语言标签、强调行和渲染预算回退。

## 可读性

Material ColorScheme 使用品牌红种子，浅色使用 high contrast，深色使用 medium contrast，浅色主色为深红，深色主色为浅红。任意卡片强调色先按 7∶1 对比度修正。卡片协议背景经主题遮罩处理，协议图片保持低透明度。图片上盖一层桌面颜色，浅色主题 75%，深色主题 80%，说明文字同时换成更接近墨色的字，图片调暗在主题遮罩下方使用独立黑色层，这层颜色的浓度固定，以保证次要文字与控件在极端图片上达到 AA。颜色测试计算黑、白、高饱和背景的合成对比度，字幕未读词使用 onSurfaceVariant。

## 图片归属和清理

复用 AccountScope 的服务器、租户、用户身份编码，凭据刷新不会改变背景所有权。图片通过 image_picker 从图库选择，关闭完整元数据请求，限制输入字节/像素数量。将长边缩至最多 2048 像素，解码首帧后重新编码 PNG，保存到独立、按发行隔离的应用目录，记录随机文件名。PNG 写入失败时删除本次 UUID 目标，包括已创建的部分文件，保留已提交图片和无关文件。文件不进入资产、导出、HTTP 或上传仓储。

Android 继续禁用系统备份。iOS 使用应用缓存目录，排除系统云备份，系统回收缓存后回退主题背景。Android 复用系统 Photo Picker 契约，将 URI 有界复制到专用缓存目录；消费、取消、失败和 lost-data 恢复完成后清理目录中的全部副本。原生状态按 `NONE → LAUNCHED → RECEIVED → COPYING → COMPLETED | CANCELLED | FAILED` 写入应用私有 preferences，收到结果时同步提交 RECEIVED，完成副本同步落盘后提交 COMPLETED。同进程 Activity 重建保留在途 LAUNCHED，进程重启须有匹配请求编号的 pending bundle 才继续等待，冷启动孤立 LAUNCHED 立即取消并清理。Activity 的中间或重复 resume/pause 均保留请求。用户发起新选择时替换旧启动，持久递增的 request code 拒绝旧结果，取消先持久记录 CANCELLED 并关闭结果准入，再等待串行复制所有者并清理。排队或正在复制的所有者保持取消终态，正常排空和进程重启均清理该副本。已交付结果继续由同进程复制所有者完成，过期 bundle 不能覆盖接收、复制或终态。Activity 共用同进程复制所有者及恢复回调，进程重启则将遗留 RECEIVED/COPYING 终结为失败并删除部分副本，保留 Dart 已提交的旧背景；完整副本继续由 Dart 校验归属和解码。取消和失败恢复返回空结果。升级前 image_picker 的 lost-data 原图路径保留到消费与文件清理完成，恢复沿用 Dart 解码，清理精确原图与缩放图后清除原生记录。iOS 清理 Foundation cache 与 NSTemporaryDirectory 两处 picker 命名副本。桌面选择的原始文件保留。图库源文件不进入本机清理范围。缓存目录与云备份行为依据 [Apple 文档](https://developer.apple.com/documentation/foundation/optimizing-your-app-s-data-for-icloud-backup)。

重置背景、退出登录或切换身份会使进行中的选择失效并删除私有副本，清理接入 SessionResources 账户退役屏障。同范围凭据刷新继续排空凭据资源，保留背景和有效 picker 归属；刷新失败或恢复为账户根身份时执行账户清理。文件操作串行化，晚到图片不能恢复已清除背景。背景准备复用已有会话恢复 Future，在恢复确定归属后激活已提交背景，启动 Future 随即完成。Android picker 恢复异步处理，结果到达后检查世代与账户范围；等待期间可发起新选择。被替换操作的完成回调继续拒绝发布；iOS 操作持有返回的唯一 picker 路径，结果到达后通过串行队列精确删除自己的副本，包括重置或退役扫描完成后才创建的文件。该清理保持新操作的文件与 pending 归属。Android 由原生取消屏障排空旧复制所有者，再开放下一操作。恢复等待期间保留同一身份的图片文件。拒绝恢复副本时保留已提交背景的偏好和文件，清理被拒绝副本及 pending 归属。已提交图片缺失时仍回退默认背景。初始化回收未提交副本，Android 通过持久 pending scope 检查恢复的 picker 结果，归属不符时丢弃。背景模式、遮罩和模糊只保存本机偏好，主题模式继续按设备保存。

## 验证

[appearance_test.dart](../test/widget/appearance_test.dart) 覆盖系统亮度变化、手动模式、偏好重载、选择/取消/非法数据、重置及身份退役晚到结果、文件删除和极端背景对比度。[picker_copies_test.dart](../test/data/picker_copies_test.dart) 覆盖 iOS 两处目录、Android 原图/缩放图、重启恢复归属与无关文件保留。[content_rendering_test.dart](../test/widget/content_rendering_test.dart) 覆盖代码块挂载期间切换主题及全部 token 样式对比度。原有设置、语言、会话隔离测试通过注入本机外观存储运行。
