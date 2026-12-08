# Memoswish 隐私政策模板

> 运营方编辑底稿。所有 `{{...}}` 字段须填实，保留适用段落并核对启用功能。[目录说明](README.md)列出当前缺失的控制与发布验收，不能把待实施流程写成现有保证。

政策版本 `{{NOTICE_VERSION}}`。生效日期 `{{EFFECTIVE_DATE}}`。适用部署 `{{SERVICE_NAME_AND_ORIGINS}}`。

## 1. 谁负责处理

本服务由 `{{OPERATOR_LEGAL_NAME}}` 运营，地址为 `{{OPERATOR_ADDRESS}}`。隐私请求请联系 `{{PRIVACY_CONTACT}}`，数据保护负责人或代表为 `{{DPO_OR_REPRESENTATIVE_IF_APPLICABLE}}`。本政策覆盖 `{{APP_SERVER_WEBSITE_SCOPE}}`。工作区管理员、托管商及自行部署方的角色和责任为 `{{CONTROLLER_PROCESSOR_AND_WORKSPACE_ROLES}}`。

## 2. 适用人群与资格

本服务当前面向 `{{SUPPORTED_REGIONS}}` 的成年用户，地区成年标准为 `{{ADULT_AGE_BY_REGION}}`。资格检查方法、最少处理字段及保存期限为 `{{AGE_REGION_METHOD_FIELDS_AND_RETENTION}}`。年龄自述提供路由证据，其保障能力及适用的进一步措施为 `{{AGE_ASSURANCE_LIMITS_AND_MEASURES}}`。

年龄或地区不明、未成年或地区不支持的用户不能进入托管业务采集和外部传输。误收集的处理渠道及删除流程为 `{{INELIGIBLE_DATA_RESPONSE}}`。

## 3. 收集什么以及为何处理

部署的字段、位置与清理范围应与[数据清单](data-inventory.md)逐项核对。下表中的依据由运营方按具体用途及地区填写，条款接受、告知确认与可选用途同意各自记录。

| 用途 | 数据及来源 | 适用依据 | 拒绝或撤回的影响 |
| --- | --- | --- | --- |
| 账户、身份验证及工作区权限 | 用户提供的邮箱、显示名、密码哈希，身份提供者返回的 issuer/subject 和身份资料，会话/授权元数据、成员角色。 | `{{ACCOUNT_LAWFUL_BASIS}}` | `{{ACCOUNT_REQUIRED_FIELDS_AND_ALTERNATIVES}}` |
| 核心学习与同步 | 卡片/导入内容、学习行为、客户端实例 ID、反馈时间、记忆状态、重点标记及投递归因。行为包括停留、翻面、播放循环、滑动和长按。 | `{{LEARNING_LAWFUL_BASIS}}` | `{{CORE_LEARNING_EFFECT}}` |
| 外部 AI 解析，可选 | 卡片的指定教学字段、可选提问及目标语言，实际发送字段为 `{{AI_TRANSFER_FIELDS}}`，接收方见下表。 | `{{AI_BASIS_AND_PURPOSE_GRANT}}` | `{{AI_REFUSAL_EFFECT_AND_LOCAL_HEURISTIC_ROUTE}}` |
| 外部语音合成，可选 | 待朗读文字、声音/语言及合成参数，实际提供者请求字段为 `{{TTS_TRANSFER_FIELDS}}`。 | `{{TTS_BASIS_AND_PURPOSE_GRANT}}` | `{{TTS_REFUSAL_EFFECT_AND_LOCAL_ENGINE_ROUTE}}` |
| 安全、运行、恢复及用量 | 访问日志、请求路径/时间、错误分类、任务/上传回执、用量和未决提供者责任，实际基础设施日志字段为 `{{LOG_FIELDS}}`。 | `{{SECURITY_OPERATIONS_BASIS}}` | `{{NECESSARY_OPERATIONS_LIMITS}}` |
| 诊断、统计研究或实验，可选 | `{{OPTIONAL_DIAGNOSTIC_RESEARCH_FIELDS_OR_DISABLED}}`。 | `{{OPTIONAL_PURPOSE_BASIS_AND_GRANT_OR_DISABLED}}` | `{{WITHDRAWAL_EFFECT_OR_DISABLED}}` |

用户输入可能包含他人或敏感信息。请仅提交有权处理且与学习必要相关的内容。运营方对敏感内容的处理范围、必要性与额外保障为 `{{SENSITIVE_DATA_RULES}}`。个性化调度使用学习行为推导复习状态，适用的说明及相关权利为 `{{PERSONALIZATION_AND_AUTOMATED_DECISION_DETAILS}}`。

## 4. 数据流向与外部接收方

客户端连接用户选择的服务器。服务器按部署配置使用数据库、本地资产或 S3，调用已启用的身份、AI 或 TTS 提供者。外部 AI 解析会发送卡片正反面的标题、副标题和选定的教学字段，包括正文和引文文本、代码及其语言、LaTeX 公式、列表项、表头及表格内容、图片替代文本和链接标题。请求还包含学习者的可选提问和目标语言（本次请求未指定时采用卡片语言）。卡片和租户标识、图片文件、媒体路径、链接地址及任意附加属性均不作为卡片字段发送。运营方须按实际发行版本与部署配置披露发送字段，自托管及 BYOK 也适用。

