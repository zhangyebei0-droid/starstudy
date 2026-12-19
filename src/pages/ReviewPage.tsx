import { ArrowLeft } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { QuizCard } from '../components/learning/QuizCard'
import { getCourse } from '../data/localDb/courses'
import { getExercise } from '../data/localDb/exercises'
import { listMistakesByCourse } from '../data/localDb/mistakes'
import { routes } from '../lib/routes'
import { buildCoursePreset } from '../services/theme/courseTheme'
import { themePresets, themeToCssVars } from '../themes/themePresets'
import type { ThemePreset } from '../types'
import type { Exercise, MistakeRecord } from '../types/domain'

/** 错题本：只显示 resolved 为 false 的题，累计答对 3 次后自动移出 */
export default function ReviewPage() {
  const { courseId } = useParams<{ courseId: string }>()
  const [mistakes, setMistakes] = useState<MistakeRecord[]>([])
  const [exercises, setExercises] = useState<Map<string, Exercise>>(new Map())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [openExerciseId, setOpenExerciseId] = useState<string | null>(null)
  const [coursePreset, setCoursePreset] = useState<ThemePreset>(themePresets.editorial)

  const loadMistakes = useCallback(async () => {
    if (!courseId) return
    try {
      setLoading(true)
      setError(null)
      const rows = await listMistakesByCourse(courseId)
      const open = rows
        .filter((row) => !row.resolved)
        .sort((a, b) => {
          const left = a.nextReviewAt ?? '9999-12-31T23:59:59.999Z'
          const right = b.nextReviewAt ?? '9999-12-31T23:59:59.999Z'
          return left.localeCompare(right)
        })
      const map = new Map<string, Exercise>()
      for (const row of open) {
        const exercise = await getExercise(courseId, row.exerciseId)
        if (exercise) map.set(row.exerciseId, exercise)
      }
      setMistakes(open)
      setExercises(map)
      const course = await getCourse(courseId)
      if (course) setCoursePreset(buildCoursePreset(course))
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载错题本失败')
    } finally {
      setLoading(false)
    }
  }, [courseId])

  useEffect(() => {
    void loadMistakes()
  }, [loadMistakes])

  const backTo = courseId ? routes.course(courseId) : routes.courses

  return (
    <div className="flex flex-col gap-5" style={themeToCssVars(coursePreset)}>
      <Link to={backTo} className="inline-flex items-center gap-2 text-[12px] text-ink-muted hover:text-accent">
        <ArrowLeft className="h-4 w-4" /> 返回课程详情
      </Link>

      <div>
        <p className="eyebrow">Course Space / Review</p>
        <h2 className="mt-1.5 font-display text-[26px] font-semibold tracking-tight text-ink">错题本</h2>
        <p className="mt-1 text-[12px] text-ink-muted">答对 3 次后移出错题本</p>
      </div>

      {error && <p className="text-[12px] text-accent">{error}</p>}

      {loading ? (
        <p className="py-10 text-center text-[13px] text-ink-muted">加载中…</p>
      ) : mistakes.length === 0 ? (
        <div className="panel flex flex-col items-center gap-4 px-6 py-16 text-center">
          <p className="text-[13px] text-ink-soft">还没有错题，做错的题会出现在这里</p>
          <Link to={backTo} className="inline-flex items-center gap-2 text-[12px] font-medium text-accent">
            <ArrowLeft className="h-4 w-4" /> 返回课程详情
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {mistakes.map((mistake) => {
            const exercise = exercises.get(mistake.exerciseId)
            const firstParagraph = exercise?.prompt.find((block) => block.type === 'paragraph')
            const promptText = firstParagraph?.type === 'paragraph' ? firstParagraph.text : mistake.exerciseId
            const isOpen = openExerciseId === mistake.exerciseId

            return (
              <div key={mistake.exerciseId} className="panel flex flex-col gap-3 p-5">
                <p className="text-[14px] font-semibold text-ink">{promptText}</p>
                <p className="text-[12px] text-ink-soft">上次答错：{mistake.wrongAnswer}</p>
                <p className="text-[11px] text-ink-muted">
                  错过 {mistake.wrongCount} 次 · 上次错在：
                  {new Date(mistake.lastWrongAt).toLocaleDateString()}
                </p>
                <p className="text-[11px] text-ink-muted">
                  下次复习：{mistake.nextReviewAt ? new Date(mistake.nextReviewAt).toLocaleDateString() : '今天'} ·
                  间隔 {mistake.intervalDays ?? 1} 天 · 连续答对 {mistake.correctStreak} / 3 次
                </p>
                <button
                  type="button"
                  onClick={() => setOpenExerciseId(isOpen ? null : mistake.exerciseId)}
                  className="w-fit rounded-pill border border-line px-4 py-1.5 text-[12px] font-medium text-ink-soft hover:bg-surface-alt hover:text-accent"
                >
                  {isOpen ? '收起题目' : '重做这道题'}
                </button>
                {isOpen && exercise && (
                  <QuizCard exercise={exercise} onAnswered={() => void loadMistakes()} />
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
