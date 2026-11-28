# 代码生成参考

- [MCP 工具、资源与提示](mcp-tools.md) 来自实际目录、参数 Schema、静态资源/提示描述与 OAuth 权限预检。
- [配置与环境变量](configuration.md) 来自 Rust 配置结构、合成默认实例、环境覆盖赋值与 Clap 属性。
- [HTTP 端点](http-endpoints.md) 来自 Rust 路由注册表达式、编译属性和注册函数旁的运行条件元数据。

## 更新与检查

从仓库根目录运行，需要 Node 和仓库 Rust 工具链。

```bash
scripts/gen-references --write
scripts/gen-references --check
```

## 权威源与维护

实现位于 [生成器](../../scripts/gen-references) 与 [Rust 测试模块](../../scripts/gen-references-rs/mod.rs)。

MCP 工具目录直接调用 `tools/list` 实现。生成器检查目录、分发和 OAuth 预检的名称集合相等。条件权限调用实际预检，并记录权限函数 AST 摘要，使新增条件也触发漂移。资源模板与提示从静态 JSON 定义提取，动态卡组实例以 URI 模板表达。资源内容和提示工作流的行为说明保留在 [MCP 文档](../mcp.md)。

配置遍历从 `Config` 可达的结构，数组元素用合成默认实例。必填字段显式标记。生成器不调用 `Config::load`、环境覆盖、密钥解析或 `AppState::build`。秘密字段只输出标记。环境映射读取实际赋值、别名及回退代码，新增复杂覆盖写法须扩展解析与负例。新增配置数组类型须登记其合成默认实例。

HTTP 清单扫描生产源码，忽略测试模块，保留链式方法、请求体层、GET 隐式 HEAD、编译条件和条件注册。运行条件元数据放在注册函数旁，API 挂载分支另从实际代码提取。新增 nest、动态路由路径、任意方法路由等未支持形式会失败，须先扩展生成器与回归测试。注册条件与启用校验的改动需一并审查元数据。认证、返回码与租户边界由链接到的行为测试验证。
