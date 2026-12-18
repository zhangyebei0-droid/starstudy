/**
 * 课程主题合成：把课程已存的 presetId + overrides 合成一个可直接用的 ThemePreset；
 * 以及把照片主色合成为只含 5 个颜色令牌的 overrides。
 * 文字颜色 / 字体 / 圆角 / 阴影永远继承基础预设，保证字一直看得清。
 */
import { themePresets } from '../../themes/themePresets'
import type { ThemePreset } from '../../types'
import type { ThemeTokens } from '../../types'
import type { CourseRecord } from '../../types/domain'
import { pickAccentColor, mixHex, luminance } from './extractPalette'

/** 把课程的 presetId + overrides 合成为 ThemePreset；overrides 为空则直接返回基础预设 */
export function buildCoursePreset(course: CourseRecord): ThemePreset {
  const base =
    course.theme.presetId === 'custom'
      ? themePresets.editorial
      : themePresets[course.theme.presetId]
  const overrides = course.theme.overrides
  if (!overrides) return base

  // 返回新对象，不修改 themePresets 里的原始预设
  return {
    id: 'custom',
    name: '课程主题',
    tagline: '',
    tokens: {
      ...base.tokens,
      colors: { ...base.tokens.colors, ...overrides.colors },
      fonts: { ...base.tokens.fonts, ...overrides.fonts },
      layout: { ...base.tokens.layout, ...overrides.layout },
    },
  } as unknown as ThemePreset
}

/** 把照片主色合成为只改 5 个颜色令牌的 overrides */
export function buildPhotoOverrides(colors: string[]): Partial<ThemeTokens> {
  let accent = pickAccentColor(colors)
  if (luminance(accent) > 0.75) {
    accent = mixHex(accent, '#000000', 0.25)
  }
  const accentSoft = mixHex(accent, '#ffffff', 0.85)
  const surfaceAlt = mixHex(accent, '#ffffff', 0.93)
  const page = mixHex(accent, '#ffffff', 0.97)
  const line = mixHex(accent, '#ffffff', 0.88)

  // 只返回这 5 个颜色，不碰 ink / inkSoft / inkMuted / fonts / layout
  return {
    colors: { accent, accentSoft, surfaceAlt, page, line },
  } as unknown as Partial<ThemeTokens>
}
