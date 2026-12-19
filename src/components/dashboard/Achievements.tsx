import { Flame, Lock, Sparkles, Target, Trophy } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { cn } from '../../lib/cn'
import { loadDashboardStats, type DashboardStats } from '../../services/stats/dashboardStats'
import { Card } from '../ui/Card'

const glyphMap: Record<string, LucideIcon> = {
  flame: Flame,
  sparkles: Sparkles,
  target: Target,
  trophy: Trophy,
}

export function Achievements() {
  const [achievements, setAchievements] = useState<DashboardStats['achievements']>([])

  useEffect(() => {
    loadDashboardStats()
      .then((stats) => setAchievements(stats.achievements))
      .catch((error) => console.error('加载成就失败', error))
  }, [])

  return (
    <Card
      eyebrow="Achievements / 成就"
      title="每一个坚持，都值得被记住"
      action={
        <span className="shrink-0 text-[11px] text-ink-muted">
          {achievements.filter((achievement) => achievement.unlocked).length} / {achievements.length} 已解锁
        </span>
      }
      className="xl:col-span-12"
    >
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {achievements.map((achievement) => {
          const Icon = glyphMap[achievement.glyph] ?? Sparkles
          return (
            <div
              key={achievement.id}
              className={cn(
                'group flex items-center gap-3 rounded-card border border-line p-3.5 transition-colors sm:block sm:p-4',
                achievement.unlocked ? 'bg-surface-alt' : 'bg-surface opacity-70',
              )}
            >
              <div
                className={cn(
                  'grid h-9 w-9 shrink-0 place-items-center rounded-full sm:mb-3 sm:h-10 sm:w-10',
                  achievement.unlocked ? 'bg-accent-soft text-accent' : 'bg-surface-alt text-ink-muted',
                )}
              >
                {achievement.unlocked ? (
                  <Icon className="h-[17px] w-[17px]" strokeWidth={1.8} />
                ) : (
                  <Lock className="h-[15px] w-[15px]" strokeWidth={1.7} />
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-[12px] font-semibold text-ink">{achievement.title}</p>
                <p className="mt-0.5 truncate text-[10px] text-ink-muted sm:whitespace-normal">
                  {achievement.description}
                </p>
              </div>
            </div>
          )
        })}
      </div>
    </Card>
  )
}