| 功能/接收方 | 主体及联系方法 | 数据、目的与角色 | 地区/跨境机制 | 保存、训练使用与删除渠道 |
| --- | --- | --- | --- | --- |
| 托管、数据库、对象/备份存储及 CDN | `{{INFRA_RECIPIENTS}}` | `{{INFRA_FIELDS_PURPOSE_ROLE}}` | `{{INFRA_REGIONS_AND_TRANSFER_BASIS}}` | `{{INFRA_RETENTION_DELETION}}` |
| 登录身份提供者，仅启用项 | `{{IDENTITY_RECIPIENTS}}` | `{{IDENTITY_FIELDS_PURPOSE_ROLE}}` | `{{IDENTITY_REGIONS_AND_TRANSFER_BASIS}}` | `{{IDENTITY_RETENTION_DELETION}}` |
| 外部 AI，仅启用项 | `{{AI_RECIPIENTS_AND_MODEL_PROFILE}}` | `{{AI_FIELDS_PURPOSE_ROLE}}` | `{{AI_REGIONS_AND_TRANSFER_BASIS}}` | `{{AI_RETENTION_TRAINING_DELETION}}` |
| 外部 TTS，仅启用项 | `{{TTS_RECIPIENTS}}`（配置社区词句发音时包括 ElevenLabs） | `{{TTS_FIELDS_PURPOSE_ROLE}}`（词句文字、语言、模型、音色和合成参数） | `{{TTS_REGIONS_AND_TRANSFER_BASIS}}` | `{{TTS_RETENTION_TRAINING_DELETION}}` |
| 诊断/研究，仅启用项 | `{{OPTIONAL_RECIPIENTS_OR_DISABLED}}` | `{{OPTIONAL_FIELDS_PURPOSE_ROLE}}` | `{{OPTIONAL_REGIONS_AND_TRANSFER_BASIS}}` | `{{OPTIONAL_RETENTION_DELETION}}` |

工作区共享材料及管理员能够访问的范围为 `{{WORKSPACE_VISIBILITY}}`。用户授权的 API/MCP 客户端可能读取其权限内的数据，其接收方角色及撤销方式为 `{{DELEGATED_CLIENT_DETAILS}}`。转授权受原主体用途限制约束。依法披露、业务转移或其他披露情形与保障为 `{{OTHER_DISCLOSURES}}`。出售、广告及其他二次利用的实际情况为 `{{SALE_ADS_SECONDARY_USE_OR_DISABLED}}`。

## 5. 您的选择与撤回

政策链接位于 `{{BEFORE_ONBOARDING_POLICY_URL_AND_SETTINGS_PATH}}`，条款链接为 `{{TERMS_URL}}`。用途选择入口为 `{{PURPOSE_CONTROLS}}`，撤回入口为 `{{WITHDRAWAL_CONTROLS}}`。每一可选用途独立选择，拒绝后的功能影响见用途表。政策或接收方变化的通知和重新选择规则为 `{{VERSION_CHANGE_FLOW}}`。

撤回阻止之后的新准入，并按适用规则阻止结果保存与发布。已获准开始的外部请求可能已经传输，撤回后的提供者删除流程及未决费用证据处理为 `{{IN_FLIGHT_WITHDRAWAL_AND_PROVIDER_DELETION}}`。委托客户端和其他成员不能代替您授予可选用途。

## 6. 保存、删除与备份

运营方填写并发布[分类保留表](retention-policy.md)中的实际期限，政策公开地址为 `{{RETENTION_SCHEDULE_URL}}`。账户/内容、学习历史、会话、操作证据、日志、本地副本和备份各有终止条件。删卡后历史学习记录可以继续保留至适用成员/工作区擦除，最小防复活身份及未完成清理责任另行保留。

备份最长保存期为 `{{BACKUP_MAX_AGE}}`，清除周期为 `{{BACKUP_PURGE_CADENCE}}`。活动数据删除后，旧快照按到期计划清除。旧快照恢复须隔离并重放删除/撤回/撤销记录后才能对外服务。法定或争议保留的依据、最小范围、复核日和通知方式为 `{{LEGAL_HOLD_RULES}}`。

## 7. 权利与请求处理

依据 `{{APPLICABLE_LAW_AND_RIGHTS}}`，通过 `{{RIGHTS_REQUEST_CHANNEL_AND_EXTERNAL_DELETION_URL}}` 请求访问、导出、更正、删除、限制、反对或撤回适用同意。身份核验采用 `{{PROPORTIONATE_IDENTITY_CHECK}}`，处理期限、申诉及投诉机关为 `{{RESPONSE_DEADLINE_APPEAL_AND_AUTHORITY}}`。

工作区退出、工作区删除和全局销户的入口及影响为 `{{LIFECYCLE_ACTIONS_AND_SHARED_CONTENT_EFFECT}}`。个人导出与需完整导出权限的工作区共享材料分别提供，SQL 白名单在短事务物化，资产随后读取。导出在内存组装且缺 SQL/对象跨资源一致快照，适用范围和缺项应如实说明。服务端擦除返回 202 表示外部清理仍待处理。用户另存、分享、设备备份或其他接收方持有的副本，按 `{{LOCAL_AND_RECIPIENT_COPY_REQUESTS}}` 处理。

## 8. 安全、事件与变更

实际采用的传输、存储、访问控制、密钥及供应商保障为 `{{DEPLOYED_SECURITY_MEASURES}}`。安全事件联系及适用通知流程为 `{{INCIDENT_CONTACT_AND_NOTIFICATION}}`。新版本政策通过 `{{POLICY_CHANGE_CHANNEL}}` 告知，重大用途变化按适用要求重新取得选择证据。历史版本地址为 `{{POLICY_VERSION_ARCHIVE}}`。
