import { listCourses } from '../../data/localDb/courses'
import { listAllAttempts } from '../../data/localDb/attempts'
import { listAllStudySessions } from '../../data/localDb/studySessions'
import { listAllChapterProgress } from '../../data/localDb/chapterProgress'
import { listAllPointProgress } from '../../data/localDb/pointProgress'
import { listAllMistakes } from '../../data/localDb/mistakes'
import { listAllWords } from '../../data/localDb/words'

/** 把 ISO 时间转成本地日期，格式 YYYY-MM-DD */
function dayKey(iso: string): string {
  const d = new Date(iso)
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${month}-${day}`
}

/** 把 ISO 时间转成本地月份，格式 YYYY-M，例如 2026-12 */
function monthKey(iso: string): string {
  const d = new Date(iso)
  return `${d.getFullYear()}-${d.getMonth() + 1}`
}

export interface PerCourseStats {
  courseId: string
  title: string
  attempts: number
  correct: number
  accuracy: number
  focusMinutes: number
  completedChapters: number
  totalChapters: number
}

export interface LearningStats {
  totalAttempts: number
  totalCorrect: number
  overallAccuracy: number
  totalFocusMinutes: number
  totalFocusSessions: number
  totalMasteredPoints: number
  totalWords: number
  masteredWords: number
  totalMistakes: number
  resolvedMistakes: number
  totalCourses: number
  completedCourses: number
  weeklyFocus: { label: string; minutes: number }[]
  monthly: { label: string; attempts: number; focusMinutes: number }[]
  perCourse: PerCourseStats[]
}

export async function loadLearningStats(): Promise<LearningStats> {
  const [courses, attempts, sessions, chapters, points, mistakes, words] = await Promise.all([
    listCourses(),
    listAllAttempts(),
    listAllStudySessions(),
    listAllChapterProgress(),
    listAllPointProgress(),
    listAllMistakes(),
    listAllWords(),
  ])
  const totalAttempts = attempts.length
  const totalCorrect = attempts.filter((a) => a.correct).length
  const overallAccuracy = totalAttempts === 0 ? 0 : Math.round((totalCorrect / totalAttempts) * 100)
  const totalFocusMinutes = sessions.reduce((sum, s) => sum + s.minutes, 0)
  const totalFocusSessions = sessions.length
  const totalMasteredPoints = points.filter((p) => p.mastered).length
  const totalWords = words.length
  const masteredWords = words.filter((w) => w.mastered).length
  const totalMistakes = mistakes.length
  const resolvedMistakes = mistakes.filter((m) => m.resolved).length
  const totalCourses = courses.length
  const completedCourses = courses.filter(
    (c) => c.progress.totalChapters > 0 && c.progress.completedChapters === c.progress.totalChapters,
  ).length
  void chapters
  // 本周专注分钟（周一到周日），算法和 dashboardStats.ts 里算 weekly 的那段一样
  const now = new Date()
  const weekday = now.getDay() === 0 ? 7 : now.getDay()
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  monday.setDate(monday.getDate() - (weekday - 1))
  const labels = ['一', '二', '三', '四', '五', '六', '日']
  const weeklyFocus = labels.map((label, index) => {
    const d = new Date(monday)
    d.setDate(monday.getDate() + index)
    const key = dayKey(d.toISOString())
    const minutes = sessions
      .filter((s) => dayKey(s.startedAt) === key)
      .reduce((sum, s) => sum + s.minutes, 0)
    return { label, minutes }
  })
  // 近 6 个月（含当月），从早到晚排
  const monthly: LearningStats['monthly'] = []
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const key = `${d.getFullYear()}-${d.getMonth() + 1}`
    const monthAttempts = attempts.filter((a) => monthKey(a.answeredAt) === key).length
    const monthFocus = sessions
      .filter((s) => monthKey(s.startedAt) === key)
      .reduce((sum, s) => sum + s.minutes, 0)
    monthly.push({ label: `${d.getMonth() + 1}月`, attempts: monthAttempts, focusMinutes: monthFocus })
  }
  // 课程排行：按答题数从多到少排，没有答题记录的课程也列出来（0 道），排在最后
  const perCourse: PerCourseStats[] = courses
    .map((course) => {
      const courseAttempts = attempts.filter((a) => a.courseId === course.courseId)
      const correct = courseAttempts.filter((a) => a.correct).length
      const focusMinutes = sessions
        .filter((s) => s.courseId === course.courseId)
        .reduce((sum, s) => sum + s.minutes, 0)
      return {
        courseId: course.courseId,
        title: course.title,
        attempts: courseAttempts.length,
        correct,
        accuracy: courseAttempts.length === 0 ? 0 : Math.round((correct / courseAttempts.length) * 100),
        focusMinutes,
        completedChapters: course.progress.completedChapters,
        totalChapters: course.progress.totalChapters,
      }
    })
    .sort((a, b) => b.attempts - a.attempts)
  return {
    totalAttempts,
    totalCorrect,
    overallAccuracy,
    totalFocusMinutes,
    totalFocusSessions,
    totalMasteredPoints,
    totalWords,
    masteredWords,
    totalMistakes,
    resolvedMistakes,
    totalCourses,
    completedCourses,
    weeklyFocus,
    monthly,
    perCourse,
  }
}
