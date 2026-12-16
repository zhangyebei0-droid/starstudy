import type { CSSProperties } from 'react'
import type { ThemeId, ThemePreset } from '../types'

/**
 * 主题预设。结构与未来 AI 生成的主题 JSON 一致：
 * 只需替换 colors / fonts / layout 三个令牌组，即可换肤，
 * 不触碰任何学习数据与业务逻辑。
 */
export const themePresets: Record<ThemeId, ThemePreset> = {
  editorial: {
    id: 'editorial',
    name: 'Editorial',
    tagline: '暖纸与砖红 · 杂志感',
    tokens: {
      colors: {
        page: '#f5f2ec',
        surface: '#ffffff',
        surfaceAlt: '#efeae0',
        ink: '#1f1c18',
        inkSoft: '#4e4840',
        inkMuted: '#8f887c',
        accent: '#9c3f2f',
        accentSoft: '#f2e3dd',
        line: '#e6e0d5',
      },
      fonts: {
        display: "'Playfair Display', 'Songti SC', Georgia, serif",
        body: "'DM Sans', 'PingFang SC', 'Microsoft YaHei', sans-serif",
      },
      layout: {
        cardRadius: '18px',
        pillRadius: '999px',
        cardShadow: '0 1px 2px rgba(31,28,24,0.04), 0 8px 24px rgba(31,28,24,0.035)',
        liftShadow: '0 12px 40px rgba(31,28,24,0.10)',
      },
    },
  },

  minimal: {
    id: 'minimal',
    name: 'Minimal',
    tagline: '黑白灰 · 克制留白',
    tokens: {
      colors: {
        page: '#fafafa',
        surface: '#ffffff',
        surfaceAlt: '#f1f1f1',
        ink: '#18181b',
        inkSoft: '#52525b',
        inkMuted: '#9b9ba3',
        accent: '#27272a',
        accentSoft: '#ececec',
        line: '#e7e7e7',
      },
      fonts: {
        display: "'DM Sans', 'PingFang SC', sans-serif",
        body: "'DM Sans', 'PingFang SC', 'Microsoft YaHei', sans-serif",
      },
      layout: {
        cardRadius: '8px',
        pillRadius: '999px',
        cardShadow: '0 1px 2px rgba(0,0,0,0.03)',
        liftShadow: '0 8px 30px rgba(0,0,0,0.08)',
      },
    },
  },

  dreamy: {
    id: 'dreamy',
    name: 'Dreamy',
    tagline: '雾紫与柔光 · 轻盈',
    tokens: {
      colors: {
        page: '#f4f1f9',
        surface: '#ffffff',
        surfaceAlt: '#eae3f5',
        ink: '#332b45',
        inkSoft: '#5d5472',
        inkMuted: '#9b93ad',
        accent: '#7b5bbd',
        accentSoft: '#eee6fb',
        line: '#e5ddf1',
      },
      fonts: {
        display: "'Playfair Display', 'Songti SC', Georgia, serif",
        body: "'DM Sans', 'PingFang SC', 'Microsoft YaHei', sans-serif",
      },
      layout: {
        cardRadius: '24px',
        pillRadius: '999px',
        cardShadow: '0 2px 6px rgba(80,60,130,0.05), 0 12px 30px rgba(80,60,130,0.06)',
        liftShadow: '0 16px 42px rgba(80,60,130,0.14)',
      },
    },
  },

  darkLuxury: {
    id: 'darkLuxury',
    name: 'Dark Luxury',
    tagline: '墨黑与香槟金 · 沉静',
    tokens: {
      colors: {
        page: '#131210',
        surface: '#1d1b18',
        surfaceAlt: '#282520',
        ink: '#f4efe5',
        inkSoft: '#c6beb0',
        inkMuted: '#857d71',
        accent: '#c9a227',
        accentSoft: '#332c19',
        line: '#34302a',
      },
      fonts: {
        display: "'Playfair Display', 'Songti SC', Georgia, serif",
        body: "'DM Sans', 'PingFang SC', 'Microsoft YaHei', sans-serif",
      },
      layout: {
        cardRadius: '14px',
        pillRadius: '999px',
        cardShadow: '0 1px 2px rgba(0,0,0,0.3), 0 10px 30px rgba(0,0,0,0.22)',
        liftShadow: '0 16px 44px rgba(0,0,0,0.45)',
      },
    },
  },
}

export const themeIds = Object.keys(themePresets) as ThemeId[]

/** 将主题令牌转换为可注入根节点的 CSS 变量 */
export function themeToCssVars(preset: ThemePreset): CSSProperties {
  const { colors, fonts, layout } = preset.tokens
  return {
    '--color-page': colors.page,
    '--color-surface': colors.surface,
    '--color-surface-alt': colors.surfaceAlt,
    '--color-ink': colors.ink,
    '--color-ink-soft': colors.inkSoft,
    '--color-ink-muted': colors.inkMuted,
    '--color-accent': colors.accent,
    '--color-accent-soft': colors.accentSoft,
    '--color-line': colors.line,
    '--font-display': fonts.display,
    '--font-body': fonts.body,
    '--radius-card': layout.cardRadius,
    '--radius-pill': layout.pillRadius,
    '--shadow-card': layout.cardShadow,
    '--shadow-lift': layout.liftShadow,
  } as CSSProperties
}
