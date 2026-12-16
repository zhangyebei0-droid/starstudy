import { cn } from '../../lib/cn'

interface ProgressBarProps {
  value: number
  tone?: 'accent' | 'ink' | 'muted'
  className?: string
  label?: string
}

const toneClass = {
  accent: 'bg-accent',
  ink: 'bg-ink',
  muted: 'bg-ink-muted',
}

export function ProgressBar({ value, tone = 'accent', className, label }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, value))

  return (
    <div
      className={cn('h-1.5 w-full overflow-hidden rounded-pill bg-surface-alt', className)}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <div
        className={cn('h-full rounded-pill transition-[width] duration-700 ease-out', toneClass[tone])}
        style={{ width: `${clamped}%` }}
      />
    </div>
  )
}
