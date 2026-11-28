# AI 解释配置

## 模型与推理强度

`ai.model` 默认 `gpt-4o-mini`，可设置为 `gpt-6-luna` 或兼容接口支持的其他模型。运营方须核对模型的 JSON object 输出、`max_completion_tokens`、`service_tier = "default"` 和 usage 返回能力。端点安全限制继续要求 HTTPS OpenAI 官方地址或回环兼容服务，拒绝 URL 凭据、query、fragment、重定向和自动重试。

可选 `ai.reasoning_effort` 接受 `none`、`minimal`、`low`、`medium`、`high`。省略时请求完全省略该字段，显式 `"none"` 会发送字符串 `"none"`。`MEMOSWISH_AI_REASONING_EFFORT` 可覆盖 TOML，未知键、非法枚举、错误类型均拒绝，诊断不回显输入。各模型的有效强度子集需分别核验，gpt-6-luna 使用 `low`。[OpenAI 模型说明](https://developers.openai.com/api/docs/models/gpt-6-luna)

传统 `gpt-4o-mini` 及其 `2024-07-18` snapshot 在未配置推理强度时继续发送 `temperature = 0.3`。其他模型或显式配置推理强度时省略 temperature，沿用提供者默认采样。Chat Completions 使用顶层 `reasoning_effort`，解释流程无工具调用，保持 `max_completion_tokens = 1024`，该上限包含推理 token 与可见输出。推理耗尽上限导致正文不完整时仍按可信 usage 结算。[参数兼容指南](https://developers.openai.com/api/docs/guides/latest-model)、[请求参考](https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create)

运营方须在启用外部请求前，用实际提供者核对上述能力、推理强度及适用费率。配置校验不检查提供者的模型支持情况。自动结算时另行核对响应中的模型标识。

响应 `model` 通常必须与配置逐字相同。仅保留既有兼容例外：配置 `gpt-4o-mini` 时接受响应 `gpt-4o-mini-2024-07-18`，仍按捕获的配置费率结算；这是官方列出的别名与快照关系。[OpenAI 模型说明](https://developers.openai.com/api/docs/models/gpt-4o-mini)

固定配置 `gpt-4o-mini-2024-07-18` 时仅接受该快照，不接受别名或其他快照；其他配置模型一律逐字匹配。`gpt-4o-mini-evil`、`gpt-4o` 及任何附加后缀不享有兼容例外。`service_tier` 必须为 `default`，response id 与非负整数 token 总和也必须通过验证。其他别名若返回不同标识，配置应使用它实际返回的模型标识及对应费率。不匹配时保留 unresolved/holds，返回本地解释，人工核账按既有流程处理。配置及密钥轮转、推理强度变化参与缓存指纹，已尝试请求不会自动重发。

## 每工作区 $10、部署总额 $20

1 USD = 1,000,000 微货币，工作区对应 tenant scope。示例将部署及上游账户上限各设为 $20。共享同一上游账户的部署须使用同一个稳定的 `provider_account`，以便共享账本按同一账户额度核算。预算按 UTC 自然月核算已结算和预留金额，`unresolved_limit` 另外限制跨月累计的未结算金额。这些限额只覆盖此账本管理的解释请求。其他应用或 TTS 的上游消费由运营方另行管理。

```toml
[ai]
base_url = "https://api.openai.com/v1"
model = "gpt-6-luna"
reasoning_effort = "low"

[ai.budget]
deployment_id = "memoswish-self-hosted"
provider_account = "openai-owner"
pricing_version = "gpt6-luna-standard-conservative-20261112-v1"
currency = "USD"
# 示例于 2026-12-01 UTC 到期，启用前核对价格并设置适用期限。
valid_until_ms = 1796083200000
input_rate = 1
output_rate = 4
rate_denominator = 8
tenant_limit = 10000000
deployment_limit = 20000000
provider_limit = 20000000
unresolved_limit = 10000000
cache_entry_bytes = 16384
cache_tenant_bytes = 65536
cache_deployment_bytes = 262144
cache_ttl_ms = 3600000
```

由部署负责人通过 `MEMOSWISH_AI_API_KEY` 注入密钥，或在权限收紧的服务端配置文件中设置 `ai.api_key`。示例未包含密钥，单独加载有 base_url 而缺密钥时会拒绝启动。不得将真实凭据粘贴到日志、任务卡或诊断。配置校验先于建密钥、迁移和 provider 联系。外部调用还要求持久 request_id、允许执行的角色、当前 external_ai 用途同意及完整有效预算。

保守初始预留沿用 128000 输入 token 与 1024 输出 token，因此示例每次预留 16512 微货币。结算按配置费率与实际可信 token 计算，输入缓存优惠不另折扣。费率、上限或策略有效期变化使用新的 pricing_version，历史责任继续使用捕获策略。

## 每工作区 $0、总额 $0

零外部支出配置采用本地解释，省略整个 `[ai.budget]`，同时可保留未来启用所需的模型与推理设置。

```toml
[ai]
model = "gpt-6-luna"
reasoning_effort = "low"
```

完整 budget 中的 `tenant_limit = 0` 或 `deployment_limit = 0` 均会被启动校验拒绝。将现有配置切换为零支出时删除 `[ai.budget]` 表，既有 unresolved 责任仍须核账，不能用配置变更推定退款。缺预算的解释请求使用本地启发式，不发送上游请求。

## 启用前验证

启用外部解释前，用实际提供者账户确认模型权限、用量与账单，并检查返回的解释质量。
