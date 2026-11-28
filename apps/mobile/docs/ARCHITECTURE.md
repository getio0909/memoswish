# 客户端架构（`apps/mobile`）

## 1. 分层

```mermaid
flowchart TD
    subgraph Presentation["presentation（Flutter + Riverpod）"]
        RootGate["RootGate"] --> Connect["ConnectScreen / ConnectController"]
        RootGate --> Feed["FeedScreen"]
        Feed --> Viewport["TikTokViewport（纵向 PageView 吸附）"]
        Viewport --> CardView["LearnCardView（FlipCard / KaraokeText / HeartBurst / AI 抽屉）"]
        Feed --> FeedCtl["FeedController（事件派发 + 副作用执行）"]
        Settings["SettingsScreen"]
        Providers["providers.dart（依赖组装）"]
    end

    subgraph Engine["engine（纯 Dart，全部单测）"]
        Lifecycle["FeedLifecycle.reduceFeed（纯函数状态机）"]
        Ring["PrefetchRingBuffer"]
        Mixer["DualTrackMixer"]
        Duck["DuckingController / DuckingEnvelope"]
        Karaoke["KaraokeTimeline"]
        Tracker["ImplicitFeedbackTracker"]
        Uploader["FeedbackUploader"]
    end

    subgraph Domain["domain（协议实体 + 接口）"]
        Entities["LearnCard / FeedPage / ImplicitFeedback / ServerInfo ..."]
        Repos["AuthRepository / FeedRepository / FeedbackRepository / AssetRepository / SessionStore / FeedbackQueueStore"]
        Port["AudioTrackPlayer（端口）"]
    end

    subgraph Data["data（IO 实现）"]
        Api["MemoswishApi（dio）"]
        Cache["AssetDiskCache（sha256 键）"]
        Prefs["SecureSessionStore / PrefsSessionStore / PrefsFeedbackQueueStore"]
        Audio["JustAudioTrackPlayer / SilentAudioTrackPlayer"]
    end

    Core["core：Clock / Scheduler / JSON / errors / logging / strings / config"]

    FeedCtl --> Lifecycle
    FeedCtl --> Ring
    FeedCtl --> Mixer
    FeedCtl --> Tracker
    FeedCtl --> Uploader
    CardView --> Karaoke
    Mixer --> Duck
    Mixer --> Port
    Ring --> Repos
    Uploader --> Repos
    Api --> Entities
    Cache --> Repos
    Prefs --> Repos
    Audio --> Port
    Providers --> Data
    Providers --> Engine
    Engine --> Core
    Data --> Core
```

依赖方向：`presentation → engine → domain ← data`，`core` 被所有层使用。引擎禁止依赖 Flutter 与具体 IO 包，时间一律经 `Clock` / `Scheduler` 注入。

## 2. 刷流生命周期状态机

状态、事件与副作用定义在 [`feed_lifecycle.dart`](../lib/engine/lifecycle/feed_lifecycle.dart)，转移函数 `reduceFeed(state, event) → (state, effects)` 是纯函数；[`FeedController`](../lib/presentation/feed/feed_controller.dart) 只负责派发事件和执行副作用。

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Loading: FeedRequested / FetchFirstPage
    Loading --> Ready: PageLoaded(n>0) / BeginExposure, MoveWindow, CheckPrefetch
    Loading --> Empty: PageLoaded(0)
    Loading --> Error: PageFailed
    Error --> Loading: RetryRequested
    Empty --> Loading: RetryRequested

    Ready --> Playing: PrefetchHit / StartPlayback（本地文件就绪）
    Ready --> Buffering: PrefetchMiss / AwaitAssets
    Buffering --> Playing: AssetsReady 或 3s 超时 / StartPlayback（仍等待校验文件）

    state Playing {
        [*] --> Silent
        Silent --> Speaking: SpeechStarted（BGM 150ms 闪避，字幕开始高亮）
        Speaking --> Silent: SpeechLoopCompleted / RecordLoop（hold 120ms + release 400ms，1.5s 后自动重播）
    }

    Playing --> Settling: SwipeStarted（手指拖动，音频继续）
    Buffering --> Settling: SwipeStarted
    Ready --> Settling: SwipeStarted
    Settling --> Playing: SwipeCancelled / 吸附回原卡
    Settling --> Ready: SwipeSettled(j≠i) / EndExposure(方向, 速度) → 入队埋点, BeginExposure(j), MoveWindow(j), CheckPrefetch(j)

    Playing --> Paused: AppPaused / PauseAll, FlushFeedback
    Paused --> Playing: AppResumed / ResumeAll

    Playing --> Idle: FeedStopped / EndExposure(none), StopAudio, FlushFeedback
```

一次完整的“上滑”时序：

```mermaid
sequenceDiagram
    participant U as 用户手指
    participant V as TikTokViewport
    participant C as FeedController
    participant L as reduceFeed
    participant R as PrefetchRingBuffer
    participant M as DualTrackMixer
    participant T as ImplicitFeedbackTracker
    participant Q as FeedbackUploader

    U->>V: 拖动（ScrollStart, dragDetails）
    V->>C: onSwipeStarted
    C->>L: SwipeStarted → Settling
    U->>V: 抬手（VelocityTracker 记录 px/s）
    V->>C: ScrollEnd → onSwipeSettled(j, 视口高度/秒)
    C->>L: SwipeSettled(j)
    L-->>C: Ready(j) + [EndExposure, BeginExposure, MoveWindow, CheckPrefetch]
    C->>T: end(next, v) → ImplicitFeedback
    C->>Q: enqueue（持久化；满 20 条立即上报）
    C->>T: begin(card j)
    C->>R: setCurrentIndex(j)（重排下载、逐出窗口外、必要时翻页）
    C->>R: recordArrival(j)
    R-->>C: hit
    C->>L: PrefetchHit → Playing(j) + [StartPlayback]
    C->>M: enterCard(card j)：停旧 TTS → BGM 策略 → 本地文件加载 TTS → play
    M-->>C: TtsSpeechStarted
    C->>L: SpeechStarted → Playing(speaking)
    M->>M: 每 16ms tick：BGM 音量 = base × 用户音量 × 闪避增益 × 淡入淡出
    M-->>V: ttsPositionStream → KaraokeText 二分定位当前词并弹跳高亮
```
