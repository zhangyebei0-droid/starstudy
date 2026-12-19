import type { NavItem } from '../types'

export const navItems: NavItem[] = [
  { id: 'home', label: '学习主页', icon: 'home', active: true },
  { id: 'words', label: '英语单词', icon: 'book' },
  { id: 'courses', label: '专业课程', icon: 'layers' },
  { id: 'focus', label: '专注模式', icon: 'timer' },
  { id: 'stats', label: '学习统计', icon: 'chart' },
  { id: 'settings', label: '个性化设置', icon: 'settings' },
]

/** 全局布局用的称呼，非学习数据 */
export const demoUser = {
  name: 'Lin',
  greetingName: 'Lin',
}

/** 番茄钟时长配置 */
export const demoPomodoro = {
  focusMinutes: 25,
  breakMinutes: 5,
}
