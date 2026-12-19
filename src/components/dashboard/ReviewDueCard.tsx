import { ArrowUpRight, BookOpen } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { routes } from '../../lib/routes'
import { loadDashboardStats } from '../../services/stats/dashboardStats'
import { Card } from '../ui/Card'

const radius = 46
const circumference = 2 * Math.PI * radius

export function ReviewDueCard() {
  const [stats, setStats] = useState({
    dueReviewCount: 0,
    totalMistakes: 0,
    resolvedMistakes: 0,
    todayCorrect: 0,
  })

  useEffect(() => {
    loadDashboardStats()
      .then((loaded) =>
        setStats({
          dueReviewCount: loaded.dueReviewCount,
          totalMistakes: loaded.totalMistakes,
          resolvedMistakes: loaded.resolvedMistakes,
          todayCorrect: loaded.todayCorrect,
        }),
      )
      .catch((error) => console.error('加载待复习数据失败', error))
  }, [])

  const percent =
    stats.totalMistakes === 0 ? 0 : Math.round(stats.resolvedMistakes / stats.totalMistakes * 100)
  const offset = circumference * (1 - percent / 100)

  return (
    <Card eyebrow="Review / 错题复习" title="今日待复习" className="xl:col-span-4">
      <div className="flex items-center gap-5">
        <div className="relative h-[112px] w-[112px] shrink-0">
          <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
            <circle
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              stroke="var(--color-surface-alt)"
              strokeWidth="9"
            />
            <circle
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              stroke="var(--color-accent)"
              strokeWidth="9"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              className="transition-[stroke-dashoffset] duration-700 ease-out"
            />
          </svg>
          <div className="absolute inset-0 grid place-items-center text-center">
            <div>
              <p className="font-display text-[25px] font-semibold leading-none tabular-nums text-ink">
                {stats.dueReviewCount}
              </p>
              <p className="mt-1.5 text-[10px] text-ink-muted">道题待复习</p>
            </div>
          </div>
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-accent">
            <BookOpen className="h-4 w-4" strokeWidth={1.8} />
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em]">Due today</span>
          </div>
          <p className="mt-1.5 font-display text-[38px] font-semibold leading-none tabular-nums text-ink">
            {stats.dueReviewCount}
          </p>
          <p className="mt-1.5 text-[11px] text-ink-muted">道题待复习</p>
          <Link
            to={routes.courses}
            className="mt-3 inline-flex items-center gap-1 text-[11px] font-medium text-accent"
          >
            开始复习 <ArrowUpRight className="h-3 w-3" />
          </Link>
        </div>
      </div>

      {stats.totalMistakes === 0 && (
        <p className="mt-4 text-[11px] text-ink-muted">还没有错题，先去做几道题吧</p>
      )}

      <div className="mt-auto grid grid-cols-3 gap-2 border-t border-line pt-4 text-center">
        <div>
          <p className="font-display text-[17px] font-semibold tabular-nums text-ink">{stats.todayCorrect}</p>
          <p className="mt-1 text-[10px] text-ink-muted">今日答对</p>
        </div>
        <div className="border-x border-line">
          <p className="font-display text-[17px] font-semibold tabular-nums text-ink">{stats.resolvedMistakes}</p>
          <p className="mt-1 text-[10px] text-ink-muted">已解决</p>
        </div>
        <div>
          <p className="font-display text-[17px] font-semibold tabular-nums text-ink">{stats.totalMistakes}</p>
          <p className="mt-1 text-[10px] text-ink-muted">错题总数</p>
        </div>
      </div>
    </Card>
  )
}
