# Android 构建与签名

使用 Flutter 3.47.9、JDK 21 和 Android SDK，安装 API 35、36、Build Tools 36.0.0、NDK 28.2.13676358 和 CMake 3.22.1，接受 SDK 许可。在仓库根运行 `make mobile-android`，或在客户端目录构建指定版本。

## Flavor 与产物

Memoswish 是单一 Apache-2.0 开源产品。Android 只有 `community` flavor，应用 ID 为 `com.memoswish.app`。1.0.0 签名 APK 完成验收与推广后通过 GitHub Releases 分发。

在 `apps/mobile/` 构建主包：

```bash
flutter build apk --debug --flavor community
flutter build apk --profile --flavor community
flutter build apk --release --flavor community
```

`make mobile-android` 和公开移动端 CI 构建 `community` 的 debug 与 profile APK。产物位于 `apps/mobile/build/app/outputs/flutter-apk/app-community-<debug|profile|release>.apk`。debug 使用 Android 调试签名，仅供开发。release 构建需要发行者的签名材料。

## 从旧版切换

早期应用使用 `dev.learntok` 系列 ID，可与 `com.memoswish.app` 并排安装。Android 按 application ID 隔离存储，旧 App 的会话、缓存、自定义背景和待同步反馈不会自动迁移。

切换前，先在旧 App 中同步待上传的学习反馈，并核对服务端已收到这些记录。然后在新 App 中连接原服务器并登录。以后覆盖升级同一 application ID 的应用时，需使用相同签名和更高的 versionCode。

## Release 签名

可以在构建进程环境中提供 `ANDROID_KEYSTORE_PATH`、`ANDROID_KEYSTORE_PASSWORD`、`ANDROID_KEY_ALIAS`、`ANDROID_KEY_PASSWORD`。也可创建未跟踪的 `apps/mobile/android/key.properties`：

```properties
storeFile=/absolute/private/path/upload.jks
storePassword=<store-password>
keyAlias=<key-alias>
keyPassword=<key-password>
```

每项非空环境变量优先于同名含义的 properties 字段。`storeFile` 的相对路径以 `apps/mobile/android/` 为基准，建议使用绝对路径。密钥和 properties 文件必须留在版本控制外，不把密码放进命令参数或日志。仅向受信任的本地构建进程提供环境变量。缺字段或文件时 release 构建失败并提示补齐；debug 不要求这些字段。不同发行者分别注入自己的材料，仓库不创建生产密钥。

资源开关使用 [AGP 9 官方迁移说明](https://developer.android.com/build/releases/agp-9-0-0-release-notes)，签名输入沿用 [Flutter Android 发布指南](https://docs.flutter.dev/deployment/android) 的 properties 字段；无新增 Gradle 插件或依赖。

安装 JDK 和 Android SDK 并运行 `flutter pub get` 后，可在 `apps/mobile/` 运行 `tool/test_background_picker.sh`，执行图片选择器状态和结果处理的 JVM 测试。

## 连接与诊断构建策略

可在编译时用 `MEMOSWISH_DEFAULT_SERVER_URL` 为 `community` 构建指定公共服务器。地址会写入 APK，须使用可公开的完整 HTTPS 基址，可带部署路径前缀，不能含凭据、查询或片段。发布工作流读取同名 Actions 仓库变量，未设置时传入空值。在 `apps/mobile/` 中也可直接构建：

```bash
flutter build apk --release --flavor community \
  --dart-define=MEMOSWISH_DEFAULT_SERVER_URL=https://example.com/memoswish
```

配置有效公共地址后，首次启动直接展示该实例的匿名社区卡片。保存、关注或连接 MCP 时进入登录流程。已有服务器记录的用户仍从服务器选择页进入，也可选择匿名浏览。也可输入自己的服务器地址或离线预览。设置显示当前地址，断开后可以重新选择服务器。构建参数为空或地址无效时，社区版直接显示自托管地址输入框。

自托管输入框的默认地址按 `MEMOSWISH_SERVER_URL`、已保存地址、开发默认的顺序选择。仅 debug 在未配置时使用模拟器/loopback 地址；profile/release 的未配置字段为空并显示本地化 placeholder。HUD 的导航入口及覆盖层仅在 debug 可用；profile 和 release 均忽略旧版保存的启用偏好。

政策发现等待期间的本地操作和凭据边界见 [本地启动恢复](LOCAL_STARTUP_RECOVERY.md)。
