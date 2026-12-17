import { ArrowLeft, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ProgressBar } from '../components/ui/ProgressBar'
import { listChaptersByCourse } from '../data/localDb/chapters'
import { deleteCourse, getCourse } from '../data/localDb/courses'
import { seedSampleContentIfEmpty } from '../data/seedContent'
import { subjectTypeLabels } from '../data/seed'
import { routes } from '../lib/routes'
import type { Chapter, CourseRecord } from '../types/domain'

/** 课程详情页：标题、学科类型、进度摘要 + 章节列表 */
export default function CourseDetailPage() {
  const { courseId } = useParams<{ courseId: string }>()
  const navigate = useNavigate()
  const [course, setCourse] = useState<CourseRecord | null>(null)
  const [chapters, setChapters] = useState<Chapter[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        await seedSampleContentIfEmpty()
        const found = courseId ? await getCourse(courseId) : undefined
        if (!alive) return
        setCourse(found ?? null)
        if (found) {
          const foundChapters = await listChaptersByCourse(found.courseId)
          if (alive) setChapters(foundChapters)
        }
      } catch (err) {
        if (alive) setError(err instanceof Error ? err.message : '加载课程失败')
      } finally {
        if (alive) setLoading(false)
      }
    })()
    return () => { alive = false }
  }, [courseId])

  const handleDelete = async () => {
    if (!course) return
    const confirmed = window.confirm(
      `确认删除课程「${course.title}」？\n删除后这门课的数据无法恢复。`,
    )
    if (!confirmed) return
    try {
      await deleteCourse(course.courseId)
      navigate(routes.courses)
    } catch (err) {
      setError(err instanceof Error ? err.message : '删除失败')
    }
  }

  if (loading) return <p className="py-10 text-center text-[13px] text-ink-muted">加载中…</p>

  if (!course) {
    return (
      <div className="panel flex flex-col items-center gap-4 px-6 py-16 text-center">
        <p className="text-[13px] text-ink-soft">没有找到这门课程，可能已被删除</p>
        <Link to={routes.courses} className="inline-flex items-center gap-2 text-[12px] font-medium text-accent">
          <ArrowLeft className="h-4 w-4" /> 返回课程列表
        </Link>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <Link to={routes.courses} className="inline-flex items-center gap-2 text-[12px] text-ink-muted hover:text-accent">
        <ArrowLeft className="h-4 w-4" /> 我的课程
      </Link>

      <div className="panel p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="eyebrow">Course Space / 课程空间</p>
            <h2 className="mt-2 font-display text-[30px] font-semibold tracking-tight text-ink">{course.title}</h2>
            <span className="mt-3 inline-block rounded-pill bg-surface-alt px-3 py-1 text-[11px] text-ink-soft">
              {subjectTypeLabels[course.subjectType]}
            </span>
          </div>
          <button
            type="button"
            onClick={handleDelete}
            className="inline-flex items-center gap-2 rounded-pill border border-line px-4 py-2 text-[12px] text-ink-muted hover:text-accent"
          >
            <Trash2 className="h-3.5 w-3.5" /> 删除课程
          </button>
        </div>

        {error && <p className="mt-4 text-[12px] text-accent">{error}</p>}

        <div className="mt-8 max-w-[420px]">
          <div className="mb-2 flex items-center justify-between text-[11px] text-ink-muted">
            <span>学习进度</span>
            <span>{course.progress.percent}%</span>
          </div>
          <ProgressBar value={course.progress.percent} label={course.title} />
          <p className="mt-3 text-[11px] text-ink-muted">
            已完成 {course.progress.completedChapters} / {course.progress.totalChapters} 章 ·{' '}
            掌握 {course.progress.masteredPoints} 个知识点
          </p>
        </div>

        <div className="mt-8">
          <p className="eyebrow mb-3">Chapters / 章节</p>
          {chapters.length === 0 ? (
            <p className="text-[13px] text-ink-muted">这门课还没有章节</p>
          ) : (
            <div className="flex flex-col gap-3">
              {chapters.map((chapter) => (
                <Link
                  key={chapter.chapterId}
                  to={routes.chapter(course.courseId, chapter.chapterId)}
                  className="block rounded-card border border-line bg-surface px-4 py-3 transition-colors hover:border-accent"
                >
                  <p className="text-[14px] font-semibold text-ink">{chapter.title}</p>
                  {chapter.summary && (
                    <p className="mt-1 text-[12px] text-ink-soft">{chapter.summary}</p>
                  )}
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="mt-5">
          <Link
            to={routes.review(course.courseId)}
            className="inline-flex items-center gap-2 rounded-pill border border-line px-4 py-2 text-[12px] font-medium text-ink-soft hover:bg-surface-alt hover:text-accent"
          >
            查看错题本
          </Link>
        </div>
      </div>
    </div>
  )
}
