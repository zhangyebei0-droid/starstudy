import type { DailyGoal } from '../../types'
import { listCourses } from '../../data/localDb/courses'
import { listAllAttempts } from '../../data/localDb/attempts'
import { listAllMistakes } from '../../data/localDb/mistakes'
import { listAllChapterProgress } from '../../data/localDb/chapterProgress'
import { listAllPointProgress } from '../../data/localDb/pointProgress'
import { listAllStudySessions } from '../../data/localDb/studySessions'
import { listAllWords } from '../../data/localDb/words'

/** 把 ISO 时间转成本地日期，格式 YYYY-MM-DD */
function dayKey(iso: string): string {
  const d = new Date(iso)
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${month}-${day}`
}

/** 判断一条 ISO 时间是不是今天（本地时间） */
export function isToday(iso: string): boolean {
  return dayKey(iso) === dayKey(new Date().toISOString())
}

/** 把 YYYY-MM-DD 转成当天本地午夜的 Date（用于按天推进） */
function dayDate(key: string): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** 两个日期字符串相差的天数（按本地日历日计算） */
function daysBetween(a: Date, b: Date): number {
  return Math.round(
    (Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) -
      Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) /
      86400000,
  )
}

export interface DashboardStats {
  todayAttempts: number
  todayCorrect: number
  todayAccuracy: number
  todayChapters: number
  todayMastered: number
  todayFocusMinutes: number
  focusSessionsToday: number
  dueWords: number
  totalWords: number
  masteredWords: number
  todayReviewedWords: number
  dueReviewCount: number
  totalMistakes: number
  resolvedMistakes: number
  streakDays: number
  bestStreak: number
  weeklyAttempts: number
  weekly: { label: string; count: number; active: boolean }[]
  bestWeekday: string
  checkins: boolean[][]
  goals: DailyGoal[]
  achievements: { id: string; title: string; description: string; glyph: string; unlocked: boolean }[]
}

/** 汇总首页所需的全部真实学习数据；没有数据的地方一律为 0 */
export async function loadDashboardStats(): Promise<DashboardStats> {
  const [courses, attempts, mistakes, chapters, points, sessions, words] = await Promise.all([
    listCourses(),
    listAllAttempts(),
    listAllMistakes(),
    listAllChapterProgress(),
    listAllPointProgress(),
    listAllStudySessions(),
    listAllWords(),
  ])

  // 今日数据
  const todayAttempts = attempts.filter((a) => isToday(a.answeredAt)).length
  const todayCorrect = attempts.filter((a) => isToday(a.answeredAt) && a.correct).length
  const todayAccuracy = todayAttempts === 0 ? 0 : Math.round((todayCorrect / todayAttempts) * 100)
  const todayChapters = chapters.filter((c) => c.completed && c.completedAt && isToday(c.completedAt)).length
  const todayMastered = points.filter((p) => p.mastered && p.masteredAt && isToday(p.masteredAt)).length

  // 今日专注
  const todaySessions = sessions.filter((s) => isToday(s.startedAt))
  const todayFocusMinutes = todaySessions.reduce((sum, s) => sum + s.minutes, 0)
  const focusSessionsToday = todaySessions.length

  // 错题数据
  const now = new Date()
  const nowIso = now.toISOString()

  // 单词数据
  const dueWords = words.filter((w) => !w.mastered && w.nextReviewAt <= nowIso).length
  const totalWords = words.length
  const masteredWords = words.filter((w) => w.mastered).length
  const todayReviewedWords = words.filter((w) => w.lastReviewedAt && isToday(w.lastReviewedAt)).length

  const dueReviewCount = mistakes.filter(
    (m) => !m.resolved && m.nextReviewAt && m.nextReviewAt <= nowIso,
  ).length
  const totalMistakes = mistakes.length
  const resolvedMistakes = mistakes.filter((m) => m.resolved).length

  // 连续天数：先收集所有答题日子，再从今天（或昨天）往前推
  const answerDays = new Set(attempts.map((a) => dayKey(a.answeredAt)))
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  if (!answerDays.has(dayKey(cursor.toISOString()))) {
    cursor.setDate(cursor.getDate() - 1)
  }
  let streakDays = 0
  while (answerDays.has(dayKey(cursor.toISOString()))) {
    streakDays += 1
    cursor.setDate(cursor.getDate() - 1)
  }

  // 最佳连续天数：在所有答题日子里找最长的一段
  const sortedDays = [...answerDays].sort()
  let bestStreak = 0
  let currentRun = 0
  let previousDay: Date | null = null
  for (const key of sortedDays) {
    const d = dayDate(key)
    currentRun = previousDay && daysBetween(previousDay, d) === 1 ? currentRun + 1 : 1
    if (currentRun > bestStreak) bestStreak = currentRun
    previousDay = d
  }

  // 本周（周一到周日）
  const weekday = now.getDay() === 0 ? 7 : now.getDay()
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  monday.setDate(monday.getDate() - (weekday - 1))
  const labels = ['一', '二', '三', '四', '五', '六', '日']
  const weekly = labels.map((label, index) => {
    const d = new Date(monday)
    d.setDate(monday.getDate() + index)
    const count = attempts.filter((a) => dayKey(a.answeredAt) === dayKey(d.toISOString())).length
    return { label, count, active: count > 0 && d.getTime() <= now.getTime() }
  })
  const weeklyAttempts = weekly.reduce((sum, point) => sum + point.count, 0)
  const maxCount = Math.max(...weekly.map((point) => point.count))
  const bestWeekday =
    maxCount === 0 ? '暂无' : `周${weekly.find((point) => point.count === maxCount)!.label}`

  // 近 4 周打卡格：含今天在内共 28 天，从早到晚排，每 7 天一行
  const recentDays: boolean[] = []
  for (let i = 27; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    d.setDate(d.getDate() - i)
    recentDays.push(answerDays.has(dayKey(d.toISOString())))
  }
  const checkins: boolean[][] = []
  for (let i = 0; i < 4; i += 1) checkins.push(recentDays.slice(i * 7, i * 7 + 7))

  // 今日目标
  const goals: DailyGoal[] = [
    { id: 'g1', title: '今日答题', detail: '答题记录 · 今日', done: todayAttempts, target: 10, unit: '道' },
    { id: 'g2', title: '今日完成章节', detail: '章节进度 · 今日', done: todayChapters, target: 1, unit: '章' },
    { id: 'g3', title: '今日掌握知识点', detail: '知识点 · 今日', done: todayMastered, target: 3, unit: '个' },
    { id: 'g4', title: '今日专注', detail: '专注会话 · 今日', done: todayFocusMinutes, target: 60, unit: '分钟' },
    { id: 'g5', title: '今日复习单词', detail: '单词本 · 今日', done: todayReviewedWords, target: 10, unit: '个' },
  ]

  // 成就
  const masteredPoints = points.filter((p) => p.mastered).length
  const correctAttempts = attempts.filter((a) => a.correct).length
  const completedCourses = courses.filter(
    (c) => c.progress.totalChapters > 0 && c.progress.completedChapters === c.progress.totalChapters,
  ).length
  const achievements = [
    { id: 'a1', title: '持续七天', description: '连续学习满 7 天', glyph: 'flame', unlocked: streakDays >= 7 },
    { id: 'a2', title: '融会贯通', description: '累计掌握 10 个知识点', glyph: 'sparkles', unlocked: masteredPoints >= 10 },
    { id: 'a3', title: '初试身手', description: '答对第 1 道题', glyph: 'target', unlocked: correctAttempts >= 1 },
    { id: 'a4', title: '课程探索者', description: '完成 3 门课程', glyph: 'trophy', unlocked: completedCourses >= 3 },
  ]

  return {
    todayAttempts,
    todayCorrect,
    todayAccuracy,
    todayChapters,
    todayMastered,
    todayFocusMinutes,
    focusSessionsToday,
    dueWords,
    totalWords,
    masteredWords,
    todayReviewedWords,
    dueReviewCount,
    totalMistakes,
    resolvedMistakes,
    streakDays,
    bestStreak,
    weeklyAttempts,
    weekly,
    bestWeekday,
    checkins,
    goals,
    achievements,
  }
}
