# 自托管学习与账户任务

## 第一组卡

连接[私有本机安装](self-hosted.md)后，在 App 的内容编辑入口创建卡组。新增卡默认存草稿，保存后显式发布才能进入学习。学习页的投递产生 delivery/session 身份，反馈使用同一身份与稳定 event ID。编辑时携带观察到的 revision，冲突后重新读取并合并。旧 create/import 接口维持历史发布行为，新任务使用严格 authoring 命令。

下面配方使用真实 HTTP，创建一张草稿、验证学习不可见、发布、实际领取、提交并重放反馈、CAS 编辑、拒绝陈旧编辑，最后导出 PortableDeckPack。`LT_BASE` 为当前实例业务 URL，认证部署另设置 `LT_TOKEN_FILE` 指向权限 0600 的私人凭据文件。零凭据路径省略该变量。输出仅包含验证结果。

```bash
set -euo pipefail
if test -n "${LT_TOKEN_FILE:-}"; then
  node scripts/self-hosted-client.mjs "$LT_BASE" "$LT_TOKEN_FILE"
else
  node scripts/self-hosted-client.mjs "$LT_BASE"
fi
```

也可安装自带的起步卡组，或在 App 的“我的内容”中选择“导入内容包”，按来源准备要粘贴的 JSON。

- 把一个账户的全部卡组和学习进度搬到另一个服务器（包括在公共服务和自己的服务器之间）：在 App 的“设置 → 备份或搬家”保存备份，登录另一个服务器后恢复同一个文件。连续天数、每日记录和已分享的卡组留在原账户。
- Memoswish 卡组使用 `GET /v1/decks/{deck_id}/export/portable`，或调用 MCP `deck_export_portable` 并取出返回的 `structuredContent`。当前服务端根据卡片元数据导出 PortableDeckPack 2.1 或 2.2。将完整的内容包 JSON 粘贴到文本框，上限为 12 MiB。
- Anki 卡组导出为 Anki Deck Package (`.apkg`)，用默认选项即可；想带上复习进度时勾选“Include scheduling information”（包含学习进度信息）。在 App 的“导入文件”里直接选择它。没有文件选择器时，将导出的文件内容编码为单行 Base64，再把形如 `{"apkg_base64":"<Base64 字符串>"}` 的完整 JSON 粘贴到文本框。APKG 原文件上限为 10 MiB。[Anki 导出说明](https://docs.ankiweb.net/manual/exporting#deck-apkg)

选择“导入为草稿”或“导入并发布”后直接提交。导入成功后，App 打开新卡组并立即显示第一页卡片。如果卡片加载失败，App 会提示“卡组已导入，但卡片加载失败。”点“重试”即可再次加载卡片，已导入的卡组会保留。

来源中的 `verified` 和 `publication` 属于来源声明，目的工作区发布需要目的权限。通过 API 导入时，如果操作返回 `pending`，保留原 request ID 并先查询原回执，避免更换身份重复消费。参考 [HTTP](../generated/http-endpoints.md) 和 [MCP](../generated/mcp-tools.md) 生成契约。

## 本地语音

发行安装需由系统包渠道准备 `espeak-ng`。程序、声音材料及许可沿用系统安装，项目没有复制 GPL 引擎源码。配置 `[tts]` 的 `default_engine = "espeak-ng"`、`auto_detect_espeak = true` 后协调重启。选择卡片合成或通过 MCP `tts_synthesize` 指定 `options.engine = "espeak-ng"`，确认卡片记录中的 engine 为 espeak-ng，下载 WAV 并校验内容摘要。如需验证播放，请在目标设备上打开这张卡片试听。

## 凭据与隐私

公网匿名请求应返回 401。当前 App 提供账户、密码、身份管理和注销操作。使用第一方账户会话登录后，可从“账户管理”或“选择工作区”打开“访问管理”，切换“登录会话”“API 令牌”“Agent 授权”查看本人跨工作区的分页清单、状态与权限摘要，逐项确认“撤销访问”。撤销当前会话会退出登录。入口与界面见[账户管理](../../apps/mobile/lib/presentation/account/account_screen.dart)、[选择工作区](../../apps/mobile/lib/presentation/account/workspace_screen.dart)和[访问管理](../../apps/mobile/lib/presentation/account/access_screen.dart)。

HTTP 清单入口为 `GET /v1/account/access/{kind}`，`kind` 分别为 `sessions`、`api-tokens`、`grants`，使用有效第一方账户根会话 Bearer 凭据，支持 `limit` 与 `after` 分页。`DELETE /v1/account/access/sessions/{id}` 撤销本人所选会话族及其工作区子凭据；`DELETE /v1/account/access/api-tokens/{id}?tenant_id=<tid>` 和 `DELETE /v1/account/access/grants/{id}?tenant_id=<tid>` 分别撤销本人在指定工作区的 API Token 与 OAuth/Agent grant。撤销后该访问及其刷新凭据失效，其他会话和凭据保留。授权边界与返回语义见[协议](../protocol.md)和[路由实现](../../server/crates/memoswishd/src/access.rs)。

HTTP 会话接口支持 `GET /v1/auth/sessions` 查看本账户会话、`DELETE /v1/auth/sessions/{session_id}` 撤销指定会话、`DELETE /v1/auth/sessions/current` 注销当前会话，以及 `DELETE /v1/auth/sessions` 全端注销，请求使用第一方账户会话凭据。MCP OAuth 客户端通过 metadata 的 `revocation_endpoint` 撤销持有的 OAuth token。账户会话、工作区 API Token 与 MCP OAuth grant 具有各自 authority，工作区管理员不因此取得其他成员账户会话。接口与认证要求见[HTTP 参考](../generated/http-endpoints.md)和[会话实现](../../server/crates/memoswishd/src/sessions.rs)。

API Token 明文只显示一次，应保存到密码管理器，服务端仅保存哈希。不要放入 URL、命令参数、日志或截图。自动重试的导入/解释保留稳定业务 ID，旧无键调用需要人工核对结果。

`legacy` 密码登录没有邮件找回。`enabled` 配置 SMTP 后支持邮箱验证与密码恢复。申请返回统一确认，不能据此判断邮件已送达。改密/重置后重新登录，旧 App/API/OAuth 访问全部失效。离线运维修复须先停写、冷备份、核对全局用户身份，再从受保护 stdin 运行 `password-recover`，完整步骤见[密码生命周期](password-lifecycle.md)。

部署方填写[隐私模板](../privacy/README.md)，列明本地数据库、资产、日志、备份、保留期限和任何外部接收方。登录与政策同意分别执行，外部 TTS/AI、诊断用途单独选择或撤回。默认本地学习和离线 eSpeak 无付费上游。启用提供者前核对具体传输字段。导出账户/工作区和擦除走 App 对应入口，擦除 accepted 后查询完成状态；pending/unknown 费用与对象责任不得手工清除。
