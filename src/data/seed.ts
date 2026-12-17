/**
 * 首次启动的种子课程。
 * 从 demoCourses 的两门示例课转换而来，仅用于让首页/列表页首次打开不空白。
 * 只写一次（由 seedCoursesIfEmpty 判断 store 为空才写），写过之后只读数据库。
 */
import type { CourseRecord, SubjectType } from '../types/domain'

export const seedCourses: Array<Pick<CourseRecord, 'title' | 'subjectType'>> = [
  { title: '交互设计基础', subjectType: 'professional' },
  { title: '数据结构与算法', subjectType: 'science' },
]

/** 学科类型的中文标签，供列表/详情展示 */
export const subjectTypeLabels: Record<SubjectType, string> = {
  language: '语言学习',
  exam: '考试备考',
  professional: '专业课程',
  science: '理工学科',
  custom: '自定义',
}
