import { useCallback, useEffect, useState } from 'react'
import { themeIds, themePresets, themeToCssVars } from '../themes/themePresets'
import type { ThemeId } from '../types'

const STORAGE_KEY = 'starstudy.theme'

function readStoredTheme(): ThemeId {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY) as ThemeId | null
    if (stored && themeIds.includes(stored)) return stored
  } catch {
    // 隐私模式下 localStorage 可能不可用，静默降级
  }
  return 'editorial'
}

export function useTheme() {
  const [themeId, setThemeId] = useState<ThemeId>(readStoredTheme)

  useEffect(() => {
    // 注入到根元素，让 body 背景等根级样式也随主题变化
    const variables = themeToCssVars(themePresets[themeId])
    Object.entries(variables).forEach(([key, value]) => {
      document.documentElement.style.setProperty(key, String(value))
    })
    document.documentElement.dataset.theme = themeId
    try {
      window.localStorage.setItem(STORAGE_KEY, themeId)
    } catch {
      // 忽略存储失败
    }
  }, [themeId])

  const theme = themePresets[themeId]
  const toggleTheme = useCallback((id: ThemeId) => setThemeId(id), [])

  return { theme, themeId, setThemeId: toggleTheme, themeIds }
}
