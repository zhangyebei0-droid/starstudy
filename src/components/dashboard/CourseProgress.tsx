import { useEffect, useState } from 'react'
import { ArrowUpRight, Layers } from 'lucide-react'
import { listCourses, seedCoursesIfEmpty } from '../../data/localDb/courses'
import { seedCourses } from '../../data/seed'
import { cn } from '../../lib/cn'
import type { CourseRecord } from '../../types/domain'
import { Card } from '../ui/Card'
import { ProgressBar } from '../ui/ProgressBar'

/** 章节行由进度摘要派生；章节数据本身尚未建立 store */
function chapterLabel(course: CourseRecord): string {
  const { completedChapters, totalChapters } = course.progress
  if (!totalChapters) return '尚未添加章节'
  const current = completedChapters < totalChapters ? completedChapters + 1 : totalChapters
  return `第 ${current} 章 · 共 ${totalChapters} 章`
}

export function CourseProgress() {
  const [courses, setCourses] = useState<CourseRecord[]>([])

  useEffect(() => {
    let alive = true

    async function loadCourses() {
      try {
        await seedCoursesIfEmpty(seedCourses)
        const all = await listCourses()
        if (alive) setCourses(all.filter((course) => course.status === 'active'))
      } catch (error) {
        console.error('[CourseProgress] 读取本地课程失败', error)
      }
    }

    void loadCourses()
    return () => {
      alive = false
    }
  }, [])

  return (
    <Card
      eyebrow="Courses / 专业课程"
      title="课程学习进度"
      action={
        <span className="shrink-0 text-[11px] font-medium text-accent">
          {courses.length} 门进行中
        </span>
      }
      className="xl:col-span-5"
    >
      <div className="flex flex-col gap-5">
        {courses.length === 0 ? (
          <p className="py-8 text-center text-[12px] text-ink-muted">
            还没有进行中的课程，先去专业课程创建一门吧
          </p>
        ) : (
          courses.map((course) => {
            const isWarm = course.subjectType === 'professional' || course.subjectType === 'language'
            const progress = course.progress.percent

            return (
              <div key={course.courseId} className="group flex items-center gap-3.5">
                <div
                  className={cn(
                    'grid h-10 w-10 shrink-0 place-items-center rounded-card',
                    isWarm ? 'bg-accent-soft text-accent' : 'bg-surface-alt text-ink-soft',
                  )}
                >
                  <Layers className="h-[18px] w-[18px]" strokeWidth={1.7} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="truncate text-[13px] font-semibold text-ink">{course.title}</p>
                    <span className="shrink-0 font-display text-[15px] font-semibold tabular-nums text-ink">
                      {progress}%
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-ink-muted">
                    {chapterLabel(course)}
                  </p>
                  <ProgressBar className="mt-2.5" value={progress} label={course.title} />
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-ink-muted transition-colors group-hover:text-accent" />
              </div>
            )
          })
        )}
      </div>

      <div className="mt-auto flex items-center justify-between border-t border-line pt-4 text-[11px] text-ink-muted">
        <span>按自己的节奏推进，不必追赶任何人</span>
        <span className="shrink-0 font-semibold text-ink-soft">继续学习 →</span>
      </div>
    </Card>
  )
}
