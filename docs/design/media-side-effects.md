# 媒体与外部副作用

MediaService 通过 TtsEngine/ObjectStore/Repository/Quota 端口工作，具体实现由 AppState 组装。内容、私有 TTS/BGM 与导入图片属于 tenant，私有 key 使用 `tenants/<tid>/`，内置生成 BGM 位于 shared。生产 TTS 使用持久上传任务。

## 当前合成、导入和挂载顺序

TTS 按 tenant、结构化 engine/config/voice/language/有效 speed/text 身份共享持久合成。准入同时预留计量并记录请求者意图，provider 调用证据先提交，输出与 持久上传 上传 job 原子交接；上传精确回执通过当前 claim 与不可变 intent 身份发布，发布与原月份结算、请求者结果引用同事务提交。卡片合成记录准备前 revision，发布后另一个当前授权事务原子挂载并替换卡片引用槽；旧缓存只在字节匹配独立记录摘要时无 charge 采用。

默认语音状态为 `unconfigured`，显式合成请求返回 `speech_unconfigured`；真实发音须配置并选择本地 eSpeak 或其他引擎。placeholder 仅供显式选择的演示或测试，生成提示音及词时间戳。command 调用本地进程，参数逐项传入，按 WAV 和文本估算词时序。HTTP 引擎支持原始 WAV 或 JSON 音频/词边界。BGM 上传只接受 PCM WAV 并要求 license 字符串，生成 BGM 使用内置 pad，BPM 是元数据。BGM 暂存后通过 持久上传 上传，目录 CAS、资产引用和结果同事务发布。多卡 BGM 挂载使用一个 SQL 事务，普通内容及曲库更新接受可选版本前提，缺省保留 2.x LWW。

APKG/DeckPack 共用持久导入：完整预验证后同事务接受规范化输入、job 与实际卡数预留，最终一次事务提交内容、图片发布/引用、原月份 CardWrites 结算和原始结果。可选重试身份绑定原请求者及全部输入，不相符返回 conflict；pending 返回可重试错误，重启从 SQL 继续。图片的 selected_attempt 显式交接到导入 claim，旧 worker 不可发布或清理当前结果。未知 PUT 不盲删，已知未发布版本通过 namespace/key/version 精确补偿，普通失败和耗尽仍可发现。REST/MCP 计量相同，TTS 默认值分别保持 false/true；逐卡语音后续结果独立，不改变内容成功回执。
所有 daemon PUT 仍经 TenantStore 的后台任务、墓碑检查和版本补偿，具体取消/排空/恢复语义见[账户页](account-lifecycle-erasure-object-writes.md)。TTS 的发布计量另由 合成任务 SQL 事务保证；BGM 由 音频处理 事务单独保证发布，不计 TTS 字符收费；导入由 内容导入 事务单独保证。对象可读取性由当前权限、业务引用、发布/版本证明与摘要共同决定，磁盘存在本身不能授予 API 访问。



## 录音与词句发音

[ADR 0091](../adr/0091-recorded-pronunciation.md) 将有界发音录音接入工作区资产、便携包、社区发布版次及 App 缓存。引用的录音与卡片语言和原文一并校验。公开下载按版本、当前可见性和摘要核对。复制把录音字节保存到目标工作区。

[ADR 0092](../adr/0092-community-server-pronunciation.md) 为运营账户确认发布的可见快照提供可选服务端发音。实时授权和同意检查后，付费尝试按账户日及部署月字符数预留。现成音频与时序按配置和授权范围重用。配置及供应商数据流向见[语音运维](../operations/speech.md#elevenlabs-词句发音)。
