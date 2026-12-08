# 服务端隐私状态契约

| HTTP | 认证与结果 |
| --- | --- |
| `GET /v1/privacy/policy` | 登录前公开当前部署政策，不含密钥。 |
| `GET /v1/privacy/state` | 当前工作区主体；返回全局账户记录、本人本工作区用途记录和单调 revision。 |
| `POST /v1/privacy/state` | 本人第一方会话；提交 expected_revision/kind/version/decision/value；返回更新状态。 |

`kind` 为 notice、terms、age、external_ai、external_tts、diagnostics 或 research。notice 使用 notice_version，terms 使用 terms_version，age 使用 notice_version；年龄 `value` 为配置的地区标识且 decision=true 表示自述达到该地区成年门槛，unknown/underage 必须 decision=false。其他记录 value 为空。recorded_at 为服务端 Unix 秒，与会话 auth_time 的证据时钟约定一致。自述只作路由，不能声称完成年龄核验。用途 version 对应 purpose_versions 的接收方/处理政策版本，不能把 OAuth grant 当作用户同意。

缺资格或当前用途授权为 403；解释预算 显式付费解释缺 AI 用途时在任何预留前返回 403；无持久身份或无预算的本地启发式可继续使用；未知字段/版本为 400；旧 expected_revision 为 409。已撤回的同用途/版本重试保持原始时间和 revision；旧撤回在已经重新授权后仍须 CAS，不会覆盖新选择。更换政策不妨碍撤回已记录的旧用途。隐私成功响应禁止缓存，错误使用公共 REST envelope。

运营方配置示例（仅示意，不能直接用于发布）：

```toml
mode = "multi_tenant"

[privacy]
hosted = true
notice_version = "operator-notice-v1"
terms_version = "operator-terms-v1"
privacy_url = "https://operator.example/privacy"
terms_url = "https://operator.example/terms"
allowed_regions = ["operator-selected-region"]

[privacy.purpose_versions]
external_ai = "actual-recipient-ai-policy-v1"
external_tts = "actual-recipient-speech-policy-v1"
```

托管模式要求经过认证的 multi_tenant 部署；免登 single_user 不可冒充托管受众控制。无版本、HTTPS 链接或地区表时启动失败。政策按协调单版本部署安装；政策变动应先停止旧实例，再以一致配置启动。外部 AI/TTS 在所有部署模式均要求有效资格、通知、条款及用途。

托管 REST 业务认证和 MCP tools/resources 检查资格。登录及工作区选择是已有账户的最小 bootstrap；启用开放注册的托管实例可以通过密码开户，必须在同一事务内保存三个当前资格记录。OIDC 自动开户继续关闭。见[注册契约](../protocol.md#托管注册2350)。隐私、注销、导出与擦除不因缺同意而锁死。API Token/MCP 不能替用户更新同意，但执行时继承用户当前限制。

私有资产在对象读取前和释放 200/206/304 响应前复核资格，包括 Range 和条件请求；公开内置资产保持可访问。OIDC 新身份绑定在发起、回调暂存及身份提交事务中复核托管资格；登录与解绑仍属于可访问的身份/账户权利流程。

命令式 TTS 的 `tts.commands[].external_transfer` 默认 true，使用相同的 `external_tts` 准入与发布屏障。运营方确认不联网的离线命令可显式设为 false；自动探测的 espeak-ng 为本地引擎。更换能力声明会改变缓存配置摘要，不能复用旧配置生成的结果。

撤回提交先于下一次准入时不会发送；provider attempt 已提交时传输可能已开始，返回后再次复核修订。外部 AI 的准入、attempt 与发布事务复核捕获修订，修订变化立即清旧正文和原凭据；已尝试费用证据及晚到结算继续保留；TTS 保存/发布使用同一 SQL fence，清除尚未发布的数据库音频，继续保留费用与对象补偿证据。

已发布的共享内容沿用既有内容生命周期，撤回用途后仍可由有权限的成员访问。对象历史版本和备份副本按部署的保留与删除策略处理。恢复旧快照时，运营方须在隔离环境重放快照后的撤回记录，核对旧任务和暂存输出，再开放服务。参见[保留政策](retention-policy.md)和[恢复操作](recovery-runbook.md)。

恢复发现未发布 TTS 的原始修订、资格、凭据或政策已失效时，在同一 SQL 事务撤销旧 claim、清除暂存音频、终结请求并写入稳定失败回执。无 provider attempt 才释放预留；已有 attempt 的费用责任继续保留。请求终结不代表对象清理或不确定费用已结清，上传意图、attempt 和晚到精确版本回执仍归原持久责任所有者。重新授权及重启不复活旧工作，不增加租约或时间窗口。

个人完整导出包含 account/purpose 隐私记录；旧范围导出包含本人用途状态。账户删除及成员离开通过外键级联，其他成员和其他租户记录保留。状态只保留每种当前证据，不作为完整历史事件账本。分类期限/最小恢复证据另由 分类保留 定义。

持久 APKG/DeckPack 导入在受理前和 SQL 提交时复核收集资格。自动外部 TTS 在内容受理前检查 `external_tts`，并把政策和修订保存在原始导入授权证据中；恢复交接沿用该修订，不因重新授权取得新证据。旧导入没有用途证据时不能触发外部 TTS，本地语音仍可恢复。个人导出按本人导入关联自动语音回执，工作区导出包含该工作区回执；离开、删除及销户清除导入输入、结果与自动语音回执，保留最小计量及精确对象清理责任。
