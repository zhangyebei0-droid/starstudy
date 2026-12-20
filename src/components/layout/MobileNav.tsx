import { BarChart3, BookOpen, Home, Layers, Settings, Sparkles, Timer } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { NavLink, useLocation } from 'react-router-dom'
import { navItems } from '../../data/dashboard'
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

const navTargets: Record<string, string> = {
  home: routes.dashboard,
  courses: routes.courses,
  words: routes.words,
  focus: routes.focus,
  stats: routes.stats,
  settings: routes.settings,
}

export function MobileNav() {
  const location = useLocation()

  return (
    <>
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-surface px-5 py-3 backdrop-blur lg:hidden">
        <NavLink to={routes.dashboard} className="flex items-center gap-2.5">
          <div className="grid h-8 w-8 place-items-center rounded-[11px] bg-accent text-white">
            <Sparkles className="h-4 w-4" strokeWidth={2} />
          </div>
          <span className="font-display text-[17px] font-bold tracking-tight text-ink">
            Star<span className="text-accent">Study</span>
          </span>
        </NavLink>
        <span className="eyebrow">Demo</span>
      </header>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 flex justify-around overflow-x-auto border-t border-line bg-surface px-2 pb-[max(8px,env(safe-area-inset-bottom))] pt-2 backdrop-blur lg:hidden"
        aria-label="移动端导航"
      >
        {navItems.map((item) => {
          const Icon = iconMap[item.icon] ?? Home
          const target = navTargets[item.id]
          const active = target ? location.pathname === target || (target !== routes.dashboard && location.pathname.startsWith(target)) : false
          const inner = (
            <>
              <Icon className="h-[19px] w-[19px]" strokeWidth={active ? 2.1 : 1.7} />
              <span className="whitespace-nowrap">{item.label.replace('学习', '')}</span>
            </>
          )
          const className = cn(
            'flex min-w-[56px] flex-col items-center gap-1 rounded-xl px-2 py-1.5 text-[10px] transition-colors',
            active ? 'text-accent' : target ? 'text-ink-muted' : 'cursor-not-allowed text-ink-muted opacity-60',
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
    </>
  )
}
