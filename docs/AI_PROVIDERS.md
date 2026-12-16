# StarStudy 多模型 Provider 架构

## 1. 目标与边界

StarStudy **不绑定任何一家模型服务商**。OpenAI GPT、DeepSeek、Claude 及任意兼容端点，都通过统一的 `AIProvider` 接口接入；换模型不需要改业务组件、Schema 或前端渲染。

本文件描述的是**架构预留**：接口、类型、校验器与 Provider 骨架已经写好，但项目当前**没有任何调用入口**，不会发起请求，不产生 API 费用。设置页的 AI 配置区域目前也只完成字段结构，没有真实表单与密钥输入。

## 2. 目录结构

```
src/services/ai/
├── AIProvider.ts                      统一接口、能力声明、错误与请求类型
├── AIService.ts                       门面：注册/选择 Provider、校验、重试、两类生成
├── config.ts                          设置页字段定义、默认密钥解析器
├── index.ts                           统一导出 + Provider 工厂
├── providers/
│   ├── OpenAICompatibleProvider.ts    OpenAI 兼容协议共享实现（构造请求/解析/错误映射）
│   ├── OpenAIProvider.ts              OpenAI 预设
│   ├── DeepSeekProvider.ts            DeepSeek 预设（复用兼容实现）
│   └── CustomProvider.ts              自定义兼容端点（含 Claude 兼容端点）
├── prompts/
│   └── index.ts                       内容生成 / 主题生成两套独立 Prompt
└── schemas/
    ├── types.ts                       CourseSchema 等统一输出契约
    ├── validate.ts                    零依赖轻量校验器
    └── index.ts                       校验器汇总
```

依赖方向：`AIService → AIProvider / schemas / prompts → providers`。领域配置类型放在 `src/types/domain.ts`，数据层不反向依赖服务层。

## 3. 统一接口（`AIProvider.ts`）

| 能力 | 接口 | 说明 |
|---|---|---|
| 文本请求 | `chat(request, options)` | 统一请求/响应体，屏蔽厂商协议差异 |
| 结构化 JSON | `structured<T>(request, options)` | Provider 负责取回并解析 JSON，校验交给 AIService |
| 模型名称配置 | `AIProviderRuntimeConfig.model` | 每个 Provider 实例独立配置 |
| 自定义 Base URL | `AIProviderRuntimeConfig.baseUrl` | 支持自建代理与兼容端点 |
| 统一错误 | `AIError` + `AIErrorCode` | auth / rate_limit / timeout / network / invalid_json / schema_mismatch / unsupported_capability / aborted / server / unknown |
| 超时与状态 | `RequestOptions.timeoutMs / signal`、`AIRequestStatus` | AbortController 统一处理超时与取消 |
| 图片输入预留 | `chatWithImages?()`、`AIImageInput` | 只有声明 `imageInput` 能力的 Provider 才提供 |

**能力声明 `ProviderCapabilities`**：`text`、`structuredJson`、`imageInput`、`fileInput`、`streaming`。调用方必须先查能力再调用，禁止假设所有模型支持相同输入输出。例如 DeepSeek 预设 `imageInput: false`，请求带图片时会直接抛 `unsupported_capability`。

## 4. 能力矩阵（预设）

| Provider | 默认 Base URL | 默认模型 | 文本 | JSON | 图片 | 实现方式 |
|---|---|---|---|---|---|---|
| OpenAI | `https://api.openai.com/v1` | `gpt-4o-mini` | ✅ | ✅ | ❌ | 兼容协议共享实现 |
| DeepSeek | `https://api.deepseek.com/v1` | `deepseek-chat` | ✅ | ✅ | ❌ | 兼容协议共享实现 |
| Claude | 用户配置 | 用户配置 | ✅ | ✅ | ❌ | 走兼容端点；原生 Anthropic 协议待单独实现 |
| Custom | 用户配置 | 用户配置 | 取决于端点 | 取决于端点 | 预设 ❌ | 兼容协议共享实现 |

默认值只是预设常量，不代表已购买或已调用。

## 5. 用户配置设计（设置页预留）

`src/services/ai/config.ts` 的 `AI_SETTINGS_FIELDS` 已定义设置页字段：

