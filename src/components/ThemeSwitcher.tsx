import { cn } from '../lib/cn'
import { themePresets } from '../themes/themePresets'
import type { ThemeId } from '../types'

interface ThemeSwitcherProps {
  value: ThemeId
  onChange: (id: ThemeId) => void
  ids: ThemeId[]
}

/** 顶栏主题切换器：仅改变视觉，不影响任何学习数据 */
export function ThemeSwitcher({ value, onChange, ids }: ThemeSwitcherProps) {
  return (
    <div className="flex items-center gap-3">
      <div className="hidden items-center gap-1 rounded-pill border border-line bg-surface p-1 sm:flex">
        {ids.map((id) => {
          const preset = themePresets[id]
          const active = id === value
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChange(id)}
              title={`${preset.name} · ${preset.tagline}`}
              aria-label={`切换到 ${preset.name} 主题`}
              aria-pressed={active}
              className={cn(
                'flex items-center gap-2 rounded-pill px-3 py-1.5 text-[11px] font-medium transition-all duration-200',
                active
                  ? 'bg-accent-soft text-accent shadow-sm'
                  : 'text-ink-muted hover:bg-surface-alt hover:text-ink-soft',
              )}
            >
              <span
                className="h-2.5 w-2.5 rounded-full ring-1 ring-black/10"
                style={{ background: preset.tokens.colors.accent }}
              />
              {preset.name}
            </button>
          )
        })}
      </div>

      <div className="flex items-center gap-1 rounded-pill border border-line bg-surface p-1 sm:hidden">
        {ids.map((id) => {
          const preset = themePresets[id]
          const active = id === value
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChange(id)}
              title={preset.name}
              aria-label={`切换到 ${preset.name} 主题`}
              aria-pressed={active}
              className={cn(
                'grid h-7 w-7 place-items-center rounded-full transition-transform',
                active && 'ring-2 ring-accent ring-offset-2 ring-offset-surface',
              )}
            >
              <span
                className="h-3 w-3 rounded-full ring-1 ring-black/10"
                style={{ background: preset.tokens.colors.accent }}
              />
            </button>
          )
        })}
      </div>
    </div>
  )
}
