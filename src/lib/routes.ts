/**
 * 路由路径的单一来源（规划定义）。
 *
 * 当前项目仍是单页原型，尚未引入 react-router；本文件只固化路径约定，
 * 后续接入路由时直接引用，避免散落的字符串路径。
 *
 * 职责划分：
 * - /dashboard            个人学习主页（聚合视图）
 * - /courses/*            课程管理 + 独立课程空间（每门课程一个 courseId）
 * - /settings             全局偏好、AI 配置、数据管理
 */
export const routes = {
  /** 个人学习主页（根路径 / 也指向这里） */
  dashboard: '/dashboard',

  /** 我的课程列表：搜索 / 创建 / 归档 / 删除 */
  courses: '/courses',

  /** 新建课程 */
  courseNew: '/courses/new',

  /** 独立课程首页 */
  course: (courseId: string) => `/courses/${courseId}`,

  /** 章节学习页：知识点与互动练习 */
  chapter: (courseId: string, chapterId: string) =>
    `/courses/${courseId}/chapters/${chapterId}`,

  /** 课程复习计划与错题记录 */
  review: (courseId: string) => `/courses/${courseId}/review`,

  /** 课程独立主题与课程设置 */
  courseSettings: (courseId: string) => `/courses/${courseId}/settings`,

  /** 全局设置 */
  settings: '/settings',
} as const

/** 所有课程相关路径共用的前缀，便于路由分组与权限/加载边界划分 */
export const courseRoutePrefix = '/courses'
