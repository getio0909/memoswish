# AI 助手 / AI assistant

## 中文

打开「设置 → AI 助手」，填写兼容服务的 API 基础网址（如 `https://api.example.com/v1`）和 API 密钥。使用「获取模型列表」选择模型。若服务不提供模型列表，输入模型 ID 后点「测试连接」。服务须支持 Chat Completions 的文本响应和 `max_tokens` 参数。开启「使用我自己的 AI 服务」并保存。

手机会在首次使用某个来源前展示地址和同意说明。解释或生成例句会发送卡片文字和你填写的问题；检查句子还会发送你写的句子。服务可能保存这些文字并收费。默认每天最多发起 50 次请求，可调为 1–200 次，按 UTC 日期重置。获取模型、测试连接和失败的尝试都计入。优先使用 HTTPS。localhost、回环、RFC 1918 和链路本地 IP 使用 HTTP 前会显示额外警告。

在学习页长按卡片或从更多操作打开解释抽屉。自带服务可按界面语言解释卡片，可为词语和句型给出例句，并在有语言标记的卡片或卡组中检查用户写的句子。结果注明「AI 生成，可能有误」。点「保存副本到私有卡组」并选择卡组后，例句才发送给当前 Memoswish 服务器，保存为一张未发布的卡片。

关闭自带服务后，解释可以使用已授权的 Memoswish 服务器。如果服务器无法提供解释，抽屉显示「要点整理」。更多例句和句子检查当前只支持自带服务。「撤回同意」会关闭自带服务并删除同意记录。「删除密钥和设置」同时移除设备中的密钥和配置。已发送给提供方的文字须按对方的政策处理。

## English

Open **Settings → AI assistant**. Enter your provider’s API base URL, such as `https://api.example.com/v1`, and API key. Choose a model with **Fetch models**, or enter the model ID yourself and use **Test connection**. Your provider must accept `max_tokens` and return text from Chat Completions. Turn on **Use my own AI provider** and save.

Before using a provider, the app shows its address and asks for consent. Your phone sends card text and any question you enter directly to that provider. Sentence checks also send the sentence you wrote. The provider may store this text and charge for requests. The app defaults to 50 requests per UTC day, adjustable from 1 to 200. Model fetches, tests, and failed attempts count. Use HTTPS. The app shows an additional warning before HTTP requests to localhost, loopback, RFC 1918 or link-local IP addresses.

In Study, long-press a card or open the explanation from More actions. Your provider can explain the card in your interface language, offer examples for words and patterns, and check a sentence you write for a language-tagged card or deck. Results carry an AI disclosure. To keep examples, choose **Save a copy to a private deck** and select a deck. That action sends the examples to your current Memoswish server as an unpublished card.

When your own provider is off, explanations can use the Memoswish server with your consent. If it cannot provide an explanation, the drawer shows **Key points**. More examples and sentence checks currently require your own provider. **Withdraw consent** deletes the consent record and turns off the provider. **Delete key and settings** removes the key and configuration from this device. For data already sent to the provider, refer to its privacy policy.
