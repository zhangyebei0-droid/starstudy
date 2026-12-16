import { ArrowUpRight, Layers } from 'lucide-react'
import { demoCourses } from '../../data/dashboard'
import { cn } from '../../lib/cn'
import { Card } from '../ui/Card'
import { ProgressBar } from '../ui/ProgressBar'

export function CourseProgress() {
  return (
    <Card
      eyebrow="Courses / 专业课程"
      title="课程学习进度"
      action={
        <span className="shrink-0 text-[11px] font-medium text-accent">
          {demoCourses.length} 门进行中
        </span>
      }
      className="xl:col-span-5"
    >
      <div className="flex flex-col gap-5">
        {demoCourses.map((course) => (
          <div key={course.id} className="group flex items-center gap-3.5">
            <div
              className={cn(
                'grid h-10 w-10 shrink-0 place-items-center rounded-card',
                course.tone === 'warm' ? 'bg-accent-soft text-accent' : 'bg-surface-alt text-ink-soft',
              )}
            >
              <Layers className="h-[18px] w-[18px]" strokeWidth={1.7} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-3">
                <p className="truncate text-[13px] font-semibold text-ink">{course.title}</p>
                <span className="shrink-0 font-display text-[15px] font-semibold tabular-nums text-ink">
                  {course.progress}%
                </span>
              </div>
              <p className="mt-0.5 truncate text-[11px] text-ink-muted">{course.chapter}</p>
              <ProgressBar className="mt-2.5" value={course.progress} label={course.title} />
            </div>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-ink-muted transition-colors group-hover:text-accent" />
          </div>
        ))}
      </div>

      <div className="mt-auto flex items-center justify-between border-t border-line pt-4 text-[11px] text-ink-muted">
        <span>按自己的节奏推进，不必追赶任何人</span>
        <span className="shrink-0 font-semibold text-ink-soft">继续学习 →</span>
      </div>
    </Card>
  )
}
