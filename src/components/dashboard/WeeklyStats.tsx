import { demoWeekly } from '../../data/dashboard'
import { cn } from '../../lib/cn'
import { Card } from '../ui/Card'

export function WeeklyStats() {
  const total = demoWeekly.reduce((sum, day) => sum + day.minutes, 0)
  const max = Math.max(...demoWeekly.map((day) => day.minutes), 1)

  return (
    <Card
      eyebrow="Overview / 学习统计"
      title="本周学习节奏"
      action={
        <div className="shrink-0 text-right">
          <p className="font-display text-[19px] font-semibold leading-none tabular-nums text-ink">{total}</p>
          <p className="mt-1 text-[10px] text-ink-muted">分钟</p>
        </div>
      }
      className="xl:col-span-4"
    >
      <div className="flex h-[150px] items-end justify-between gap-2 sm:gap-3">
        {demoWeekly.map((day) => {
          const height = day.minutes === 0 ? 4 : Math.max(10, Math.round(day.minutes / max * 100))
          return (
            <div key={day.label} className="flex h-full flex-1 flex-col items-center justify-end gap-2.5">
              <span
                className={cn(
                  'w-full max-w-[26px] rounded-t-[6px] transition-[height] duration-700 ease-out',
                  day.active ? 'bg-accent' : 'bg-surface-alt ring-1 ring-inset ring-line',
                )}
                style={{ height: `${height}%` }}
                title={`${day.label}：${day.minutes} 分钟（示例数据）`}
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
          状态最好的一天 · 周四
        </span>
        <span>日均 {Math.round(total / 7)} 分钟</span>
      </div>
    </Card>
  )
}
