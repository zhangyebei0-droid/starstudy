import { BarChart3, BookOpen, Home, Layers, Settings, Sparkles, Timer } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { NavLink, useLocation } from 'react-router-dom'
import { demoUser, navItems } from '../../data/dashboard'
import { cn } from '../../lib/cn'
import { routes } from '../../lib/routes'

const iconMap: Record<string, LucideIcon> = {
  home: Home,
  book: BookOpen,
  layers: Layers,
  timer: Timer,
  chart: BarChart3,
  settings: Settings,
}

/** 已接线的导航目标：其余项保持“即将开放”提示，不伪装成已实现 */
const navTargets: Record<string, string> = {
  home: routes.dashboard,
  courses: routes.courses,
  words: routes.words,
  focus: routes.focus,
  stats: routes.stats,
  settings: routes.settings,
}

interface SidebarProps {
  themeName: string
}

export function Sidebar({ themeName }: SidebarProps) {
  const location = useLocation()

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[252px] flex-col border-r border-line bg-surface px-6 py-7 lg:flex">
      <NavLink to={routes.dashboard} className="flex items-center gap-3">
        <div className="grid h-10 w-10 place-items-center rounded-[14px] bg-accent text-white shadow-card">
          <Sparkles className="h-[19px] w-[19px]" strokeWidth={1.9} />
        </div>
        <div>
          <p className="font-display text-[19px] font-bold leading-none tracking-tight text-ink">
            Star<span className="text-accent">Study</span>
          </p>
          <p className="mt-1.5 text-[9px] font-semibold uppercase tracking-[0.2em] text-ink-muted">
            Personal Learning Space
          </p>
        </div>
      </NavLink>

      <p className="eyebrow mb-3 mt-11">Workspace</p>
      <nav className="flex flex-col gap-1" aria-label="主导航">
        {navItems.map((item) => {
          const Icon = iconMap[item.icon] ?? Home
          const target = navTargets[item.id]
          const active = target ? location.pathname === target || (target !== routes.dashboard && location.pathname.startsWith(target)) : false
          const inner = (
            <>
              <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={active ? 2.1 : 1.7} />
              <span className="truncate">{item.label}</span>
              {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-accent" />}
              {!target && <span className="ml-auto text-[9px] text-ink-muted">即将开放</span>}
            </>
          )
          const className = cn(
            'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] transition-colors duration-200',
            active
              ? 'bg-accent-soft font-semibold text-accent'
              : target
                ? 'text-ink-soft hover:bg-surface-alt hover:text-ink'
                : 'cursor-not-allowed text-ink-muted',
          )

          return target ? (
            <NavLink key={item.id} to={target} aria-current={active ? 'page' : undefined} className={className}>
              {inner}
            </NavLink>
          ) : (
            <button key={item.id} type="button" disabled title="该模块将在后续任务中开放" className={className}>
              {inner}
            </button>
          )
        })}
      </nav>

      <div className="mt-auto">
        <div className="rounded-card border border-line bg-surface-alt p-4">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent text-[13px] font-semibold text-white">
              {demoUser.name.charAt(0)}
            </div>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold text-ink">{demoUser.name}</p>
              <p className="truncate text-[11px] text-ink-muted">示例账户 · Demo</p>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-[11px] text-ink-muted">
            <span>当前主题</span>
            <span className="font-semibold text-ink-soft">{themeName}</span>
          </div>
        </div>
        <p className="mt-4 text-center text-[10px] tracking-wide text-ink-muted">
          StarStudy · 原型演示 v0.1
        </p>
      </div>
    </aside>
  )
}
