import { Pause, Play, RotateCcw, Timer } from 'lucide-react'
import { useEffect, useState } from 'react'
import { demoPomodoro } from '../../data/dashboard'
import { Card } from '../ui/Card'

const totalSeconds = demoPomodoro.focusMinutes * 60
const radius = 58
const circumference = 2 * Math.PI * radius

export function PomodoroCard() {
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds)
  const [running, setRunning] = useState(false)

  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => {
      setSecondsLeft((previous) => Math.max(0, previous - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [running])

  useEffect(() => {
    if (secondsLeft === 0 && running) setRunning(false)
  }, [secondsLeft, running])

  const minutes = String(Math.floor(secondsLeft / 60)).padStart(2, '0')
  const seconds = String(secondsLeft % 60).padStart(2, '0')
  const progress = (totalSeconds - secondsLeft) / totalSeconds
  const offset = circumference * (1 - progress)

  return (
    <Card eyebrow="Focus / 专注" className="xl:col-span-3">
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
            <p className="mt-1.5 text-[10px] text-ink-muted">专注时段</p>
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => setRunning((previous) => !previous)}
          className="inline-flex items-center gap-2 rounded-pill bg-accent px-5 py-2.5 text-[12px] font-semibold text-white shadow-card transition-transform hover:scale-[1.02] active:scale-[0.98]"
        >
          {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          {running ? '暂停' : secondsLeft === 0 ? '重新开始' : '开始专注'}
        </button>
        <button
          type="button"
          title="重置计时器"
          aria-label="重置计时器"
          onClick={() => {
            setRunning(false)
            setSecondsLeft(totalSeconds)
          }}
          className="grid h-9 w-9 place-items-center rounded-full border border-line text-ink-muted transition-colors hover:text-ink"
        >
          <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.8} />
        </button>
      </div>

      <div className="mt-4 flex justify-center gap-2">
        <span className="rounded-pill bg-surface-alt px-2.5 py-1 text-[10px] text-ink-soft">
          专注 {demoPomodoro.focusMinutes} 分钟
        </span>
        <span className="rounded-pill bg-surface-alt px-2.5 py-1 text-[10px] text-ink-soft">
          休息 {demoPomodoro.breakMinutes} 分钟
        </span>
      </div>

      <p className="mt-auto border-t border-line pt-4 text-center text-[11px] text-ink-muted">
        今日已完成 <span className="font-semibold text-ink-soft">{demoPomodoro.completedToday} 次</span> 专注
      </p>
    </Card>
  )
}
