# StarStudy 设计系统

## 1. 设计方向

**Editorial + Modern Dashboard**：像一本有秩序感的杂志，同时具备仪表盘的信息密度与效率。

- 杂志式排版：衬线标题、栏目标签（eyebrow）、细分隔线、非对称留白。
- 克制的卡片层次：每张卡片有呼吸空间，阴影很轻，靠留白与边框建立层级。
- 主视觉与功能平衡：明星图片只占首页约 5/12 宽、局部高度，不铺满屏幕。
- 桌面优先（≥1280px 为设计基准），移动端重排为单列 + 底部导航。

### 反模式（明确不做）

- 不做普通后台管理系统的密度与灰调。
- 不堆叠渐变、发光、霓虹等装饰效果。
- 不用大量彩色徽章和图标堆砌信息。
- 不把明星照片放大到压过学习功能。

## 2. 排版

| 层级 | 字体 | 字号 | 字重 | 用途 |
|---|---|---|---|---|
| 页面标题 | Display | 30 / 38px | 600 | 问候语 |
| 主视觉标题 | Display | 27 / 33 / 37px | 600 | Hero 区 |
| 卡片标题 | Display | 19 / 21px | 600 | 模块标题 |
| 指标大数 | Display | 24–52px | 600 | 天数、倒计时、复习数 |
| 正文 | Body | 12.5–13px | 400 | 说明文字 |
| 辅助 | Body | 10–11px | 400 | 栏目标签、脚注 |
| Eyebrow | Body | 11px | 600 | 全大写、字距 0.18em |

标题字体默认 `Playfair Display`（衬线），正文字体 `DM Sans`；中文回退到系统字体。字体通过 CSS 变量 `--font-display` / `--font-body` 控制，可由主题 JSON 覆盖（Minimal 主题即切换为无衬线标题）。

## 3. 颜色

语义色（组件只使用语义类，不写死色值）：

| 语义类 | CSS 变量 | 用途 |
|---|---|---|
| `bg-page` | `--color-page` | 页面底色 |
| `bg-surface` | `--color-surface` | 卡片底色 |
| `bg-surface-alt` | `--color-surface-alt` | 次级表面 / 进度槽 |
| `text-ink` | `--color-ink` | 主文字 |
| `text-ink-soft` | `--color-ink-soft` | 次级文字 |
| `text-ink-muted` | `--color-ink-muted` | 辅助文字 |
| `text-accent` / `bg-accent` | `--color-accent` | 强调与操作 |
| `bg-accent-soft` | `--color-accent-soft` | 强调底色 / 激活态 |
| `border-line` | `--color-line` | 边框与分隔线 |

### 四套主题令牌

| 主题 | Page | Surface | Ink | Accent | 圆角 |
|---|---|---|---|---|---|
| Editorial | `#f5f2ec` 暖纸 | `#ffffff` | `#1f1c18` | `#9c3f2f` 砖红 | 18px |
| Minimal | `#fafafa` | `#ffffff` | `#18181b` | `#27272a` 墨黑 | 8px |
| Dreamy | `#f4f1f9` 雾紫 | `#ffffff` | `#332b45` | `#7b5bbd` 紫 | 24px |
| Dark Luxury | `#131210` 墨黑 | `#1d1b18` | `#f4efe5` | `#c9a227` 香槟金 | 14px |

主题令牌完整定义见 `src/themes/themePresets.ts`，含字体与阴影配置。

## 4. 间距与形状

- 基础网格：4px。卡片内边距 20px（sm 以上 24px）。
- 卡片间距：16px（sm 以上 20px）。
- 圆角：卡片 8–24px（随主题），胶囊 999px，图标容器 10–14px。
- 阴影：`shadow-card` 极轻双层阴影；仅悬浮/强调使用 `shadow-lift`。
- 分隔线：1px `line` 色，用于卡片内部区块切分。

## 5. 组件规范

- **Card**：统一 eyebrow + 标题 + 可选 action 的头部，正文区 `flex-1`，底部说明用 `mt-auto` 对齐。
- **ProgressBar**：高度 6px，胶囊形，两端圆角；进度色随主题 accent。
- **环形进度**：SVG `strokeDasharray` / `strokeDashoffset`，9px 描边，圆角端点；中央显示大数。
- **导航**：当前项用 accent-soft 底 + accent 字 + 右侧圆点；其他项 hover 变 surface-alt。
- **图片**：`object-cover`，底部叠黑色渐变承载白色文字；图上标签用半透明白底 + 深色字。

## 6. 响应式断点

| 断点 | 布局 |
|---|---|
| ≥1280px（xl） | 252px 固定侧边栏 + 12 列网格；Hero 5/7 分，第二行 5/4/3，第三行 5/3/4，成就整行 |
| 1024–1279px（lg） | 侧边栏保留，内容单列堆叠 |
| 640–1023px（sm） | 顶部品牌条 + 单列卡片，Hero 图片在上文字在下 |
| <640px | 卡片内边距收缩，主题切换收为色点，底部固定横向导航 |

## 7. 可访问性

- 装饰性 SVG 设 `aria-hidden="true"`；主视觉图片提供说明性 `alt`。
- 进度条使用 `role="progressbar"` 与 `aria-valuenow`。
- 主题按钮提供 `aria-label` 与 `aria-pressed`。
- 交互控件均可键盘聚焦。

## 8. 课程主题继承（扩展约定）

独立课程空间复用同一套语义类与令牌机制，不另建第二套视觉语言：

- 全局 `GlobalSettings.themeId` 是默认主题；课程可通过 `CourseThemeConfig.overrides` 只覆盖需要的令牌。
- 覆盖项仍写入同一组 CSS 变量，组件无需知道主题来自全局还是课程。
- 课程封面图引用 `coverImageRef`，不把图片写进内容实体；换图只影响视觉。
- 不同学科通过组件**组合顺序**体现差异（见 PRD 内容组织方式），而不是改语义类或色值。
- 本章节为设计约定，课程主题设置界面尚未实现。
