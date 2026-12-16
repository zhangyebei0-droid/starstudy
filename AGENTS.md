# StarStudy 协作约定

## 产品边界

- StarStudy 是**开源、可自行部署**的 AI 个性化学习空间，**学习功能是核心**，明星主题只是视觉个性化。
- 采用 Local-first：学习记录优先保存在浏览器 IndexedDB，图片和课程资料优先本地处理。
- 双层结构：Personal Dashboard 只聚合课程摘要；每门课程是独立 Course Space，以唯一 `courseId` 隔离数据。
- 内容与主题完全分离：改主题不动学习数据，改内容不动主题配置。
- 基础学习功能不依赖 AI API；AI 能力通过独立 Service 接口接入，供应商可替换，且 AI 只输出结构化 JSON。
- 不强制账号系统、云数据库和服务器；不硬编码 API Key，不提交真实密钥到 GitHub。
- 所有用户共用一套学习功能；主题更换不得影响学习数据。
- 这不是明星应援网站，不引入打榜/社区/应援类功能。

## 代码约定

- 技术栈：React + TypeScript + Vite + Tailwind CSS + lucide-react。
- 组件使用语义化 Tailwind 类（`bg-surface`、`text-accent`、`rounded-card` 等），**不要硬编码主题色**；颜色/字体/圆角/阴影统一走 CSS 变量。
- 主题令牌定义在 `src/themes/themePresets.ts`，组件不直接依赖具体主题 ID。
- 示例数据集中在 `src/data/dashboard.ts` 并标注 Demo；接入真实数据时替换数据源而非改写组件。
- 图片资源集中在 `src/assets/images/` 并通过 `index.ts` 导出，便于替换为用户上传图片。
- 一个模块一个组件文件；通用组件放 `components/ui/`。
- 保持 TypeScript strict 通过；新增功能后运行 `npm run typecheck` 与 `npm run build`。
- 不为未来功能提前引入后端依赖；AI 调用只在 `services/ai` 接口层，密钥只在服务端。
- IndexedDB 属于浏览器，不属于 Docker 容器；讨论持久化时必须区分浏览器端与服务器端。
- 课程数据实体一律带 `courseId`；领域模型定义在 `src/types/domain.ts`，新增实体先定义类型再写组件。
- 路由路径统一引用 `src/lib/routes.ts`，不要散落字符串路径。
- 页面展示层不直接访问 IndexedDB 或 AI 服务层，分别经数据层 / 内容引擎与 AI Service。
- AI 相关代码只在 `src/services/ai/`：新增模型实现 `AIProvider` 并在 `createProvider` 注册；不要改业务组件、Schema 或 Prompt。
- AI 输出必须是 Schema 校验通过的结构化 JSON，禁止输出 HTML / React 代码；内容生成与主题生成互不读取对方数据。
- 密钥只以 `keyRef` 引用存在：默认 proxy 模式浏览器不持有密钥，不写课程数据，不提交仓库。

## 当前阶段

任务 04：多模型 Provider 架构预留（接口 / Provider / Schema / Prompt / 门面骨架）。不改动已完成的首页与设计系统，不引入新依赖，不发起真实 API 调用。路由接入、IndexedDB 持久化、课程 CRUD、真实 AI 调用、登录、Docker 部署、复习算法等后续任务不在本阶段范围。
