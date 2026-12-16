import type { ReactNode } from 'react'
import { demoUser } from '../../data/dashboard'

const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']

function getGreeting(hour: number): string {
  if (hour < 6) return '夜深了'
  if (hour < 11) return '早上好'
  if (hour < 14) return '中午好'
  if (hour < 18) return '下午好'
  return '晚上好'
}

interface TopbarProps {
  children?: ReactNode
}

export function Topbar({ children }: TopbarProps) {
  const now = new Date()
  const dateLabel = `${now.getFullYear()} 年 ${now.getMonth() + 1} 月 ${now.getDate()} 日 · ${weekdays[now.getDay()]}`

  return (
    <header className="mb-7 flex flex-col gap-5 sm:mb-9 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <p className="eyebrow flex items-center gap-2">
          <span className="inline-block h-px w-5 bg-accent" />
          {dateLabel}
        </p>
        <h1 className="mt-3 font-display text-[30px] font-semibold leading-[1.15] tracking-tight text-ink sm:text-[38px]">
          {getGreeting(now.getHours())}，{demoUser.greetingName}
          <span className="text-accent">.</span>
        </h1>
        <p className="mt-2 text-[13px] text-ink-muted sm:text-sm">
          今天也要稳稳地，向前一点点。
        </p>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-3">
        <span className="rounded-pill border border-line bg-surface px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
          Demo Data · 示例数据
        </span>
        {children}
      </div>
    </header>
  )
}
