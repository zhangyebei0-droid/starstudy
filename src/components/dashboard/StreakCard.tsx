import { Flame } from 'lucide-react'
import { demoStreak, demoWeekly } from '../../data/dashboard'
import { cn } from '../../lib/cn'
import { Card } from '../ui/Card'

/** 近 4 周学习打卡（示例数据：1 = 有学习记录） */
const demoCheckins = [
  [1, 1, 1, 1, 1, 0, 0],
  [1, 1, 1, 1, 1, 1, 0],
  [1, 1, 0, 1, 1, 1, 1],
  [1, 1, 1, 1, 1, 0, 0],
]

export function StreakCard() {
  return (
    <Card eyebrow="Streak / 坚持" className="xl:col-span-3">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-end gap-1.5">
            <p className="font-display text-[52px] font-semibold leading-[0.9] tabular-nums text-ink">
              {demoStreak.days}
            </p>
            <span className="mb-1 text-[13px] font-medium text-ink-muted">天</span>
          </div>
          <p className="mt-2.5 text-[12px] font-medium text-ink-soft">连续学习中</p>
        </div>
        <div className="grid h-10 w-10 place-items-center rounded-full bg-accent-soft text-accent">
          <Flame className="h-[19px] w-[19px]" strokeWidth={1.9} />
        </div>
      </div>

      <div className="mt-auto">
        <div className="flex justify-between gap-1.5">
          {demoWeekly.map((day) => (
            <div key={day.label} className="flex flex-1 flex-col items-center gap-2">
              <span
                className={cn(
                  'h-2 w-2 rounded-full',
                  day.minutes > 0 ? 'bg-accent' : 'bg-surface-alt ring-1 ring-line',
                )}
              />
              <span className="text-[10px] text-ink-muted">{day.label}</span>
            </div>
          ))}
        </div>
        <div className="mt-5">
          <p className="mb-2 text-[10px] text-ink-muted">近 4 周 · 每日记录</p>
          <div className="flex flex-col gap-1.5">
            {demoCheckins.map((week, weekIndex) => (
              <div key={weekIndex} className="flex gap-1.5">
                {week.map((checked, dayIndex) => (
                  <span
                    key={dayIndex}
                    className={cn(
                      'h-2 flex-1 rounded-[3px]',
                      checked ? 'bg-accent' : 'bg-surface-alt',
                    )}
                    title={checked ? '示例：当日有学习' : '示例：当日未学习'}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
        <p className="mt-4 border-t border-line pt-3 text-[11px] text-ink-muted">
          最佳记录 <span className="font-semibold text-ink-soft">{demoStreak.best} 天</span>
        </p>
      </div>
    </Card>
  )
}
