# StarStudy 架构说明

## 1. 定位与产品结构

StarStudy 是**开源、可自行部署的 AI 个性化学习空间**，采用 Local-first 架构。产品由两层组成：

- **Personal Dashboard（个人学习主页）**：统一管理所有课程、聚合学习数据、管理全局偏好与主题。
- **Independent Course Space（独立课程空间）**：每份学习资料对应一个独立课程网站，拥有自己的首页、章节、练习、复习、错题、进度和主题。

两层通过 `courseId` 关联：Dashboard 保存课程清单与进度摘要，Course Space 只读写自己 `courseId` 下的数据。

## 2. 架构原则

1. **Local-first**：用户数据默认留在用户设备上。
2. **内容与主题完全分离**：学习内容不存主题字段，主题配置不存内容字段。
3. **courseId 隔离**：所有课程数据以 `courseId` 为归属键，课程之间互不读写。
4. **主页只聚合，不复制**：Dashboard 只读进度摘要，不持有章节 / 知识点 / 题目原文。
5. **AI 输出结构化 JSON**：由稳定前端组件渲染，AI 不产出运行时逻辑。
6. **功能不依赖 AI**：无网络、无 Key 时基础学习照常可用。
7. **AI 可插拔**：供应商实现统一接口，业务代码不依赖具体 SDK。
8. **不强制基础设施**：不强制账号、云数据库和服务器。
9. **密钥安全**：API Key 不硬编码，不提交到 GitHub；默认代理模式浏览器不持有密钥。
10. **多模型兼容**：所有模型走统一 `AIProvider` 接口，能力可探测，换模型不改业务代码。
11. **渐进复杂度**：不为未来功能提前引入复杂后端。

## 3. 六层架构总览

```
┌─────────────────────────────────────────────────────────┐
│ ① 页面展示层   Dashboard / Course Space 页面与布局       │
├─────────────────────────────────────────────────────────┤
│ ② 学习组件层   知识卡片 · 题目 · 计算器 · 案例分析        │
├─────────────────────────────────────────────────────────┤
│ ③ 内容引擎     资料解析 · 知识提取 · AI 结构化生成        │
│ ④ 主题引擎     照片分析 · 配色 · 字体 · 布局 · 装饰       │
├─────────────────────────────────────────────────────────┤
│ ⑤ 数据层       课程 · 资料 · 进度 · 错题 · 主题 · 设置     │
│                 （IndexedDB，按 courseId 分区）           │
├─────────────────────────────────────────────────────────┤
│ ⑥ AI 服务层    可替换模型 / API Provider（可选）          │
└─────────────────────────────────────────────────────────┘
```

**关键依赖方向**：① → ② → ③/④ → ⑤；⑥ 只被 ③/④ 调用。页面展示层不得直接调用 AI 服务层，也不得直接操作 IndexedDB。

| 层 | 职责 | 当前实现状态 |
|---|---|---|
| ① 页面展示层 | Dashboard 页面、Course Space 页面、导航布局 | 只有 Dashboard 首页原型 |
| ② 学习组件层 | 按知识点类型渲染内容块与练习 | 只有 Card / ProgressBar 通用组件 |
| ③ 内容引擎 | 资料解析、知识提取、结构化输出 | 未实现（接口契约已定义） |
| ④ 主题引擎 | 照片分析、令牌生成、CSS 变量注入 | 预设令牌已实现，照片分析未实现 |
| ⑤ 数据层 | 课程实体、进度、错题、设置持久化 | 只有静态 Demo 数据 |
| ⑥ AI 服务层 | 可替换 Provider、密钥隔离 | 未实现（接口契约已定义） |

## 4. 技术选型

