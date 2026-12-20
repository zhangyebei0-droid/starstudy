import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { cn } from '../lib/cn'
import { routes } from '../lib/routes'
import { Card } from '../components/ui/Card'
import { WeeklyStats } from '../components/dashboard/WeeklyStats'
import { loadDashboardStats, type DashboardStats } from '../services/stats/dashboardStats'
import { loadLearningStats, type LearningStats } from '../services/stats/learningStats'

/** 学习统计页：只读汇总数据，不产生任何新记录 */
export default function StatsPage() {
  const [stats, setStats] = useState<LearningStats | null>(null)
  const [dashboard, setDashboard] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  async function refreshAll() {
    try {
      const [learning, dash] = await Promise.all([loadLearningStats(), loadDashboardStats()])
      setStats(learning)
      setDashboard(dash)
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载学习统计失败')
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => { void refreshAll() }, [])

  const weeklyFocus = stats?.weeklyFocus ?? []
  const monthly = stats?.monthly ?? []
  const perCourse = stats?.perCourse ?? []
  const focusMax = Math.max(...weeklyFocus.map((day) => day.minutes), 1)
  const weeklyFocusTotal = weeklyFocus.reduce((sum, day) => sum + day.minutes, 0)
  const monthMax = Math.max(...monthly.map((m) => m.attempts), 1)
  const isEmpty =
    (stats?.totalAttempts ?? 0) === 0 && (stats?.totalFocusSessions ?? 0) === 0

  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="eyebrow">Statistics / 学习统计</p>
        <h2 className="mt-1.5 font-display text-[26px] font-semibold tracking-tight text-ink">学习统计</h2>
        <p className="mt-1 text-[12px] text-ink-muted">看看你这段时间学了多少</p>
      </div>

      {error && (
        <div className="rounded-card border border-line bg-surface px-4 py-3 text-[12px] text-ink-soft">
          {error}
        </div>
      )}

      {/* 顶部 4 个总数卡片 */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Card className="min-w-0">
          <p className="font-display text-[30px] font-semibold leading-none tabular-nums text-ink">
            {stats?.totalAttempts ?? 0}
            <span className="ml-1 text-[12px] font-normal text-ink-muted">道</span>
          </p>
          <p className="mt-2 text-[11px] text-ink-muted">
            答对 {stats?.totalCorrect ?? 0} 道 · 正确率 {stats?.overallAccuracy ?? 0}%
          </p>
          <p className="mt-4 text-[12px] font-semibold text-ink-soft">累计答题</p>
        </Card>
        <Card className="min-w-0">
          <p className="font-display text-[30px] font-semibold leading-none tabular-nums text-ink">
            {stats?.totalFocusMinutes ?? 0}
            <span className="ml-1 text-[12px] font-normal text-ink-muted">分钟</span>
          </p>
          <p className="mt-2 text-[11px] text-ink-muted">共 {stats?.totalFocusSessions ?? 0} 次专注</p>
          <p className="mt-4 text-[12px] font-semibold text-ink-soft">累计专注</p>
        </Card>
        <Card className="min-w-0">
          <p className="font-display text-[30px] font-semibold leading-none tabular-nums text-ink">
            {stats?.totalMasteredPoints ?? 0}
            <span className="ml-1 text-[12px] font-normal text-ink-muted">个</span>
          </p>
          <p className="mt-2 text-[11px] text-ink-muted">
            单词 {stats?.masteredWords ?? 0} / {stats?.totalWords ?? 0} 个已掌握
          </p>
          <p className="mt-4 text-[12px] font-semibold text-ink-soft">已掌握知识点</p>
        </Card>
        <Card className="min-w-0">
          <p className="font-display text-[30px] font-semibold leading-none tabular-nums text-ink">
            {dashboard ? dashboard.streakDays : '—'}
            <span className="ml-1 text-[12px] font-normal text-ink-muted">天</span>
          </p>
          <p className="mt-2 text-[11px] text-ink-muted">
            最长连续 {dashboard ? dashboard.bestStreak : '—'} 天
          </p>
          <p className="mt-4 text-[12px] font-semibold text-ink-soft">连续学习</p>
        </Card>
      </div>

      {loading && !stats && (
        <p className="py-6 text-center text-[12px] text-ink-muted">正在加载学习统计…</p>
      )}

      {!loading && isEmpty ? (
        <Card>
          <div className="flex flex-col items-start gap-3 py-6">
            <p className="text-[13px] text-ink-soft">还没有学习记录，先去做几道题或完成一次专注吧</p>
            <Link
              to={routes.courses}
              className="rounded-pill bg-accent px-5 py-2 text-[12px] font-semibold text-white"
            >
              去我的课程
            </Link>
          </div>
        </Card>
      ) : (
        stats && (
          <>
            {/* 本周答题图 + 本周专注分钟图 */}
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              <WeeklyStats />
              <Card eyebrow="Focus / 本周专注" title="本周专注分钟">
                <div className="flex h-[150px] items-end justify-between gap-2 sm:gap-3">
                  {weeklyFocus.map((day, index) => {
                    const height = day.minutes === 0 ? 4 : Math.max(10, Math.round(day.minutes / focusMax * 100))
                    const active = day.minutes > 0 && index <= new Date().getDay() - (new Date().getDay() === 0 ? 0 : 1)
                    return (
                      <div key={day.label} className="flex h-full flex-1 flex-col items-center justify-end gap-2.5">
                        <span
                          className={cn(
                            'w-full max-w-[26px] rounded-t-[6px] transition-[height] duration-700 ease-out',
                            active ? 'bg-accent' : 'bg-surface-alt ring-1 ring-inset ring-line',
                          )}
                          style={{ height: `${height}%` }}
                          title={`周${day.label}：${day.minutes} 分钟`}
                        />
                        <span className={cn('text-[10px]', active ? 'font-semibold text-accent' : 'text-ink-muted')}>
                          {day.label}
                        </span>
                      </div>
                    )
                  })}
                </div>
                <div className="mt-auto flex items-center justify-between border-t border-line pt-4 text-[11px] text-ink-muted">
                  <span>本周共专注 {weeklyFocusTotal} 分钟</span>
                </div>
              </Card>
            </div>

            {/* 近 6 个月图 */}
            <Card eyebrow="Trend / 近半年" title="近 6 个月">
              <div className="flex h-[170px] items-end justify-between gap-2 sm:gap-3">
                {monthly.map((m) => {
                  const height = m.attempts === 0 ? 4 : Math.max(10, Math.round(m.attempts / monthMax * 100))
                  return (
                    <div key={m.label} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                      <span
                        className={cn(
                          'w-full max-w-[34px] rounded-t-[6px] transition-[height] duration-700 ease-out',
                          m.attempts > 0 ? 'bg-accent' : 'bg-surface-alt ring-1 ring-inset ring-line',
                        )}
                        style={{ height: `${height}%` }}
                        title={`${m.label}：${m.attempts} 道 · ${m.focusMinutes} 分钟`}
                      />
                      <span className="flex flex-col items-center text-center">
                        <span className={cn('text-[10px]', m.attempts > 0 ? 'font-semibold text-ink' : 'text-ink-muted')}>
                          {m.label}
                        </span>
                        <span className="mt-0.5 text-[9px] text-ink-muted">
                          {m.attempts} 道 · {m.focusMinutes} 分钟
                        </span>
                      </span>
                    </div>
                  )
                })}
              </div>
            </Card>

            {/* 课程排行 */}
            <Card eyebrow="Ranking / 课程" title="课程排行">
              <div className="flex flex-col divide-y divide-line">
                {perCourse.map((course) => (
                  <div key={course.courseId} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-3">
                      <span className="min-w-0 truncate text-[13px] font-medium text-ink">{course.title}</span>
                      <span className="shrink-0 text-[11px] tabular-nums text-ink-soft">
                        答题 {course.attempts} 道 · 正确率 {course.accuracy}% · 专注 {course.focusMinutes} 分钟
                      </span>
                    </div>
                    <p className="text-[11px] text-ink-muted">
                      章节 {course.completedChapters} / {course.totalChapters} 章
                    </p>
                  </div>
                ))}
              </div>
            </Card>

            {/* 近 28 天打卡格 */}
            <Card eyebrow="Habit / 坚持" title="近 28 天打卡">
              <div className="flex flex-col gap-1.5">
                {(dashboard?.checkins ?? []).map((week, weekIndex) => (
                  <div key={weekIndex} className="grid grid-cols-7 gap-1.5">
                    {week.map((done, dayIndex) => (
                      <div
                        key={dayIndex}
                        className={cn(
                          'aspect-square w-full rounded-[5px]',
                          done ? 'bg-accent' : 'bg-surface-alt ring-1 ring-inset ring-line',
                        )}
                      />
                    ))}
                  </div>
                ))}
              </div>
              <div className="mt-auto flex items-center border-t border-line pt-4 text-[11px] text-ink-muted">
                连续学习 {dashboard?.streakDays ?? 0} 天 · 最长连续 {dashboard?.bestStreak ?? 0} 天
              </div>
            </Card>
          </>
        )
      )}
    </div>
  )
}
