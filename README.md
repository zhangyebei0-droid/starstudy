# StarStudy

**开源、可自行部署的 AI 个性化学习空间。** 用户可以从 GitHub 获取项目，在自己的电脑本地运行，也可以部署到自己的服务器。

学习功能是产品核心，明星主题只是个性化视觉体验：所有用户共用一套学习功能，视觉主题可以不同；更换明星图片不影响原有学习数据。

产品采用**双层结构**：

- **Personal Dashboard（个人学习主页）**：统一管理我的课程、今日学习、最近学习、学习统计、个人设置与全局主题。
- **Independent Course Space（独立课程空间）**：每份资料对应一个独立课程网站，拥有课程首页、章节目录、知识点、互动练习、复习计划、错题记录、学习进度与独立主题。

两层通过唯一 `courseId` 关联：主页聚合进度摘要，课程空间只读写自己课程的数据。

> 当前阶段：**核心学习功能已实现，可本地运行与部署**。路由、IndexedDB 持久化、课程 CRUD、课程空间、错题本、AI 生成课程、照片主题、Docker 与静态托管均已实现。

![StarStudy 学习首页（桌面端）](docs/screenshots/home-desktop.png)

![StarStudy 学习首页（移动端）](docs/screenshots/home-mobile.png)

---

## 核心特性

- **Local-first**：学习记录优先保存在用户浏览器本地（后续使用 IndexedDB），不强制账号、云数据库或服务器。
- **隐私友好**：基础功能不调用 AI API；图片与课程资料优先在本地处理。
- **可扩展 AI**：AI 能力通过独立 Service 接口调用，支持未来替换不同模型供应商；API Key 不会硬编码进源码，也不允许提交到 GitHub。
- **主题与数据解耦**：四套内置主题，切换主题不触碰学习数据；未来 AI 生成的主题 JSON 可直接接入。
- **开箱即用**：`npm install` + `npm run dev` 即可启动。

## 产品边界

- 学习是核心，主题是外壳；视觉个性化不得削弱学习功能。
- 功能同源、视觉异构：所有用户同一套学习功能，主题可以不同。
- 这不是明星应援网站，不引入打榜、应援、粉丝社区等非学习导向功能。

---

## 技术栈

React 18 + TypeScript + Vite 5 + Tailwind CSS 3 + lucide-react（图标）。

未引入 shadcn/ui：项目初始未配置该库，引入会附带多个 Radix 依赖，与"不无意义安装依赖"的要求冲突。当前使用自写轻量组件（`components/ui/`），后续如需可平滑替换。

---

## 本地运行（Windows / macOS）

前置条件：Node.js ≥ 18（推荐 20 LTS 或 22），npm ≥ 9。

```bash
git clone https://github.com/zhangyebei0-droid/starstudy.git StarStudy
cd StarStudy
npm install
npm run dev
```

浏览器打开终端显示的地址，默认 <http://127.0.0.1:5173>。

其他命令：

```bash
npm run typecheck   # TypeScript 类型检查
npm run build       # 类型检查 + 生产构建（输出到 dist/）
npm run preview     # 预览生产构建产物
```

> Windows 若 PowerShell 提示脚本策略限制，可改用 VS Code 的 Git Bash 终端，或以管理员身份执行 `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`。

部署到静态站点、Docker 或自有服务器的方式与注意事项见 [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)。

---

## 目录结构

