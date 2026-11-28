# 2.13 导入身份参考

`legacy-identities-213.json` 固定早期导入格式的序列化结果和幂等指纹。`learning-basics-v1.json` 保留起步卡组的原始字节，供升级后的请求重放测试使用。

参考包含 DeckPack 1.0 和 PortableDeckPack 2.0 各四种形状：完整 fixture、无媒体正文、空包、缺省 description/tags。每项保留输入、基线模型的完整序列化字节，以及 `auto_tts=false/true` 的 SHA-256 指纹。
