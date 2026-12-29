# 听写与跟读的模型和运行库

App 在手机上识字和听音，用到的文件都在 [`apps/mobile/assets/practice`](../../apps/mobile/assets/practice)，由 [`build_practice_models.py`](../../apps/mobile/tool/build_practice_models.py) 从固定版本的上游文件生成。[`practice-models.json`](../../apps/mobile/tool/practice-models.json) 记录每个文件的摘要与来源，测试和 Android 发布检查都按它核对。

| 文件 | 来源 | 许可 | 改动 |
| --- | --- | --- | --- |
| `writing.onnx`、`writing.txt.gz` | PP-OCRv6 small 识别模型（PaddleOCR），取自 RapidOCR 3.10.1 发布包 | Apache-2.0，见发布包内 `MODEL_LICENSES.md` | 权重改存为 16 位浮点，字表单独存放 |
| `speech-encoder.onnx`、`speech-decoder.onnx`、`speech-joiner.onnx`、`speech.json.gz` | sherpa-onnx `kws-zipformer-zh-en-3M-2025-12-20`（k2-fsa） | Apache-2.0，见 sherpa-onnx 仓库 | 模型未改动；状态的名称与形状、音素表单独存放 |
| `english.txt.gz` | CMUdict，取自 `cmudict` 1.1.3 | BSD 2 条款 | 音素改为单字母编码 |
| `pinyin.txt.gz` | `pypinyin` 0.56.0 的拼音数据 | MIT | 只留常用汉字与多音词 |
| `licences.txt.gz` | 上述许可与 ONNX Runtime 1.32.0 的 `LICENSE`、`ThirdPartyNotices.txt` | — | 「设置 → 开放源代码许可」里显示 |

推理使用 ONNX Runtime 1.32.0（MIT），Android 取自 Maven Central `com.microsoft.onnxruntime:onnxruntime-android:1.32.0`，只打包 arm64 的 `libonnxruntime.so`。App 自己写的 [FFI 层](../../apps/mobile/lib/engine/practice/onnx_runtime.dart)只调用 C 接口。运行库不联网，官方 Android 构建不含遥测。

两个模型的作者都没有公布训练数据的清单，这一点无法从许可中核实。更换版本时，更新脚本里的地址与摘要并重新生成，同步修改 `build.gradle.kts` 与 `android-release-native.mjs` 中的运行库版本，再跑一遍 `test/engine/practice_judge_test.dart`。