```
.
├── .gitignore              排除依赖、构建产物、真实环境变量、本地数据
├── .env.example            环境变量模板（不含真实密钥；当前版本无需配置）
├── index.html
├── docs/
│   ├── PRD.md              产品需求
│   ├── ARCHITECTURE.md     系统架构（Local-first / AI Service 边界）
│   ├── DESIGN_SYSTEM.md    设计规范
│   └── DEPLOYMENT.md       部署文档
├── src/
│   ├── assets/images/      图片资源集中管理（替换用户照片只改这里）
│   ├── components/
│   │   ├── dashboard/      首页各内容模块（目标、单词、课程、番茄钟…）
│   │   ├── layout/         侧边栏 / 移动端导航 / 顶栏
│   │   ├── ui/             通用卡片与进度条（轻量自建组件）
│   │   └── ThemeSwitcher.tsx
│   ├── data/dashboard.ts   示例数据（标注为 Demo）
│   ├── hooks/useTheme.ts   主题状态与持久化
│   ├── lib/cn.ts           className 合并工具
│   ├── lib/routes.ts       路由路径单一来源（规划）
│   ├── themes/themePresets.ts  四套主题配置 + 转 CSS 变量函数
│   ├── types/index.ts      原型类型定义（Demo 数据）
│   ├── types/domain.ts     领域数据模型（课程/章节/错题/主题，以 courseId 隔离）
│   ├── services/ai/        多模型兼容骨架（接口/Provider/Schema/Prompt，无调用入口）
│   ├── App.tsx             页面组装与网格布局
│   ├── main.tsx            入口
│   └── index.css           Tailwind 入口 + 默认主题变量
```

---

## 主题系统

`src/themes/themePresets.ts` 中的配置与未来 AI 生成的主题 JSON 结构一致，分三组令牌：

- `colors` — 页面 / 卡片 / 文字 / 强调色 / 边框
- `fonts` — 标题字体与正文字体
- `layout` — 卡片圆角、胶囊圆角、卡片阴影

`themeToCssVars()` 把令牌注入根节点的 CSS 变量，Tailwind 语义类（如 `bg-surface`、`text-accent`、`rounded-card`）引用这些变量。切换主题只改变 CSS 变量，不触碰学习数据、不需重新编译。主题 ID 保存在 `localStorage`，仅作视觉偏好持久化。

顶栏右侧可实时切换 Editorial / Minimal / Dreamy / Dark Luxury 四套主题。

## 多模型兼容（架构预留）

StarStudy 不绑定某一家大模型。OpenAI GPT、DeepSeek、Claude 兼容端点和自定义端点都通过统一 `AIProvider` 接口接入；AI 只输出经过 Schema 校验的结构化 JSON，由本项目的组件渲染。当前**没有调用入口、不会发起请求、不产生费用**。详细设计见 [docs/AI_PROVIDERS.md](docs/AI_PROVIDERS.md)。

## 数据与隐私

- 当前版本的首页数值是**示例数据**，没有任何真实学习记录被写入或上传。
- 唯一持久化的是主题偏好（`localStorage`），不涉及学习数据。
- 后续学习记录将保存在浏览器 **IndexedDB**；它是浏览器本地数据，**不会随 Docker 容器或服务器卷保存**，详见 [架构说明](docs/ARCHITECTURE.md) 与 [部署文档](docs/DEPLOYMENT.md)。

---

## 路由规划（尚未接入路由库）

`/dashboard`（个人主页）、`/courses`、`/courses/new`、`/courses/:courseId`、`/courses/:courseId/chapters/:chapterId`、`/courses/:courseId/review`、`/courses/:courseId/settings`、`/settings`。路径常量见 `src/lib/routes.ts`，完整说明见 [PRD.md](docs/PRD.md) 与 [ARCHITECTURE.md](docs/ARCHITECTURE.md)。

## 已实现 / 未实现

**已实现**：首页、4 套主题、路由、IndexedDB（版本 6，11 个 store）、课程 CRUD、课程空间页面、知识点卡片与练习、答题记录与错题本、按章完成与已掌握、TXT / Markdown / PDF / DOCX / PPTX 导入与 AI 生成课程、照片主题、Docker 与静态托管配置、数据导出 / 导入、首页学习数据真实化、SM-2 复习算法、学习会话统计、单词系统、单词 AI 查询、专注模式页、学习统计页、从课文提取单词。

**未实现**（后续任务）：跨设备同步、注册登录、云端数据库。

## 许可证

`LICENSE` **尚未确定**：本项目计划开源，但许可证待项目成熟后由维护者选择。在此之前，请不要假定任何具体授权条款。
