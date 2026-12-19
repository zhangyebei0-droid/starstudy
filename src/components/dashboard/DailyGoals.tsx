import { Check } from 'lucide-react'
import { useEffect, useState } from 'react'
import { cn } from '../../lib/cn'
import { loadDashboardStats } from '../../services/stats/dashboardStats'
import type { DailyGoal } from '../../types'
import { Card } from '../ui/Card'
import { ProgressBar } from '../ui/ProgressBar'

export function DailyGoals() {
  const [goals, setGoals] = useState<DailyGoal[]>([
    { id: 'g1', title: '今日答题', detail: '答题记录 · 今日', done: 0, target: 10, unit: '道' },
    { id: 'g2', title: '今日完成章节', detail: '章节进度 · 今日', done: 0, target: 1, unit: '章' },
    { id: 'g3', title: '今日掌握知识点', detail: '知识点 · 今日', done: 0, target: 3, unit: '个' },
  ])

  useEffect(() => {
    loadDashboardStats()
      .then((stats) => setGoals(stats.goals))
      .catch((error) => console.error('加载今日目标失败', error))
  }, [])

  const completion = Math.round(
    goals.reduce((sum, goal) => sum + Math.min(goal.done / goal.target, 1), 0) / goals.length * 100,
  )

  return (
    <Card
      eyebrow="Today / 今日计划"
      title="今日学习目标"
      action={
        <span className="shrink-0 rounded-pill bg-surface-alt px-2.5 py-1 text-[10px] font-semibold text-ink-soft">
          {completion}% 完成
        </span>
      }
      className="xl:col-span-5"
    >
      <div className="flex flex-col gap-5">
        {goals.map((goal, index) => {
          const percent = Math.min(100, Math.round(goal.done / goal.target * 100))
          const done = goal.done >= goal.target
          return (
            <div key={goal.id} className="flex items-start gap-3.5">
              <span
                className={cn(
                  'mt-0.5 grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full border',
                  done ? 'border-accent bg-accent text-white' : 'border-line text-ink-muted',
                )}
              >
                {done ? (
                  <Check className="h-3 w-3" strokeWidth={2.6} />
                ) : (
                  <span className="text-[10px] font-semibold tabular-nums">{index + 1}</span>
                )}
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="truncate text-[13px] font-semibold text-ink">{goal.title}</p>
                  <p className="shrink-0 text-[11px] font-semibold tabular-nums text-ink-soft">
                    {goal.done}
                    <span className="font-normal text-ink-muted"> / {goal.target} {goal.unit}</span>
                  </p>
                </div>
                <p className="mt-0.5 truncate text-[11px] text-ink-muted">{goal.detail}</p>
                <ProgressBar className="mt-2.5" value={percent} label={goal.title} />
              </div>
            </div>
          )
        })}
      </div>

      <p className="mt-auto border-t border-line pt-4 text-[11px] leading-relaxed text-ink-muted">
        节奏很稳。不必每天都满分，<span className="text-ink-soft">持续向前就够了</span>。
      </p>
    </Card>
  )
}
