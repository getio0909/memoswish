---
{
  "id": "0091",
  "status": "Accepted",
  "date": "2026-12-08",
  "subsystem": "media",
  "design": [
    "../design/media-side-effects.md",
    "../design/contracts-and-versioning.md",
    "../design/ui-standards.md"
  ],
  "supersedes": [],
  "superseded-by": []
}
---

# ADR-0091 卡片发音录音

## 背景

部分 Android 设备没有可用的本机文字转语音引擎。词汇卡作者可为标题与例句提供已获许可的发音录音。[ADR 0087](0087-on-device-pronunciation.md) 的逐段标记、听读模式和设备语音仍适用。

## 决策

1. 协议 2.31.0 增加 `CardFace.title_pronunciation_audio` 和 Text、Quote 的 `pronunciation_audio`。引用采用 `AssetRef`，要求非空原文及对应语言标签。更新时省略字段沿用同位置、同类型、原文及语言均一致的录音。显式 `null` 清除录音。正文、语言与录音沿用卡片修订的并发保护。
2. 接受 `audio/mpeg` 的 MP3 和 `audio/ogg` 的 Ogg Vorbis，每段最多 200 KiB 和 15 秒。上传与便携导入检查真实媒体，挂载已有媒体时核对工作区、摘要、大小与类型。使用工作区对象存储、资源策略与配额。通过[便携 DeckPack](../protocol.md#便携-deckpack-20) 携带录音字节。录音上传和播放独立于[旁白合成](../operations/speech.md)及[语音与发布计量](../design/media-side-effects.md)。
3. 社区发布件将录音投影为公开槽位，交由同一 CC BY-SA 4.0 流程审批。预览和分享通过版次及现有可见性校验取回录音。公开响应只携带公开下载地址与内容摘要。发布与复制将有界媒体预先存入归属工作区的内容寻址目录，重试可重用同一媒体，SQL 继续负责确认快照和应用副本变更。存储占用计入工作区配额，预备完成而卡片事务未提交的媒体可重用并随工作区擦除。公开录音的来源工作区擦除后，已加入的卡组仍能播放其工作区已保存的副本。私有图片继续遵循 [社区设计](../design/community.md) 的净化规则。
4. 点读与听读优先从现有资产缓存加载录音。录音下载或播放失败时尝试设备语音。只有没有录音的词句才会提示安装语音。听读和点读沿用 Android 系统触摸探索、静音、焦点、卡面与活动生命周期约束；发音独立于学习反馈。

## 公开版本与适用范围

协议 2.31.0 支持录音。旧客户端保存原文及语言未变的字段时可保留录音。[线协议](../protocol.md#录音发音231)
