import { BarChart3, BookOpen, Home, Layers, Settings, Sparkles, Timer } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { demoUser, navItems } from '../../data/dashboard'
import { cn } from '../../lib/cn'

const iconMap: Record<string, LucideIcon> = {
  home: Home,
  book: BookOpen,
  layers: Layers,
  timer: Timer,
  chart: BarChart3,
  settings: Settings,
}

interface SidebarProps {
  themeName: string
}

export function Sidebar({ themeName }: SidebarProps) {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[252px] flex-col border-r border-line bg-surface px-6 py-7 lg:flex">
      <div className="flex items-center gap-3">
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
      </div>

      <p className="eyebrow mb-3 mt-11">Workspace</p>
      <nav className="flex flex-col gap-1" aria-label="主导航">
        {navItems.map((item) => {
          const Icon = iconMap[item.icon] ?? Home
          const active = item.active
          return (
            <button
              key={item.id}
              type="button"
              title={active ? undefined : '该模块将在后续任务中开放'}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] transition-colors duration-200',
                active
                  ? 'bg-accent-soft font-semibold text-accent'
                  : 'text-ink-soft hover:bg-surface-alt hover:text-ink',
              )}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={active ? 2.1 : 1.7} />
              <span className="truncate">{item.label}</span>
              {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-accent" />}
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
