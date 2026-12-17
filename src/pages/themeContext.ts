import { useOutletContext } from 'react-router-dom'
import type { ThemeId, ThemePreset } from '../types'

/** 通过 Outlet 共享的主题状态，保证全局只有一个 useTheme 实例 */
export interface ThemeOutletContext {
  theme: ThemePreset
  themeId: ThemeId
  setThemeId: (id: ThemeId) => void
  themeIds: ThemeId[]
}

export function useThemeContext(): ThemeOutletContext {
  return useOutletContext<ThemeOutletContext>()
}
