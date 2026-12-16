/** 主题标识：所有用户共用学习功能，仅视觉主题不同 */
export type ThemeId = 'editorial' | 'minimal' | 'dreamy' | 'darkLuxury'

/** 主题令牌 —— 未来可由 AI 生成的主题 JSON 直接提供 */
export interface ThemeTokens {
  colors: {
    page: string
    surface: string
    surfaceAlt: string
    ink: string
    inkSoft: string
    inkMuted: string
    accent: string
    accentSoft: string
    line: string
  }
  fonts: {
    display: string
    body: string
  }
  layout: {
    cardRadius: string
    pillRadius: string
    cardShadow: string
    liftShadow: string
  }
}

export interface ThemePreset {
  id: ThemeId
  name: string
  tagline: string
  tokens: ThemeTokens
}

/** 示例数据模型（Demo）—— 不代表真实学习记录 */
export interface DailyGoal {
  id: string
  title: string
  detail: string
  done: number
  target: number
  unit: string
}

export interface Course {
  id: string
  title: string
  chapter: string
  progress: number
  tone: string
}

export interface WeeklyPoint {
  label: string
  minutes: number
  active?: boolean
}

export interface Achievement {
  id: string
  title: string
  description: string
  glyph: string
  unlocked: boolean
}

export interface NavItem {
  id: string
  label: string
  icon: string
  active?: boolean
}
