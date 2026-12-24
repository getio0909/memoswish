# 忆刷 Memoswish — Flutter 客户端（`apps/mobile`）

移动端界面与验收基准见[界面规范](../../docs/design/ui-standards.md)。

安装 Flutter 3.47.9 和目标平台的构建工具。在仓库根目录运行 `make run-server`，再在本目录运行 `flutter pub get` 和 `flutter run -d linux`。同机连接地址为 `http://127.0.0.1:8787`。Android 的构建、签名及版本标识见[Android 指南](docs/ANDROID.md)。

从仓库根目录使用 `make mobile-check` 运行离线测试，使用 `make e2e-local` 连接真实服务端。

App 的 SQLite FFI 库从随仓库分发的 SQLite 3.53.4 源码构建。上游归档和源码校验值见[来源记录](third_party/sqlite/origin.json)，公有领域声明见 [NOTICE](third_party/sqlite/NOTICE)。

- 配置手机自带服务、例句和句子检查：[AI 助手](docs/AI_ASSISTANT.md)

## 连接与发行配置

连接页支持手动输入自托管地址，并沿用上次保存的地址。`MEMOSWISH_DEFAULT_SERVER_URL` 是唯一的构建期默认服务器参数。有效的 HTTPS 地址使新安装直接进入匿名社区信息流。已有会话优先恢复。未设置有效地址时，可手填地址或选择离线预览。App 通过 `GET /v1/server-info` 检查协议主版本。单用户模式免登录，多租户实例支持邮箱和密码登录，注册取决于实例配置。详见 [Android 指南](docs/ANDROID.md#连接与诊断构建策略)。

连接页支持手动输入自托管地址，并沿用上次保存的地址。`MEMOSWISH_DEFAULT_SERVER_URL` 是唯一的构建期默认服务器参数。有效的 HTTPS 地址使新安装直接进入匿名社区信息流。已有会话优先恢复。未设置有效地址时，可手填地址或选择离线预览。App 通过 `GET /v1/server-info` 检查协议主版本。单用户模式免登录，多租户实例支持邮箱和密码登录，注册取决于实例配置。详见 [Android 指南](docs/ANDROID.md#连接与诊断构建策略)。

## 交互速查

| 手势 | 行为 | 埋点字段 |
| --- | --- | --- |
| 上 / 下滑 | 相邻卡片显示预览，整页停稳后才开始记录曝光并播放 | `swipe_direction`、`swipe_velocity`、`dwell_time_ms` |
| 轻点 | 3D 翻转查看背面释义 / 代码 | `flipped` |
| 双击 | 爱心爆裂 + 加入收藏 | `double_tapped` |
| 背面「没记住」 | 标记这次没想起来，尽快再复习，离开前可撤销 | `recall_failed` |
| 长按 | AI 深度解析抽屉 | `long_pressed` |
| 底部栏与「更多」 | 收藏 / 翻转 / 重播 / 静音 | `muted` |
| TTS 自动循环 | 每播完一遍计数 | `loop_count` |

## 目录结构

```text
lib/
├── main.dart / app.dart        # 入口、ProviderScope、主题、RootGate（连接页 ↔ 信息流）
├── core/                       # 纯 Dart 基础设施：配置、JSON 辅助、时钟/调度器、异常、日志、界面文案
├── domain/                     # 协议实体（手写 fromJson/toJson）、仓储接口、音频播放端口
├── engine/                     # 纯 Dart 核心引擎（全部有单测）
│   ├── prefetch/               #   PrefetchRingBuffer 环形预加载
│   ├── audio/                  #   DuckingEnvelope 闪避包络 + DualTrackMixer 双轨混音
│   ├── karaoke/                #   KaraokeTimeline 逐字时间轴
│   ├── feedback/               #   ImplicitFeedbackTracker 埋点采集 + FeedbackUploader 批量上报
│   └── lifecycle/              #   FeedLifecycle 刷流状态机（纯函数 reduceFeed）
├── data/                       # dio API 客户端、仓储实现、sha256 磁盘缓存、shared_preferences 存储、音频实现
└── presentation/               # Riverpod 组装（providers.dart）、连接页、信息流、设置页、主题
test/
├── contract/                   # 跨语言契约测试：解析 ../../protocol/fixtures/*.json 并 JSON 级往返比对
├── engine/                     # 引擎单测
├── widget/                     # 组件测试（假仓储 + 假音频）
└── support/fakes.dart          # FakeClock / ManualScheduler / FakeAudioTrackPlayer / 内存仓储
```
