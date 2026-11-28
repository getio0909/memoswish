# hound 3.5.1 许可与维护决定

音频处理 选择精确 `hound = "=3.5.1"`，用于受限整数 PCM WAV 的读取、帧定位和输出，不引入浮点归一化或通用解码器。继续用现有 Tokio、SQLx 和 serde 处理执行、发布和协议。

2026-11-11 已查看[发布清单](https://docs.rs/crate/hound/3.5.1/source/Cargo.toml.orig)、[WavReader](https://docs.rs/hound/3.5.1/hound/struct.WavReader.html)和下载的精确 registry 源码/license。清单声明 Apache-2.0，无正常依赖；与 Memoswish 的 Apache-2.0 分发兼容，保留原始许可/归属，生成 THIRD_PARTY_NOTICES 和 inventory。无 vendoring，无 GPL/AGPL 源码复制。
