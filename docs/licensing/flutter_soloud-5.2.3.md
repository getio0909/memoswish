# SoLoud 原生组件许可

原生组件许可逐项列在下表。重新打包时请同时提供[原生许可原文](supplemental/flutter-soloud-5.2.3-native.txt)，核对实际交付的二进制及动态依赖。

审查对象是 [pub 精确发布包](https://pub.dev/api/archives/flutter_soloud-5.2.3.tar.gz)，不是上游 main。archive SHA-256 为 `9a439ebd477ee7b1c5cdf0f70765fbfae21b484b5b5bfd1446057f61b4111003`，与 mobile lock 一致。Dart ≥3.11、Flutter ≥3.41 满足本项目工具链；原生代码由 package 的 `hook/build.dart` 从源码构建，无自有 FFI/Rust 工具链、无 vendored 实现。

| 组件 | 已审选择、范围与维护成本 |
| --- | --- |
| flutter_soloud 5.2.3 | wrapper MIT，保留完整版权许可；仅桌面播放，既有 just_audio 不替换。需维护 singleton 引擎、文件准入、停止/自然结束映射和原生平台资格，成本中等。 |
| SoLoud proper / 模块 | Zlib；修改版引擎的原始源码头、版本内来源及完整许可保留。SFXR 明示获作者许可改为 Zlib；VIC/AY/monotone/tedsid 独立作者头保留。 |
| miniaudio 0.11.25 / dr_wav 0.14.6 / dr_mp3 0.7.4 / dr_flac 0.13.4 | 选择各头文件中的 MIT No Attribution（MIT-0），不把 Public Domain 当唯一授权；完整选择段及 David Reid 版权保留。未用的解码器仍可能在原生 payload 中，不能只列 WAV。 |
| PFFFT / FFTPACK | BSD 风格三条款，保留 Julien Pommier、UCAR/NCAR、Paul Swarztrauber 来源及完整条件；不得借其名义背书。 |
| Signalsmith stretch / linear | MIT，保留 Signalsmith Audio 独立许可。即使 App 没调用滤镜，构建仍包含这些模块。 |
| vizsn | 上游源码明示 Ville-Matias Heikkilä 的 WTFPL 授权，集成修改同许可；保留原声明。 |
| AY / ZX7 | 上游源码明示 Public Domain；ZX7 保留 Einar Saukas 来源请求。不可将其错误标记成 wrapper MIT。 |
| soloud-speech (rsynth-derived) | 接受为已记录来源，不构成发行阻塞。许可基础：public domain (author statements) + CC0 fallback for SoLoud changes; zlib interface。`legal_readme.txt` 记录作者相信 rsynth 来自 public-domain 代码、若干 OSS 组织曾通过法律检查；SoLoud 修改为 Public Domain 并有 CC0 fallback，`soloud_speech.*` 接口为 zlib/libpng。证据原文已保存在 supplemental 及生成的 NOTICE 材料。残余风险：历史来源依赖作者陈述，不是独立权利保证；Memoswish 的 TTS 使用 eSpeak/HTTP，不调用该模块，但 payload 仍包含它。复核责任：发行维护者。触发条件：如发生任何权利质疑或分发者异议，在分发前通过 plugin build flag 或最小补丁构建排除此 speech 模块。 |
| Dart build-hook 传递依赖 | code_assets 2.2.0、hooks 2.2.0、native_toolchain_c 0.19.6、record_use 1.1.1、process 5.0.6、meta 1.19.0、objective_c 9.6.4 均核对精确包 BSD-3-Clause 原文；用于编译及解析 native code asset，随上游 SDK/hook API 维护，不是新增业务框架。 |