| 层 | 选择 | 理由 |
|---|---|---|
| 视图 | React 18 | 生态成熟、类型支持好 |
| 语言 | TypeScript（strict） | 领域模型需要明确类型约束 |
| 构建 | Vite 5 | 启动快、配置少，适配 Node 18+/20/22 |
| 路由 | 规划中（尚未引入路由库） | 路径常量已在 `src/lib/routes.ts` 固化 |
| 样式 | Tailwind CSS 3 + CSS 变量 | 语义类配合运行时变量，天然支持换肤 |
| 图标 | lucide-react | 单依赖、按需 tree-shaking |
| UI 组件 | 自写 `components/ui/` | 未配置 shadcn/ui，避免无意义依赖 |
| 学习数据（规划） | 浏览器 IndexedDB | Local-first 核心，离线可用、数据归用户 |
| AI（规划） | 独立 Service + 用户自部署代理 | 可替换供应商，密钥不进入浏览器产物 |

当前项目**没有**服务端、数据库、AI SDK、账号体系或路由库等依赖。

## 5. 目录与职责

现有结构（保持不动）：

```
src/
├── types/index.ts         原型类型（ThemeId / ThemeTokens / Demo 数据模型）
├── themes/themePresets.ts 四套主题令牌 + themeToCssVars()
├── hooks/useTheme.ts      主题状态、localStorage 持久化、data-theme 标记
├── data/dashboard.ts      首页 Demo 数据（统一标注）
├── assets/images/         图片资源集中管理
├── lib/cn.ts              className 拼接
├── components/ui/         通用 Card / ProgressBar
├── components/layout/     Sidebar / MobileNav / Topbar
├── components/dashboard/  首页各内容模块
├── App.tsx                首页组装
├── main.tsx               入口
└── index.css              Tailwind + 默认主题变量
```

本次新增（纯增量，未改动现有文件）：

```
src/types/domain.ts        领域数据模型定义（以 courseId 隔离）
src/lib/routes.ts          路由路径单一来源
src/services/ai/           多模型兼容骨架（接口 / Provider / Schema / Prompt / 门面）
```

后续按层补充，**不提前创建空目录**：`pages/`（Dashboard / Course Space）、`components/learning/`（学习组件层）、`engine/content/`（内容引擎）、`engine/theme/`（主题引擎）、`data/localDb/`（IndexedDB 访问层）。

AI 服务层已有代码骨架但无调用入口，不产生请求或费用详见 [AI_PROVIDERS.md](AI_PROVIDERS.md)。

## 6. 领域数据模型与课程隔离

完整 TypeScript 定义见 `src/types/domain.ts`。核心实体：

| 实体 | 主键 | 归属键 | 说明 |
|---|---|---|---|
| `CourseRecord` | `courseId` | — | 课程实体，含学科类型、状态、来源、进度摘要、主题配置 |
| `Chapter` | `chapterId` | `courseId` | 章节，含知识点 ID 列表 |
| `KnowledgePoint` | `pointId` | `courseId` | 知识点，内容存为 `ContentBlock[]` 结构化 JSON |
| `Exercise` | `exerciseId` | `courseId` | 练习题，类型决定所用学习组件 |
| `ReviewPlan` | `planId` | `courseId` | 复习计划，指向知识点 |
| `MistakeRecord` | `mistakeId` | `courseId` | 错题记录 |
| `CourseThemeConfig` | `courseId` | `courseId` | 课程独立主题，与内容字段无交叉 |
| `CourseProgressSummary` | 内嵌于课程 | `courseId` | 进度摘要，供 Dashboard 聚合读取 |
| `StudySession` | `sessionId` | `courseId` | 学习会话，用于统计 |
| `GlobalSettings` | 单条 | — | 全局偏好，不属于任何课程 |
| `AIProviderConfig` | 内嵌于设置 | — | 只存 Provider 标识与密钥**引用**，不存明文 |

### 隔离规则

1. 每个课程实体的主键都带 `courseId`；所有读写操作先按 `courseId` 限定范围。
2. 课程删除 / 归档只影响该 `courseId` 下的数据，不影响其他课程。
3. Dashboard 只读取 `CourseRecord.progress` 与 `lastPosition`，不读取 `Chapter` / `KnowledgePoint` 内容。
4. `CourseThemeConfig` 只包含预设 ID、令牌覆盖与封面引用；修改它不会触碰任何学习实体。
5. 全局主题 `GlobalSettings.themeId` 是默认值；课程可覆盖，覆盖项只写入该课程的 `CourseThemeConfig`。

