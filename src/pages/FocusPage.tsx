import { Pause, Play, RotateCcw, Timer } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { demoPomodoro } from '../data/dashboard'
import { listCourses } from '../data/localDb/courses'
import { listAllStudySessions, recordStudySession } from '../data/localDb/studySessions'
import { isToday, loadDashboardStats } from '../services/stats/dashboardStats'
import type { CourseRecord, StudySession } from '../types/domain'
import { Card } from '../components/ui/Card'

const focusTotalSeconds = demoPomodoro.focusMinutes * 60
const breakTotalSeconds = demoPomodoro.breakMinutes * 60
const radius = 58
const circumference = 2 * Math.PI * radius

export default function FocusPage() {
  type Mode = 'focus' | 'break'
  const [courses, setCourses] = useState<CourseRecord[]>([])
  const [selectedCourseId, setSelectedCourseId] = useState('')
  const [mode, setMode] = useState<Mode>('focus')
  const [secondsLeft, setSecondsLeft] = useState(focusTotalSeconds)
  const [running, setRunning] = useState(false)
  const [round, setRound] = useState(1)
  const [focusSessionsToday, setFocusSessionsToday] = useState(0)
  const [focusMinutesToday, setFocusMinutesToday] = useState(0)
  const [todaySessions, setTodaySessions] = useState<StudySession[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const focusStartedAtRef = useRef<string | null>(null)

  async function refreshAll() {
    try {
      const [allCourses, sessions, stats] = await Promise.all([
        listCourses(),
        listAllStudySessions(),
        loadDashboardStats(),
      ])
      setCourses(allCourses)
      setTodaySessions(sessions.filter((s) => isToday(s.startedAt)).reverse())
      setFocusSessionsToday(stats.focusSessionsToday)
      setFocusMinutesToday(stats.todayFocusMinutes)
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载专注数据失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void refreshAll() }, [])

  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => {
      setSecondsLeft((previous) => Math.max(0, previous - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [running])

  useEffect(() => {
    if (secondsLeft === 0 && running) {
      setRunning(false)
      if (mode === 'focus') {
        const endedAt = new Date().toISOString()
        const startedAt =
          focusStartedAtRef.current ??
          new Date(new Date(endedAt).getTime() - demoPomodoro.focusMinutes * 60 * 1000).toISOString()
        focusStartedAtRef.current = null
        const courseId = selectedCourseId || undefined
        void recordStudySession({ startedAt, endedAt, minutes: demoPomodoro.focusMinutes, courseId })
          .then(() => refreshAll())
          .catch((error) => console.error('记录专注会话失败', error))
        setRound((previous) => previous + 1)
        setMode('break')
        setSecondsLeft(breakTotalSeconds)
      } else {
        setMode('focus')
        setSecondsLeft(focusTotalSeconds)
      }
    }
  }, [secondsLeft, running, mode, selectedCourseId])

  const minutes = String(Math.floor(secondsLeft / 60)).padStart(2, '0')
  const seconds = String(secondsLeft % 60).padStart(2, '0')
  const totalSeconds = mode === 'focus' ? focusTotalSeconds : breakTotalSeconds
  const progress = (totalSeconds - secondsLeft) / totalSeconds
  const offset = circumference * (1 - progress)
  const courseName = (courseId?: string) =>
    courseId ? courses.find((c) => c.courseId === courseId)?.title ?? '未知课程' : '未选课程'

  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="eyebrow">Focus / 专注模式</p>
        <h2 className="mt-1.5 font-display text-[26px] font-semibold tracking-tight text-ink">专注模式</h2>
        <p className="mt-1 text-[12px] text-ink-muted">选一门课，专注 25 分钟，休息 5 分钟</p>
      </div>

      {error && <p className="text-[12px] text-accent">{error}</p>}

      <section className="panel flex flex-col gap-3 p-5 sm:p-6">
        <label className="flex flex-col gap-2">
          <span className="text-[12px] font-semibold text-ink-soft">本次专注的课程</span>
          <select
            value={selectedCourseId}
            disabled={running}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            className="rounded-card border border-line bg-surface px-3 py-2.5 text-[13px] text-ink outline-none focus:border-accent"
          >
            <option value="">不选课程</option>
            {courses.map((course) => (
              <option key={course.courseId} value={course.courseId}>
                {course.title}
              </option>
            ))}
          </select>
        </label>
        <p className="text-[11px] text-ink-muted">计时器跑起来之后不能换课，停下或重置后才能换。</p>
      </section>

      <Card eyebrow="Timer / 专注计时" className="w-fit">
        <div className="relative mx-auto h-[142px] w-[142px]">
          <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90" aria-hidden="true">
            <circle cx="70" cy="70" r={radius} fill="none" stroke="var(--color-surface-alt)" strokeWidth="7" />
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke="var(--color-accent)"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              className="transition-[stroke-dashoffset] duration-500 ease-linear"
            />
          </svg>
          <div className="absolute inset-0 grid place-items-center text-center">
            <div>
              <Timer className="mx-auto mb-1 h-4 w-4 text-accent" strokeWidth={1.7} />
              <p className="font-display text-[29px] font-semibold leading-none tabular-nums text-ink">
                {minutes}:{seconds}
              </p>
              <p className="mt-1.5 text-[10px] text-ink-muted">
                {mode === 'focus' ? '专注时段' : '休息时段'}
              </p>
            </div>
          </div>
        </div>

        <p className="mt-4 text-center text-[11px] text-ink-muted">
          {mode === 'focus' ? `第 ${round} 轮 · 专注时段` : '休息时段'}
        </p>

        <div className="mt-4 flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (!running) {
                if (mode === 'focus' && secondsLeft === focusTotalSeconds) {
                  focusStartedAtRef.current = new Date().toISOString()
                }
                setRunning(true)
              } else {
                setRunning(false)
              }
            }}
            className="inline-flex items-center gap-2 rounded-pill bg-accent px-5 py-2.5 text-[12px] font-semibold text-white shadow-card transition-transform hover:scale-[1.02] active:scale-[0.98]"
          >
            {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {running ? '暂停' : mode === 'focus' ? '开始专注' : '开始休息'}
          </button>
          <button
            type="button"
            title="重置计时器"
            aria-label="重置计时器"
            onClick={() => {
              setRunning(false)
              setMode('focus')
              setSecondsLeft(focusTotalSeconds)
              focusStartedAtRef.current = null
            }}
            className="grid h-9 w-9 place-items-center rounded-full border border-line text-ink-muted transition-colors hover:text-ink"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.8} />
          </button>
        </div>

        {mode === 'break' && !running && (
          <button
            type="button"
            onClick={() => {
              setMode('focus')
              setSecondsLeft(focusTotalSeconds)
            }}
            className="mt-3 block w-fit rounded-pill border border-line px-4 py-1.5 text-[12px] font-medium text-ink-soft hover:bg-surface-alt"
          >
            跳过休息
          </button>
        )}

        <div className="mt-4 flex justify-center gap-2">
          <span className="rounded-pill bg-surface-alt px-2.5 py-1 text-[10px] text-ink-soft">
            专注 {demoPomodoro.focusMinutes} 分钟
          </span>
          <span className="rounded-pill bg-surface-alt px-2.5 py-1 text-[10px] text-ink-soft">
            休息 {demoPomodoro.breakMinutes} 分钟
          </span>
        </div>

        <p className="mt-3 text-center text-[11px] text-ink-muted">
          今日已完成 {focusSessionsToday} 次专注 · 累计 {focusMinutesToday} 分钟
        </p>
      </Card>

      <section className="panel flex flex-col gap-3 p-5 sm:p-6">
        <div>
          <p className="eyebrow">Sessions / 今日会话</p>
          <h3 className="mt-1.5 font-display text-[19px] font-semibold tracking-tight text-ink">今日会话</h3>
        </div>

        {loading ? (
          <p className="py-6 text-center text-[13px] text-ink-muted">加载中…</p>
        ) : todaySessions.length === 0 ? (
          <p className="py-8 text-center text-[13px] text-ink-muted">
            今天还没有专注记录，完成一次专注后会出现在这里
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {todaySessions.map((session) => (
              <div
                key={session.sessionId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-card border border-line bg-surface px-4 py-3"
              >
                <span className="text-[13px] font-medium text-ink">
                  {new Date(session.startedAt).toLocaleTimeString()}
                </span>
                <span className="text-[12px] text-ink-soft">{courseName(session.courseId)}</span>
                <span className="text-[11px] text-ink-muted">{session.minutes} 分钟</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
