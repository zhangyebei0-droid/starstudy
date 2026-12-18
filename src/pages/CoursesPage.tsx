import { Archive, ArrowRight, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  archiveCourse,
  deleteCourse,
  listCourses,
  restoreCourse,
  seedCoursesIfEmpty,
} from '../data/localDb/courses'
import { seedCourses, subjectTypeLabels } from '../data/seed'
import { routes } from '../lib/routes'
import type { CourseRecord } from '../types/domain'
import { ProgressBar } from '../components/ui/ProgressBar'

type Filter = 'active' | 'archived'

/** 我的课程列表：筛选 / 归档 / 恢复 / 删除 / 空状态 */
export default function CoursesPage() {
  const [courses, setCourses] = useState<CourseRecord[]>([])
  const [filter, setFilter] = useState<Filter>('active')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const list = await listCourses()
      setCourses(list)
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载课程失败')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        await seedCoursesIfEmpty(seedCourses)
      } catch (err) {
        if (alive) setError(err instanceof Error ? err.message : '初始化课程数据失败')
      }
      if (alive) await refresh()
    })()
    return () => { alive = false }
  }, [refresh])

  const handleArchive = async (courseId: string) => {
    try { await archiveCourse(courseId); await refresh() }
    catch (err) { setError(err instanceof Error ? err.message : '归档失败') }
  }

  const handleRestore = async (courseId: string) => {
    try { await restoreCourse(courseId); await refresh() }
    catch (err) { setError(err instanceof Error ? err.message : '恢复失败') }
  }

  const handleDelete = async (course: CourseRecord) => {
    const confirmed = window.confirm(
      `确认删除课程「${course.title}」？\n删除后这门课的数据无法恢复。`,
    )
    if (!confirmed) return
    try { await deleteCourse(course.courseId); await refresh() }
    catch (err) { setError(err instanceof Error ? err.message : '删除失败') }
  }

  const visible = courses.filter((course) => course.status === filter)

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">Courses / 课程管理</p>
          <h2 className="mt-1.5 font-display text-[26px] font-semibold tracking-tight text-ink">我的课程</h2>
        </div>
        <div className="flex items-center gap-4">
          <Link
            to={routes.importCourse()}
            className="text-[12px] text-accent hover:underline"
          >
            导入课程
          </Link>
          <Link
            to={routes.courseNew}
            className="inline-flex items-center gap-2 rounded-pill bg-accent px-4 py-2 text-[12px] font-semibold text-white"
          >
            <Plus className="h-4 w-4" />
            新建课程
          </Link>
        </div>
      </div>

      <div className="flex gap-1 rounded-pill border border-line bg-surface p-1 sm:w-fit">
        {(['active', 'archived'] as Filter[]).map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setFilter(value)}
            className={`rounded-pill px-4 py-1.5 text-[12px] font-medium transition-colors ${
              filter === value ? 'bg-accent-soft text-accent' : 'text-ink-muted hover:text-ink-soft'
            }`}
          >
            {value === 'active' ? '进行中' : '已归档'}
          </button>
        ))}
      </div>

      {error && (
        <p className="rounded-card border border-line bg-surface px-4 py-3 text-[12px] text-accent">{error}</p>
      )}

      {loading ? (
        <p className="py-10 text-center text-[13px] text-ink-muted">加载中…</p>
      ) : visible.length === 0 ? (
        <div className="panel flex flex-col items-center gap-4 px-6 py-16 text-center">
          <p className="text-[13px] text-ink-soft">
            {filter === 'active' ? '还没有课程，先创建第一门课吧' : '还没有归档的课程'}
          </p>
          {filter === 'active' && (
            <Link
              to={routes.courseNew}
              className="inline-flex items-center gap-2 rounded-pill bg-accent px-4 py-2 text-[12px] font-semibold text-white"
            >
              <Plus className="h-4 w-4" />
              新建课程
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((course) => (
            <div key={course.courseId} className="panel flex flex-col gap-3 p-5">
              <div className="flex items-start justify-between gap-2">
                <span className="rounded-pill bg-surface-alt px-2.5 py-1 text-[10px] text-ink-soft">
                  {subjectTypeLabels[course.subjectType]}
                </span>
                <div className="flex items-center gap-1">
                  {course.status === 'active' ? (
                    <button
                      type="button"
                      title="归档"
                      aria-label={`归档 ${course.title}`}
                      onClick={() => handleArchive(course.courseId)}
                      className="grid h-7 w-7 place-items-center rounded-full text-ink-muted hover:bg-surface-alt hover:text-ink"
                    >
                      <Archive className="h-3.5 w-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      title="恢复为进行中"
                      aria-label={`恢复 ${course.title}`}
                      onClick={() => handleRestore(course.courseId)}
                      className="grid h-7 w-7 place-items-center rounded-full text-ink-muted hover:bg-surface-alt hover:text-ink"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    title="删除"
                    aria-label={`删除 ${course.title}`}
                    onClick={() => handleDelete(course)}
                    className="grid h-7 w-7 place-items-center rounded-full text-ink-muted hover:bg-surface-alt hover:text-accent"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <Link
                to={routes.course(course.courseId)}
                className="flex items-center justify-between gap-2 text-ink hover:text-accent"
              >
                <span className="truncate font-display text-[18px] font-semibold">{course.title}</span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </Link>

              <ProgressBar value={course.progress.percent} label={course.title} />
              <div className="flex items-center justify-between text-[11px] text-ink-muted">
                <span>进度 {course.progress.percent}%</span>
                <span>{new Date(course.updatedAt).toLocaleDateString('zh-CN')} 更新</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
