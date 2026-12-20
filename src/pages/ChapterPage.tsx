import { ArrowLeft } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { KnowledgeCard } from '../components/learning/KnowledgeCard'
import { QuizCard } from '../components/learning/QuizCard'
import { getChapter, listChaptersByCourse } from '../data/localDb/chapters'
import { listAllChapterProgress, markChapterComplete, touchChapterProgress } from '../data/localDb/chapterProgress'
import { getCourse, updateCourse } from '../data/localDb/courses'
import { listExercisesByChapter } from '../data/localDb/exercises'
import { listPointsByChapter } from '../data/localDb/knowledgePoints'
import { routes } from '../lib/routes'
import { buildCoursePreset } from '../services/theme/courseTheme'
import { themePresets, themeToCssVars } from '../themes/themePresets'
import type { ThemePreset } from '../types'
import type { Chapter, Exercise, KnowledgePoint } from '../types/domain'

/** 章节学习页：知识点卡片 + 练习 + 完成标记 */
export default function ChapterPage() {
  const { courseId, chapterId } = useParams<{ courseId: string; chapterId: string }>()
  const [chapter, setChapter] = useState<Chapter | null>(null)
  const [points, setPoints] = useState<KnowledgePoint[]>([])
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [recorded, setRecorded] = useState(false)
  const [completing, setCompleting] = useState(false)
  const [coursePreset, setCoursePreset] = useState<ThemePreset>(themePresets.editorial)

  useEffect(() => {
    let alive = true

    ;(async () => {
      try {
        if (!courseId || !chapterId) {
          if (alive) setChapter(null)
          return
        }
        const found = await getChapter(courseId, chapterId)
        if (!alive) return
        if (!found) {
          setChapter(null)
          return
        }
        const foundPoints = await listPointsByChapter(courseId, chapterId)
        const foundExercises = await listExercisesByChapter(courseId, chapterId)
        if (!alive) return
        setChapter(found)
        setPoints(foundPoints)
        setExercises(foundExercises)
        await touchChapterProgress(courseId, chapterId)
        const course = await getCourse(courseId)
        if (course) {
          if (alive) setCoursePreset(buildCoursePreset(course))
          await updateCourse(courseId, {
            lastStudiedAt: new Date().toISOString(),
            progress: { ...course.progress, lastPosition: { chapterId } },
          })
        }
      } catch (err) {
        if (alive) setError(err instanceof Error ? err.message : '加载章节失败')
      } finally {
        if (alive) setLoading(false)
      }
    })()

    return () => {
      alive = false
    }
  }, [courseId, chapterId])

  const handleComplete = async () => {
    if (!courseId || !chapterId || completing || recorded) return
    setCompleting(true)
    try {
      await markChapterComplete(courseId, chapterId)
      // 以章节进度表为准重算：数一数本课程真正完成的有几章，再写回课程进度。
      // 就算两次请求都跑进去了，结果也只会是正确的那个数，不会多加。
      const chapters = await listChaptersByCourse(courseId)
      const allProgress = await listAllChapterProgress()
      const totalChapters = chapters.length
      const nextCompleted = allProgress.filter(
        (p) => p.courseId === courseId && p.completed,
      ).length
      const course = await getCourse(courseId)
      if (course) {
        const percent = totalChapters === 0 ? 0 : Math.round((nextCompleted / totalChapters) * 100)
        await updateCourse(courseId, {
          progress: { ...course.progress, completedChapters: nextCompleted, totalChapters, percent },
        })
      }
      setRecorded(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : '记录学习进度失败')
    } finally {
      setCompleting(false)
    }
  }

  if (loading) return <p className="py-10 text-center text-[13px] text-ink-muted">加载中…</p>

  if (!chapter) {
    return (
      <div className="panel flex flex-col items-center gap-4 px-6 py-16 text-center">
        <p className="text-[13px] text-ink-soft">没有找到这一章</p>
        <Link
          to={courseId ? routes.course(courseId) : routes.courses}
          className="inline-flex items-center gap-2 text-[12px] font-medium text-accent"
        >
          <ArrowLeft className="h-4 w-4" /> 返回课程详情
        </Link>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5" style={themeToCssVars(coursePreset)}>
      <Link
        to={courseId ? routes.course(courseId) : routes.courses}
        className="inline-flex items-center gap-2 text-[12px] text-ink-muted hover:text-accent"
      >
        <ArrowLeft className="h-4 w-4" /> 返回课程详情
      </Link>

      <div>
        <p className="eyebrow">Course Space / Chapter {chapter.order}</p>
        <h2 className="mt-1.5 font-display text-[26px] font-semibold tracking-tight text-ink">
          {chapter.title}
        </h2>
        {chapter.summary && <p className="mt-2 text-[13px] text-ink-soft">{chapter.summary}</p>}
      </div>

      {error && <p className="text-[12px] text-accent">{error}</p>}

      <div className="flex flex-col gap-4">
        {points.map((point) => (
          <KnowledgeCard key={point.pointId} point={point} />
        ))}
      </div>

      <div className="flex flex-col gap-4">
        {exercises.map((exercise) => (
          <QuizCard key={exercise.exerciseId} exercise={exercise} />
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleComplete}
          disabled={completing || recorded}
          className="rounded-pill bg-accent px-5 py-2 text-[12px] font-semibold text-white disabled:opacity-60"
        >
          {completing ? '记录中…' : '我学完了本章'}
        </button>
        {recorded && <span className="text-[12px] text-accent">已记录，首页进度已更新</span>}
      </div>
    </div>
  )
}