### 结构化内容块

`ContentBlock` 是可辨识联合类型：`paragraph` / `heading` / `list` / `formula` / `callout` / `image` / `table`。AI 只能输出这些块，前端按 `type` 选择稳定组件渲染。这样即使模型更换，页面渲染逻辑不变。

## 7. IndexedDB 设计（规划）

| Object Store | keyPath | 索引 | 用途 |
|---|---|---|---|
| `courses` | `courseId` | `status`、`updatedAt` | 课程实体与进度摘要 |
| `chapters` | `[courseId, chapterId]` | `courseId` | 章节 |
| `knowledgePoints` | `[courseId, pointId]` | `courseId`、`chapterId` | 知识点内容块 |
| `exercises` | `[courseId, exerciseId]` | `courseId`、`chapterId` | 练习题 |
| `reviewPlans` | `[courseId, planId]` | `courseId`、`dueAt` | 复习计划 |
| `mistakes` | `[courseId, mistakeId]` | `courseId`、`resolved` | 错题 |
| `sessions` | `[courseId, sessionId]` | `courseId`、`startedAt` | 学习会话统计 |
| `themeConfigs` | `courseId` | — | 课程独立主题 |
| `settings` | `id` | — | 全局设置（单条） |
| `assets` | `assetRef` | — | 本地图片 / 资料 Blob |

复合键与索引保证"按课程取数"是默认路径，从存储层杜绝跨课程混读。当前这些 store **尚未创建**，数据仍来自 `src/data/dashboard.ts`。

## 8. 路由规划

路径常量见 `src/lib/routes.ts`：

| 路径 | 页面 | 读取的数据 |
|---|---|---|
| `/`、`/dashboard` | 个人学习主页 | 课程摘要 + 今日任务 + 统计 |
| `/courses` | 我的课程 | `courses` store |
| `/courses/new` | 新建课程 | 写入 `courses` / `themeConfigs` |
| `/courses/:courseId` | 课程首页 | 该课程摘要 + 最近章节 |
| `/courses/:courseId/chapters/:chapterId` | 章节学习 | 该课程章节 / 知识点 / 练习 |
| `/courses/:courseId/review` | 复习与错题 | 该课程复习计划 / 错题 |
| `/courses/:courseId/settings` | 课程主题与设置 | 该课程 `themeConfigs` |
| `/settings` | 全局设置 | `settings` store |

路由尚未接入；所有 `:courseId` 参数必须来自 `CourseRecord.courseId`，不得用数组下标或标题代替。静态托管时嵌套路径需配置回退到 `index.html`，详见 [DEPLOYMENT.md](DEPLOYMENT.md)。

## 9. 各层详细设计

### 9.1 页面展示层

- Dashboard：课程网格、搜索、今日学习、最近学习、统计、主题设置入口。只消费聚合数据与摘要。
- Course Space：课程首页 / 章节 / 复习 / 设置四个页面，全部以当前 `courseId` 为边界。
- 页面不直接访问 IndexedDB，统一经数据层接口；不直接调用 AI 服务。

### 9.2 学习组件层

可复用组件按知识点与练习类型选择：知识卡片、公式块、案例卡、选择题、填空题、简答题、计算器、案例分析。`ContentBlock` 的 `type` 决定渲染哪个组件；课程类型决定组件组合顺序，因此不同学科呈现不同页面结构，但组件本身共享。

### 9.3 内容引擎

职责：资料解析（文本 / PDF 等）、知识提取、AI 结构化生成。输出必须符合 `domain.ts` 中的实体与 `ContentBlock` 联合类型。解析与生成结果写入对应 `courseId` 下的数据层；不写主题配置。AI 不可用时允许手工录入等同结构的内容。

### 9.4 主题引擎

当前已实现：`themePresets` 的四套令牌 + `themeToCssVars()` 注入根元素 CSS 变量，组件只用语义类。未来扩展：照片分析产出 `CourseThemeConfig.overrides`，经同一令牌结构渲染。主题引擎只写 `themeConfigs` / `settings`，不写任何学习内容。