- 服务商选择（openai / deepseek / claude / custom）
- API Key（**只收集引用名 `keyRef`，不收集明文**）
- 模型名称
- API Base URL（可选）
- 测试连接（调用 `AIService.testConnection`）
- 设为默认模型（写入 `GlobalSettings.aiSettings.defaultProviderId`）

数据结构在 `src/types/domain.ts`：`AIProviderConfig`、`AISettings`、`GlobalSettings.aiSettings`。每个用户配置自己的服务商，**不存在开发者共享的全局密钥**。

### 密钥安全边界

| 模式 | 密钥位置 | 浏览器是否持有密钥 | 适用 |
|---|---|---|---|
| `proxy`（默认推荐） | 用户自己的服务端环境变量 | 否，请求不带 Authorization | 自部署代理 / Docker |
| `direct` | 用户本地安全存储（未来实现） | 是，用户需知情同意 | 纯本地实验 |

- `AICredentialResolver` 按 `keyRef` 在运行时解析密钥；默认实现 `noCredentials` 始终返回 `undefined`。
- 密钥不写入课程数据、不写主题配置、不写入 `keyRef` 之外的任何字段。
- `.gitignore` 排除 `.env*`、密钥文件与凭据目录；`.env.example` 不含真实值。
- Vite 的 `VITE_` 前缀变量会进入浏览器产物，禁止用于存放密钥。

## 6. AI 的两条独立职责

| 职责 | 方法 | Prompt | 输出 Schema | 写入位置 |
|---|---|---|---|---|
| 学习内容生成 | `generateCourseContent()` | `prompts.course` | `CourseSchema` | 课程实体（章节/知识点/练习/计划） |
| 个性化主题生成 | `generateTheme()` | `prompts.theme` | `ThemeSchema` | 课程主题 / 全局主题令牌 |

两条链路**互不读取对方数据**：

- 换明星照片或主题，只重新生成 `ThemeSchema`，不会重算知识内容。
- 修改课程内容，不会覆盖主题配置。
- 未来图片输入会先检查 `capabilities.imageInput`，不支持时明确报错而非静默降级。

## 7. 输出格式标准化与重试

禁止模型输出整份 HTML 或 React 代码。所有输出必须是结构化 JSON，并经过 `schemas/validate.ts` 校验：

- `CourseSchema` / `ChapterSchema` / `KnowledgeCardSchema` / `QuizSchema` / `FormulaSchema` / `StudyPlanSchema` / `ThemeSchema`
- 内容块 `ContentBlock` 复用 `domain.ts` 的可辨识联合类型（paragraph / heading / list / formula / callout / image / table）
- 主题令牌复用 `ThemeTokens`，不另造一套视觉字段

校验失败或遇到可重试错误（rate_limit / timeout / network / invalid_json / schema_mismatch）时，`AIService.runStructured` 按 `maxAttempts` 与退避间隔自动重试；不可重试错误（auth / unsupported_capability / aborted）直接抛出 `AIError`。校验器是零依赖的轻量实现，未来可替换而不影响调用方。

## 8. 将来新增一个模型需要改什么

1. 在 `providers/` 新增一个文件：若目标服务兼容 OpenAI 协议，只需用 `OpenAICompatibleProvider` 提供 id、默认 baseUrl、模型预设；否则实现 `AIProvider` 接口（含能力声明与错误映射）。
2. 在 `src/services/ai/index.ts` 的 `createProvider` 工厂加一个分支并导出创建函数。
3. 在 `config.ts` 的服务商下拉选项里加一项。
4. **不需要改**：`AIService`、所有 Schema、Prompt、学习组件、Dashboard、课程空间页面。

## 9. 当前状态

**已实现（代码层面）**：统一接口与错误/超时类型、三个 Provider 骨架与共享协议实现、Provider 工厂、Schema 类型与校验器、两套独立 Prompt、AIService 的校验+重试与测试连接结构、配置字段与密钥解析器。

**仅预留（未实现）**：真实 API 调用入口、设置页表单与密钥输入、本地安全存储、图片输入分析、PDF/DOCX/PPTX 解析、内容引擎与数据层写入、任何 Provider 的实例化调用。

首页、英语学习、番茄钟、学习统计以及双层产品规划均不受影响。
