import { useEffect, useState } from 'react'
import { cn } from '../../lib/cn'
import { loadDashboardStats, type DashboardStats } from '../../services/stats/dashboardStats'
import { Card } from '../ui/Card'

export function WeeklyStats() {
  const [weekly, setWeekly] = useState<DashboardStats['weekly']>([])
  const [bestWeekday, setBestWeekday] = useState('')

  useEffect(() => {
    loadDashboardStats()
      .then((stats) => {
        setWeekly(stats.weekly)
        setBestWeekday(stats.bestWeekday)
      })
      .catch((error) => console.error('加载本周统计失败', error))
  }, [])

  const total = weekly.reduce((sum, day) => sum + day.count, 0)
  const max = Math.max(...weekly.map((day) => day.count), 1)

  return (
    <Card
      eyebrow="Overview / 学习统计"
      title="本周学习节奏"
      action={
        <div className="shrink-0 text-right">
          <p className="font-display text-[19px] font-semibold leading-none tabular-nums text-ink">{total}</p>
          <p className="mt-1 text-[10px] text-ink-muted">道题</p>
        </div>
      }
      className="xl:col-span-4"
    >
      <div className="flex h-[150px] items-end justify-between gap-2 sm:gap-3">
        {weekly.map((day) => {
          const height = day.count === 0 ? 4 : Math.max(10, Math.round(day.count / max * 100))
          return (
            <div key={day.label} className="flex h-full flex-1 flex-col items-center justify-end gap-2.5">
              <span
                className={cn(
                  'w-full max-w-[26px] rounded-t-[6px] transition-[height] duration-700 ease-out',
                  day.active ? 'bg-accent' : 'bg-surface-alt ring-1 ring-inset ring-line',
                )}
                style={{ height: `${height}%` }}
                title={`${day.label}：${day.count} 道题`}
              />
              <span className={cn('text-[10px]', day.active ? 'font-semibold text-accent' : 'text-ink-muted')}>
                {day.label}
              </span>
            </div>
          )
        })}
      </div>

      <div className="mt-auto flex items-center justify-between border-t border-line pt-4 text-[11px] text-ink-muted">
        <span className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-accent" />
          状态最好的一天 · {bestWeekday}
        </span>
        <span>日均 {Math.round(total / 7)} 道</span>
      </div>
    </Card>
  )
}
