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

## ElevenLabs 词句发音

多租户实例可单独启用词句发音，在手机没装系统合成服务或对应语言时使用。社区路由启用后，公开快照允许游客读取已有音频。首次生成需要未被封禁的工作区会话和当前的外部语音同意。既有旁白、MCP 和导入仍按各自配置运行。

为了防止运营方的克隆音色朗读任意文字，付费生成只使用社区运营账户完成发布确认、且当前仍可见的快照。将负责审定并发布内容的账户列入 `community.operator_user_ids`。普通作者自行发布、种子快照、私有卡、草稿、导入及工作区副本只可使用已有缓存、录音或本机语音。运营账户应在确认发布前审阅该版实际会朗读的文字。

准备服务进程可读的密钥文件，仅赋予必要权限。不要将密钥放入 TOML，或提交文件到源代码。也可配置 `api_key_env = "MEMOSWISH_ELEVENLABS_KEY"`，由进程环境传入该值；两种方式选择其一。

```toml
[tts.elevenlabs]
# 默认使用 ElevenLabs 官方 HTTPS API；此处展示可选的兼容服务入口。
# base_url = "https://speech.example.com"
api_key_file = "/run/secrets/elevenlabs_api_key"
model_id = "eleven_v4"
# 使用相同音色 ID 更新音色时，设置或递增此版本。
# voice_version = "2"
timeout_secs = 15
monthly_char_limit = 50000
daily_account_char_limit = 2000

[tts.elevenlabs.voices]
zh = "your_authorized_chinese_voice_id"
en = "your_authorized_english_voice_id"

[privacy]
notice_version = "notice-v1"
terms_version = "terms-v1"
privacy_url = "https://example.com/privacy"
terms_url = "https://example.com/terms"
allowed_regions = ["example-region"]

[privacy.purpose_versions]
external_tts = "elevenlabs-speech-v1"
```

`voices` 按 ISO 639-1 语言配置。批准使用的专业克隆音色可填入一个或多个语言。切换接收方或适用政策时，更新 `external_tts` 版本并统一重启 API 实例。能力和引擎、模型及音色版本的摘要通过 `/v1/server-info` 的 `features` 下发。更换模型、音色 ID 或音色版本后，在线 App 使用新摘要查找缓存。

上限按 UTC 自然月和自然日统计已接收的 Unicode 标量，不区分请求从哪个工作区发出。并行 API 实例须共用数据库及相同上限。零额度只允许已生成的缓存。提交后即可能产生费用，连接超时、进程中断和未知状态均保留这笔额度，不自动重发。已发布的缓存命中不扣额。每日或每月超额分别返回 `speech_daily_cap` 和 `speech_monthly_cap`。检查账本的 `quota_operations` 与 `tts_provider_attempts` 可区分原周期计量和不确定尝试。供应商额度与本实例字符额度不是同一计量单位。

仅向 ElevenLabs 发送所选快照词句经语音规范化后的文字、语言、模型和音色选择及受支持的发音参数。服务端保留音频和时序，App 按账号或访客服务器缓存。运营者须在启用前填写 [隐私政策接收方](../privacy/privacy-policy-template.md#4-数据流向与外部接收方)中的账户计划、区域、保留、训练与删除条件；供应商默认留存与企业零保留的条件以实际协议为准。参见 [ElevenLabs 带时间戳接口](https://elevenlabs.io/docs/api-reference/text-to-speech/convert-with-timestamps)。
