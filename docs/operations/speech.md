# 本地语音与 BGM

新配置 `tts.default_engine = "unconfigured"` 不合成语音；阅读、编辑与导入仍可用。显式请求语音返回 `speech_unconfigured`，不会自动播放提示音。缺 eSpeak 引擎/音色分别返回 `speech_engine_unavailable` / `speech_voice_unavailable`；公共消息仅含受控的安装与诊断指引。启用导入自动语音前配置实际引擎；没有引擎时不要启用 auto_tts。

Debian/Ubuntu 的本地路径无需服务商账户：

```sh
sudo apt-get install espeak-ng
espeak-ng --version
espeak-ng --voices
espeak-ng --stdout -v en-us 'Learn a little every day.' > english.wav
espeak-ng --stdout -v cmn '每天学习一点新的知识。' > mandarin.wav
```

上面最后两条是人工排障命令，stdout 文件可带流式长度头；Memoswish 已知 eSpeak 适配器会在成功结束后归一化。上传入口仍严格拒绝这种不完整文件头。

配置并重启服务：

```toml
[tts]
default_engine = "espeak-ng"
auto_detect_espeak = false
```

显式选择 `espeak-ng` 会注册本地适配器，即便程序尚未安装；这时内容和 readiness 仍正常，语音诊断显示 unavailable。默认 `en-US` 使用 en-us，`zh-*` 使用 cmn；其他语言须匹配已安装的语言 ID，或显式选择音色。缺音色、缺数据、无法启动、期限或输出超限均不会回退提示音。泛用 command 可继续配置独立程序，诊断为 unchecked，不执行任意探测命令。

MCP `tts_engines` 在原引擎列表之外返回 `diagnostics`：unconfigured、unchecked、available、unavailable 或 demo。available 表示有界版本与音色探测通过，不证明实际发声；显式 `tts_synthesize` 才执行合成。公共结果不返回可执行文件位置、模型目录、URL 或原始 stderr。本地排障请直接在运营者终端执行上述命令。

只有测试或有意演示时使用：

```toml
[tts]
default_engine = "placeholder"
auto_detect_espeak = false
```

该输出记录 `audio_kind=demo`。eSpeak 和未返回原生边界的 HTTP 输出为 `alignment_quality=estimated`；HTTP 提供者返回边界则为 native。native 只是来源，不是精度认证；缺字段/未知值不能提升为 native。

`bgm_upload` 接受有权使用的整数 PCM WAV，并可携带 内容创作 来源词汇 `provenance`。声明的 license、artist、attribution、sources、rights 不等于服务器核验授权。不要把引擎软件许可当音频/模型/上传作品许可。

`bgm_clip` 使用 request_id、track_id、start_frame、end_frame 和可选 title。范围为半开区间且必须非空，end 不得超过源帧数。一个选中范围成为整个循环文件，旧客户端全文件循环即可播放；没有独立的前奏或子循环。精确帧坐标和源摘要保存在 pcm，毫秒字段仅用于显示。非法范围、损坏头和格式超限在 SQL 暂存及 PUT 前失败。

处理边界：10 MiB 源/输出，整数 8/16/24/32-bit，mono/stereo，8–96 kHz，最多 300 秒。浮点、压缩、RF64 及其他布局明确拒绝，不自动转码。裁切保留原作者/来源/权利；重试同 request_id 返回原始结果，改变命令必须新建 request_id。
