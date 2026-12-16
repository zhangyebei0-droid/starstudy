/**
 * ⚠️ 演示数据（Demo）
 * 以下所有数值均为界面原型展示用的示例，不代表任何真实学习记录。
 * 后续接入本地存储 / 云端数据库后，此文件将被真实数据源替换。
 */
import type { Achievement, Course, DailyGoal, NavItem, WeeklyPoint } from '../types'

export const demoUser = {
  name: 'Lin',
  greetingName: 'Lin',
  persona: '示例形象 · Ava',
  personaNote: '由示例图片生成的视觉主题（原型占位）',
}

export const navItems: NavItem[] = [
  { id: 'home', label: '学习主页', icon: 'home', active: true },
  { id: 'words', label: '英语单词', icon: 'book' },
  { id: 'courses', label: '专业课程', icon: 'layers' },
  { id: 'focus', label: '专注模式', icon: 'timer' },
  { id: 'stats', label: '学习统计', icon: 'chart' },
  { id: 'settings', label: '个性化设置', icon: 'settings' },
]

export const demoGoals: DailyGoal[] = [
  { id: 'g1', title: '复习今日单词', detail: '英语 · 核心词汇', done: 26, target: 40, unit: '词' },
  { id: 'g2', title: '完成一节专业课', detail: '交互设计 · 信息架构', done: 1, target: 1, unit: '节' },
  { id: 'g3', title: '保持专注', detail: '番茄钟 · 深度工作', done: 50, target: 75, unit: '分钟' },
]

export const demoWords = {
  due: 42,
  reviewed: 26,
  mastered: 128,
  accuracy: 86,
}

export const demoCourses: Course[] = [
  { id: 'c1', title: '交互设计基础', chapter: '第 6 章 · 信息架构', progress: 68, tone: 'warm' },
  { id: 'c2', title: '数据结构与算法', chapter: '第 3 章 · 树与二叉树', progress: 34, tone: 'cool' },
]

export const demoPomodoro = {
  focusMinutes: 25,
  breakMinutes: 5,
  completedToday: 2,
}

export const demoStreak = {
  days: 12,
  best: 21,
}

export const demoWeekly: WeeklyPoint[] = [
  { label: '一', minutes: 45, active: true },
  { label: '二', minutes: 70 },
  { label: '三', minutes: 30 },
  { label: '四', minutes: 95, active: true },
  { label: '五', minutes: 60 },
  { label: '六', minutes: 20 },
  { label: '日', minutes: 0 },
]

export const demoAchievements: Achievement[] = [
  { id: 'a1', title: '持续七天', description: '连续学习满 7 天', glyph: 'flame', unlocked: true },
  { id: 'a2', title: '词汇百关', description: '累计掌握 100 个单词', glyph: 'sparkles', unlocked: true },
  { id: 'a3', title: '专注新手', description: '完成 5 次番茄钟', glyph: 'target', unlocked: true },
  { id: 'a4', title: '课程探索者', description: '完成 3 门课程', glyph: 'trophy', unlocked: false },
]
