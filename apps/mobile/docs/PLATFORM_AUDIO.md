# 桌面音频与有界播放准备

## 支持配置

Linux 需要可连接的 PulseAudio 或 PipeWire-Pulse 服务、动态 libpulse 与 PATH 上的 `pactl`（例如发行版 pulseaudio-utils）。SoLoud 显式用 PulseAudio，不自动换 ALSA/JACK。事件适配器用独立无 shell 参数的进程先订阅、再查询 JSON 快照；快照输出有字节上限，重叠通知合并为单查询者。当前默认 sink/active_port 变化或不可用转为 noisy，需用户明确恢复；系统 sink mute/unmute 是瞬时中断，服务断连转为永久丢失；明确恢复时重新订阅，初次缺工具/服务的失败也可重试，退役会排空所属进程。普通空闲 SUSPENDED 不推断为中断，避免自我暂停死锁。该配置没有 Android 式任意应用焦点仲裁，通信应用必须经系统静音/路由策略产生可观察事件；不能声称所有 Linux 桌面通信中断已覆盖。

Windows runner 注册 Core Audio endpoint、session-disconnect、通信 duck/unduck 与 session mute 事件，通过 AudioSessionPort 进入既有 音频播放 coordinator。回调先投递主窗口消息，注册世代阻止迟到通知进入新会话。缺设备/注册失败会阻止激活。验证 Windows 原生编译和音频设备事件需要配有 Windows SDK 的 Windows 主机。

coordinator 的播放 epoch 与原生监视状态分别管理。停止、切卡组或重试撤销旧播放意图时，deactivate 结束播放 epoch 并清除该 epoch 的 OS blocker；下一次激活以携带 epoch、递增 revision、granted 和完整 causes 的权威快照重新准入。同 epoch 只接受较新 revision，开始/结束事件只作用于当前 epoch；已结束或旧 epoch 的事件及晚到激活响应均被忽略。阅读器、后台与显式恢复限制由各自应用所有者维护，OS 快照不能清除它们。

Windows deactivate 后不向已结束的播放 epoch 交付事件，原生监视器仍继续维护状态；重新激活沿用已绑定且可用的 session。endpoint 通知只核对 Memoswish 当前默认 eRender/eConsole 端点 ID 与可用性，只有自身 endpoint 改变、不可用或自身 session 失效/断连才重新注册；无关设备、其他角色及相同默认端点通知不重建 session。新注册 generation 拒绝旧 COM 回调；注册及激活通过 `ReadMute()`（内部调用 `GetMute`）读取当前 mute，随权威快照发布，读取或注册失败不授予播放。

Windows 通信 duck 是进程级原生记忆，跨 endpoint/session 重注册与监听器退役保留，只有 unduck 清除，不随账户存盘。当前注册中收到的 duck 为 CONFIRMED（`duck`），即使播放 epoch 重启仍阻塞，显式恢复不可绕过。重注册将记忆降为 UNCONFIRMED（`unconfirmedDuck`）：默认仍阻塞，但用户显式恢复可仅绕过此原因，处理注销间隙漏掉 unduck 的情况；缺少新 duck 回调不能证明通话结束。同一未确认原因的后续完整快照保留该选择，新的注册、再次收到 duck、unduck 或播放 epoch 结束则终止旧绕过范围。mute 与其他当前 OS 原因仍独立阻塞，CONFIRMED duck 与 mute 均须各自解除；播放还须满足当前意图、阅读器、后台及显式恢复限制。

可见但失焦的 `inactive` 保持播放；`hidden`/`paused` 由既有生命周期暂停。阅读器加入独立 blocker，关闭不能清除系统中断、后台或显式恢复阻塞。内部 ducking 保持既有 150 ms 包络，BGM continue/theme-switch/silence 和 crossfade 保持。

声音被中断只影响播放：卡片仍在眼前，曝光照常计时并产生作答，只有后台和阅读器停止计时。当前卡没有朗读和背景音乐，或已全部静音时，coordinator 不申请焦点并归还已持有的焦点；这时单独发音自行短暂申请，结束时只归还自己的那次激活。

## 准备和预算

`downloaded` 不暴露路径，`verified` 来自完整性校验，`preparing` 已预留，`prepared` 必须后端就绪，`playing` 是后端播放状态，均不等同物理首音。候选身份含 feed 世代、delivery/slot、card/revision、角色、摘要及播放参数，并由账户绑定池隔离。

仅准备下一卡 TTS 与策略确需的新 BGM，最多两个候选；当前 TTS、两个 BGM 槽及候选/退休资源合计 ≤5，只有一个准备者。PCM 载荷预留合计 ≤64 MiB、单源 ≤32 MiB，释放完成前不归还。超限不旁路加载，优先逐出候选。旧移动格式仍可由 just_audio 播放，无法得知内部解码尺寸时预留完整 32 MiB，可能因总预算明确拒绝后续音轨；不将该额度宣称为其不透明原生分配的实测硬界。

桌面允许 音频处理 整数 PCM WAV（含精确 extensible PCM），10 MiB 编码文件、300 秒、8–96 kHz、1/2 通道、8/16/24/32 bit，fmt/data/JUNK 允许列表。检查 RIFF/块长度、padding、frame alignment、byte rate、整数 GUID，拒绝其他块/格式；历史 MP3/OGG/M4A/不支持 WAV 在桌面明确失败，正文仍可读。不下载或调用 FFmpeg。读取文件有界，进入 native 前重新检查本次内存字节，避免检查后文件变化放大分配。

已准备资源在进入时被接管，不重新 load；swipe、cache eviction、刷新/重试、logout/账号切换撤销旧所有权，迟到 native 工作排空后释放。普通 stop 与自然结束分开，旧 completion/position/error 不归新卡。

PCM 载荷不包含编码缓冲、跨 isolate 复制、设备 ring/scratch、分配器及 Flutter 开销。`getBufferSize` 对普通 WAV 不适用；其计数来自已审 SoLoud Wav float 分配几何和 backend load/时长确认。不得由载荷上限推出 RSS 硬界。
