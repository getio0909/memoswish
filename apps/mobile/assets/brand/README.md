# 品牌图形

图形以 [master.svg](master.svg) 为源。使用 Python 3、Inkscape 和项目内的生成工具，在仓库根运行 `make -f apps/mobile/tool/brand.mk brand`。用 `make -f apps/mobile/tool/brand.mk brand-check` 核对输出和测试。

Android 使用 `@mipmap/ic_launcher`，iOS 的 `Runner` 和 `community` scheme 共用 `AppIcon` 图标集。[生成清单](generated.json)记录各平台图标及 Flutter 品牌标记的摘要。
