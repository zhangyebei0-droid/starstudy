import { Flame } from 'lucide-react'
import { useEffect, useState } from 'react'
import { cn } from '../../lib/cn'
import { loadDashboardStats, type DashboardStats } from '../../services/stats/dashboardStats'
import { Card } from '../ui/Card'

export function StreakCard() {
  const [streakDays, setStreakDays] = useState(0)
  const [bestStreak, setBestStreak] = useState(0)
  const [weekly, setWeekly] = useState<DashboardStats['weekly']>([])
  const [checkins, setCheckins] = useState<DashboardStats['checkins']>([])

  useEffect(() => {
    loadDashboardStats()
      .then((stats) => {
        setStreakDays(stats.streakDays)
        setBestStreak(stats.bestStreak)
        setWeekly(stats.weekly)
        setCheckins(stats.checkins)
      })
      .catch((error) => console.error('加载学习连续天数失败', error))
  }, [])

  return (
    <Card eyebrow="Streak / 坚持" className="xl:col-span-3">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-end gap-1.5">
            <p className="font-display text-[52px] font-semibold leading-[0.9] tabular-nums text-ink">
              {streakDays}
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
          {weekly.map((day) => (
            <div key={day.label} className="flex flex-1 flex-col items-center gap-2">
              <span
                className={cn(
                  'h-2 w-2 rounded-full',
                  day.count > 0 ? 'bg-accent' : 'bg-surface-alt ring-1 ring-line',
                )}
              />
              <span className="text-[10px] text-ink-muted">{day.label}</span>
            </div>
          ))}
        </div>
        <div className="mt-5">
          <p className="mb-2 text-[10px] text-ink-muted">近 4 周 · 每日记录</p>
          <div className="flex flex-col gap-1.5">
            {checkins.map((week, weekIndex) => (
              <div key={weekIndex} className="flex gap-1.5">
                {week.map((checked, dayIndex) => (
                  <span
                    key={dayIndex}
                    className={cn(
                      'h-2 flex-1 rounded-[3px]',
                      checked ? 'bg-accent' : 'bg-surface-alt',
                    )}
                    title={checked ? '当日有学习' : '当日未学习'}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
        <p className="mt-4 border-t border-line pt-3 text-[11px] text-ink-muted">
          最佳记录 <span className="font-semibold text-ink-soft">{bestStreak} 天</span>
        </p>
      </div>
    </Card>
  )
}
