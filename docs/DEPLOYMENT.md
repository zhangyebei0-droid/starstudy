# StarStudy 部署文档

StarStudy 是**开源、可自行部署**的项目：从 GitHub 获取源码后，可以在个人电脑本地运行，也可以部署到自己的服务器。第一版优先保证本地部署体验，云端自部署作为兼容目标逐步完善。

## 1. 部署形态总览

| 形态 | 当前状态 | 数据存放位置 |
|---|---|---|
| 本地开发（Windows / macOS） | ✅ 支持 | 浏览器本地存储（目前主题偏好用 `localStorage`） |
| 静态构建产物本地预览 | ✅ 支持 | 同上 |
| 静态网站托管 | ✅ 支持 | 同上；无跨设备同步、需路由回退配置 |
| Docker / 自有服务器 | ✅ 支持 | **浏览器 IndexedDB 不会随容器保存**，见第 5 节 |

> 当前版本没有服务端、没有账号系统、没有云数据库。基础学习功能不依赖任何 AI API。

## 2. 本地运行（第一阶段）

前置条件：Node.js ≥ 18（推荐 20 LTS 或 22），npm ≥ 9。

```bash
git clone <你的仓库地址> StarStudy
cd StarStudy
npm install
npm run dev
```

浏览器打开终端显示的地址，默认 <http://127.0.0.1:5173>。

Windows 与 macOS 使用同一套命令，无需平台特定配置。Windows 若遇到 PowerShell 脚本策略限制，可改用 VS Code 的 Git Bash 终端，或执行 `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`。

## 3. 生产构建与本地预览

```bash
npm run typecheck   # TypeScript 检查
npm run build       # 输出到 dist/
npm run preview     # 本地预览构建产物
```

`dist/` 是纯静态资源，可用任意静态服务器托管（nginx、Caddy、`npx serve dist` 等）。**不要提交 `dist/`**，它已在 `.gitignore` 中。

## 4. 静态网站部署评估

可行，但需接受以下限制：

1. **路由**：当前已接入 BrowserRouter，静态托管必须配置所有路径回退到 index.html，否则直接访问或刷新子路径会 404。回退配置见本仓库的 vercel.json、netlify.toml 和 nginx.conf，不要改成 HashRouter。
2. **数据持久化**：学习记录保存在**用户自己的浏览器** IndexedDB 中，不会上传到服务器。因此换设备、换浏览器、清理浏览器数据都会导致记录不可见——这是 Local-first 的预期行为，不是故障。
3. **AI 能力**：静态站点无法安全持有 API Key。任何 AI 功能都必须调用用户自部署的服务端代理，且由用户自己配置密钥。

结论：静态托管适合作为「免服务器的使用入口」，但不能提供跨设备同步。

## 5. Docker / 自有服务器（后续目标）

### ⚠️ 最容易被误解的一点

**IndexedDB 是浏览器里的数据库，不属于 Docker 容器，也不会因为容器挂载卷就被保存。** 容器里的卷只保存服务器端文件；浏览器数据只在用户设备上。

因此未来 Docker 部署必须明确区分两类持久化：

| 层 | 技术 | 位置 | 是否随 Docker 卷保存 |
|---|---|---|---|
| 学习记录（Local-first） | IndexedDB | 用户浏览器 | ❌ 否 |
| 主题偏好 | localStorage | 用户浏览器 | ❌ 否 |
| 服务端配置 / AI 缓存（未来） | 文件或数据库 | 容器内或挂载卷 | ✅ 是（需显式配置卷） |

### 未来准备事项

1. 保持前端纯静态构建：Docker 镜像用多阶段构建，最终阶段仅用静态服务器托管 `dist/`。
2. AI Service 独立成服务端进程或单独容器，浏览器只访问其 HTTP 接口。
3. 密钥通过服务端环境变量或 secrets 注入，**绝不写进镜像层、前端代码或 `.env.example` 的真实值**。
4. 若未来提供可选的服务端同步，需新增服务端数据库并显式配置持久卷；这属于可选增强，不能成为基础学习功能的前提。
5. 容器不应依赖浏览器存储完成任何服务端逻辑。

## 6. AI 服务与密钥安全

- 基础学习功能（首页、主题、番茄钟、未来的单词与课程）不依赖 AI API。
- AI 能力通过独立 Service 接口调用，可替换不同模型供应商。
- Vite 中 `VITE_` 前缀的变量会被打包进浏览器端产物，**禁止用它们存放 API Key**。
- 推荐模式：浏览器 → 用户自部署的服务端代理 → AI 供应商；密钥只存在于服务端环境变量。
- `.env.example` 只包含占位说明，不含任何真实密钥；真实 `.env` 已被 `.gitignore` 排除。

## 7. 当前状态清单

- ✅ 本地 `npm install` / `npm run dev` / `npm run build`
- ✅ BrowserRouter 已接入，路由见 `src/lib/routes.ts`
- ✅ 学习记录保存在浏览器 IndexedDB（数据库版本 4，共 9 个 store）
- ✅ Docker 镜像：多阶段构建，nginx 托管 dist，见 `Dockerfile` 与 `nginx.conf`
- ✅ 静态托管：Vercel（`vercel.json`）与 Netlify（`netlify.toml`）均已配置 SPA 回退
- ✅ 数据备份：设置页可导出 / 导入全部学习数据的 JSON 备份
- 🔲 LICENSE 待项目成熟后确定，当前不指定许可证
- 🔲 跨设备同步尚未实现（可选增强，不做基础功能的前提）