### 9.5 数据层

IndexedDB 访问层封装所有 CRUD，对外暴露按 `courseId` 限定范围的接口。Dashboard 的聚合查询也走这一层，但只读摘要 store。数据导入导出以 `courseId` 为单位，便于单课程迁移。

### 9.6 AI 服务层

基础学习功能不调用 AI API。多模型兼容骨架已落在 `src/services/ai/`，完整说明见 [AI_PROVIDERS.md](AI_PROVIDERS.md)。

- `AIProvider.ts`：统一接口、能力声明（`text` / `structuredJson` / `imageInput` / `fileInput` / `streaming`）、统一 `AIError`、超时与取消、图片输入预留。
- `providers/`：OpenAI 兼容协议共享实现 + OpenAI / DeepSeek / Custom 三个薄预设；工厂 `createProvider()` 决定实例。
- `schemas/`：CourseSchema / ChapterSchema / KnowledgeCardSchema / QuizSchema / FormulaSchema / StudyPlanSchema / ThemeSchema + 零依赖校验器；AI 禁止输出 HTML / React 代码。
- `prompts/`：学习内容生成与主题生成两套独立 Prompt。
- `AIService.ts`：门面，提供 `generateCourseContent()` 与 `generateTheme()`，负责 schema 校验、错误分类与重试，并提供 `testConnection()`。
- `config.ts`：设置页字段定义与默认密钥解析器（不提供任何密钥）。

约束：

1. 不同模型能力不同，调用前必须检查 `capabilities`，不能假设能力相同。
2. 传输默认 `proxy`：浏览器不持有密钥；`direct` 需用户显式选择并自担风险。
3. 密钥只以 `keyRef` 引用存在，不写课程数据、不写主题配置、不提交仓库。
4. 内容生成与主题生成相互独立：换照片/主题不重算知识内容，改内容不覆盖主题。
5. AI 不可用时基础学习照常运行（降级到内置主题与手工内容）；当前无调用入口，不产生请求或费用。

## 10. 环境变量与密钥安全

- `.env.example` 只含占位说明，不含真实密钥；`.gitignore` 排除 `.env` / `.env.*`。
- Vite 中 `VITE_` 前缀变量会进入浏览器产物，**禁止存放 API Key**。
- `AIProviderConfig.keyRef` 存的是引用名，不是密钥明文。
- 当前项目没有服务端代码，也不读取任何环境变量。

## 11. 部署视角下的存储边界

**IndexedDB 属于浏览器，不属于 Docker 容器，也不会因挂载卷自动保存。**

| 层 | 技术 | 位置 | 随 Docker 卷保存 |
|---|---|---|---|
| 课程 / 进度 / 错题（Local-first） | IndexedDB | 用户浏览器 | ❌ 否 |
| 主题偏好与课程主题 | localStorage / IndexedDB | 用户浏览器 | ❌ 否 |
| 服务端配置 / AI 缓存（未来） | 文件或数据库 | 容器或挂载卷 | ✅ 需显式配置卷 |

因此容器不应依赖浏览器存储完成服务端逻辑；若未来提供同步，才新增服务端数据库与显式持久卷。详见 [DEPLOYMENT.md](DEPLOYMENT.md)。

## 12. 状态与副作用边界

- `useTheme` 是当前唯一的全局 UI 状态，主题变化不触发学习数据写入。
- 番茄钟是纯前端计时，不写历史、不参与统计。
- 首页导航除主页外仍是占位入口，不伪造可交互页面。
- 新增的 `domain.ts` 与 `routes.ts` 只是类型 / 常量定义，不产生运行时副作用。

## 13. 已知边界

- 当前无路由、无 IndexedDB、无 AI 服务、无用户体系；所有首页数值均为 Demo。
- 六层架构中只有主题引擎（预设部分）与页面展示层（首页）有实际代码，其余为契约定义。
- `types/index.ts` 中的 `Course` 是首页 Demo 投影，与 `domain.ts` 的 `CourseRecord` 并存；后续阶段统一替换。
- LICENSE 尚未选定，待项目成熟后确定。
