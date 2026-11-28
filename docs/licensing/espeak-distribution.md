# 外部 eSpeak、语音与模型分发

Memoswish 使用子进程参数调用单独安装的 eSpeak NG 可执行程序。社区服务端归档和原生部署 bundle 只包含 Memoswish、自有 starter 和 BGM 合成代码，engine/voice/model 列表明确为空。安装者可以从自己的操作系统软件源安装 engine。本仓未复制或链接 eSpeak 的 GPL 实现。

发行者若把 eSpeak NG、libespeak-ng、espeak-ng-data 或其他声音/模型一起交付，须另作逐组件分发审核。Memoswish 的 Apache-2.0 许可适用范围由项目源码决定。逐项保留 engine、库、voice、字典、模型的实际许可、上游版权与 NOTICE，记录精确包版本、源包版本、补丁、来源仓库/snapshot 和二进制/源码 SHA-256。单独命令边界仍须履行所交付 engine/数据的许可义务。[固定版本 eSpeak NG COPYING](https://raw.githubusercontent.com/espeak-ng/espeak-ng/1.52.0/COPYING)

Debian 打包时，保存最终环境的 `dpkg-query -W -f='${binary:Package}\t${Version}\t${source:Package}\t${source:Version}\n'` 输出及 `/usr/share/doc/<实际包>/copyright`、`/usr/share/common-licenses/GPL-3`。通过相同仓库的 deb-src 或对应 snapshot，以 `apt-get source <source-package>=<source-version>` 获取 `.dsc`、原始 tarball、Debian 补丁、构建/安装脚本与必要构建材料。验证 `.dsc` 校验和，再把完整对应源码连同许可、修改说明、取得方法随该版本产物提供。选择网络分发时，同一发行下载位置同时提供精确对应源码，明确关联最终二进制或镜像 digest，接收者无须维护者私有凭据。发行流程采用直接提供对应源码的路径。[GPLv3 原文第 6 节](https://spdx.org/licenses/GPL-3.0-only.html)

第三方 voice、model、字体及 starter/media 必须有独立的来源/版本/摘要、许可正文、署名和允许再分发的审核记录。上传者提供的 rights/attribution 仅作为原始声明保留，尚无通用资产级权利字段的便携性限制见[许可政策](README.md)。租户上传内容不得进入公共发行材料。
