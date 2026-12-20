/**
 * 路由路径的单一来源（规划定义）。
 *
 * 所有页面导航与 <Route path> 都引用本文件，避免散落的字符串路径。
 * 导航用函数生成具体路径；路由匹配用 courseDetail 这样的模式常量。
 *
 * 职责划分：
 * - /dashboard            个人学习主页（聚合视图）
 * - /courses/*            课程管理 + 独立课程空间（每门课程一个 courseId）
 * - /settings             全局偏好、AI 配置、数据管理
 */
const COURSES_PATH = '/courses'

export const routes = {
  /** 个人学习主页（根路径 / 也指向这里） */
  dashboard: '/dashboard',

  /** 我的课程列表：搜索 / 创建 / 归档 / 删除 */
  courses: COURSES_PATH,

  /** 新建课程 */
  courseNew: `${COURSES_PATH}/new`,

  /** 从 TXT / Markdown 导入课程的路由模式（静态路径，仅用于 <Route path>） */
  courseImport: `${COURSES_PATH}/import`,

  /** 课程详情的路由模式，仅用于 <Route path>，不要用于导航 */
  courseDetail: `${COURSES_PATH}/:courseId`,

  /** 章节学习页的路由模式，仅用于 <Route path>，不要用于导航 */
  chapterDetail: `${COURSES_PATH}/:courseId/chapters/:chapterId`,

  /** 错题本的路由模式，仅用于 <Route path>，不要用于导航 */
  reviewDetail: `${COURSES_PATH}/:courseId/review`,

  /** 从 TXT / Markdown 导入课程 */
  importCourse: () => `${COURSES_PATH}/import`,

  /** 独立课程首页 */
  course: (courseId: string) => `${COURSES_PATH}/${courseId}`,

  /** 章节学习页：知识点与互动练习 */
  chapter: (courseId: string, chapterId: string) =>
    `${COURSES_PATH}/${courseId}/chapters/${chapterId}`,

  /** 课程复习计划与错题记录 */
  review: (courseId: string) => `${COURSES_PATH}/${courseId}/review`,

  /** 课程独立主题与课程设置 */
  courseSettings: (courseId: string) => `${COURSES_PATH}/${courseId}/settings`,

  /** 单词本 */
  words: '/words',

  /** 专注模式页 */
  focus: '/focus',

  /** 学习统计页 */
  stats: '/stats',

  /** 全局设置 */
  settings: '/settings',
} as const

/** 所有课程相关路径共用的前缀，便于路由分组与权限/加载边界划分 */
export const courseRoutePrefix = '/courses'
