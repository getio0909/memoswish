# 第三方许可与再分发

[锁定依赖清单](inventory.json)记录精确版本和来源。[第三方声明](../../THIRD_PARTY_NOTICES.txt)收录许可原文。Flutter 包的许可选择见 [pub-decisions.json](pub-decisions.json)，原生音频组件见 [SoLoud 说明](flutter_soloud-5.2.3.md)，听写与跟读的模型和运行库见[单独一页](practice-models.md)。

## MPL 与多许可证选择

Memoswish 自身继续按根目录 Apache-2.0 许可证分发。`deny.toml` 允许 Apache/MIT/BSD/ISC/Zlib/Unicode/CDLA 及 MPL-2.0，并拒绝只能选择 GPL/AGPL/LGPL 的依赖。`priority-queue` 选择 MPL-2.0，`r-efi` 选择 MIT；`ring` 的 Apache-2.0 AND ISC 两组文本都保留。精确版本与实际文本见生成清单。

分发二进制时一并交付本页、清单与 THIRD_PARTY_NOTICES.txt。清单中每个 Cargo source URL 都是相应版本完整 `.crate` 源码包的下载地址，接收者可按该地址取得 MPL covered files。发布者同时归档这些源包，并把归档与下载方式随二进制提供；若修改 covered files，应将修改后的相应文件按 MPL-2.0 提供，保留原始归属、许可和修改说明。MPL 说明依据 [Mozilla FAQ](https://www.mozilla.org/en-US/MPL/2.0/FAQ/)及[MPL-2.0 原文](supplemental/MPL-2.0.txt)。

## eSpeak NG 与容器

[现有 Dockerfile](../../server/deploy/Dockerfile) 默认 `WITH_ESPEAK=1`，通过 Debian 包分发 eSpeak NG。eSpeak NG 使用 GPL-3.0-or-later，Memoswish 通过独立命令调用。容器发布者须保留 `/usr/share/doc/espeak-ng*/copyright`、相关库的版权和许可文件，以及 `/usr/share/common-licenses/GPL-3`。具体组件许可依据镜像中实际安装包，包含 espeak-ng-data 与 libespeak-ng 等依赖。来源为 [eSpeak NG COPYING](https://raw.githubusercontent.com/espeak-ng/espeak-ng/1.52.0/COPYING)。

每次发布在最终镜像上保存以下信息，并随镜像摘要归档。

```sh
dpkg-query -W -f='${binary:Package}\t${Version}\t${source:Package}\t${source:Version}\n'
```

用对应 Debian 仓库的 `deb-src` 和每个精确 source version 执行 `apt-get source source-package=source-version`，取得 `.dsc`、原始 tarball 及 Debian 补丁；记录仓库或 snapshot 地址并校验摘要。将完整对应源码与构建材料放到接收者可访问的发行下载位置，与镜像同时提供、明确关联镜像 digest；上游主页链接无法代替精确对应源码。GPL 随附许可和源码分发规则依据 [GPLv3 §6](https://spdx.org/licenses/GPL-3.0-only.html)。

Flutter 原生 CocoaPods、Gradle、字体、语音模型与系统库依照实际发行产物继续清点；pub 清单覆盖 Dart/Flutter 包发布内容。发布时另外保存 Flutter SDK 的 license/notice 产物，并核对 `flutter build` 附带的许可证。Piper 或第三方声音模型须各自核对许可后再加入发行。

## 字体

App 内置霞鹜文楷 Lite Medium（LXGW WenKai Lite），来自 [lxgw/LxgwWenKai-Lite](https://github.com/lxgw/LxgwWenKai-Lite)，许可为 SIL Open Font License 1.1。字体文件保持原样分发，不裁剪、不改名：许可保留了字体名称，改动后的文件不能沿用。许可全文 `assets/fonts/OFL.txt` 随 App 一起打包。

## 安全公告

cargo-deny 固定 0.20.2，运行 advisories、bans、licenses、sources 全部检查，advisories 使用实时 RustSec 数据，yanked 与漏洞失败，未维护公告按 workspace 范围报告。来源限制为 crates.io，无 git 来源例外。
