# 品牌图形

图形以 [master.svg](master.svg) 为源。使用 Python 3、Inkscape 和项目内的生成工具，在仓库根运行 `make -f apps/mobile/tool/brand.mk brand`。用 `make -f apps/mobile/tool/brand.mk brand-check` 核对输出和测试。

Android 使用 `@mipmap/ic_launcher`，iOS 的 `Runner` 和 `community` scheme 共用 `AppIcon` 图标集。[生成清单](generated.json)记录各平台图标及 Flutter 品牌标记的摘要。

母版画布为 108 单位，包含底色和三个图层。前景与单色图层供 Android 自适应图标和启动画面使用，须留在直径 66 单位的安全圆内。其余位图按中央 72 单位导出；32 px 及以下改用笔画更粗的 `small` 图层。Android 11 及更早版本的启动窗口使用 `brand_launch` 深色，不随图标底色改变。
