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
import { addWord, listAllWords } from '../data/localDb/words'
import { hasSessionKey } from '../services/ai/credentials'
import { loadAISettings } from '../services/ai/settings'
import { extractWords } from '../services/ai/wordExtraction'
import type { WordLookupSchema } from '../services/ai/schemas/types'
import { AIError } from '../services/ai/AIProvider'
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
  const [candidates, setCandidates] = useState<WordLookupSchema[]>([])
  const [selectedWords, setSelectedWords] = useState<string[]>([])
  const [extracting, setExtracting] = useState(false)
  const [extractMessage, setExtractMessage] = useState<string | null>(null)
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

  /** 把一个知识点的 blocks 转成纯文字，只取文字字段，不拼 HTML */
  function blocksToText(blocks: KnowledgePoint['blocks']): string {
    return blocks
      .map((block) => {
        if (block.type === 'paragraph' || block.type === 'heading' || block.type === 'callout') {
          return block.text
        }
        if (block.type === 'list') return block.items.join('\n')
        if (block.type === 'formula') return block.latex
        if (block.type === 'image') return block.caption ?? ''
        if (block.type === 'table') {
          return [...block.headers, ...block.rows.flat()].join(' ')
        }
        return ''
      })
      .filter(Boolean)
      .join('\n')
  }

  /** 把底层错误转成给用户看的中文提示，只取 message，不显示堆栈。
   * 注意：密钥不对时 Provider 抛的 AIError 的 code 是 'auth'，
   * 但 message 是“认证失败：请检查密钥配置”，里面没有 401 / auth / unauthorized 这几个字，
   * 所以只按 message 判断会永远匹配不上。先按 code 判断（精确）；message 正则留着当兜底。 */
  function describeExtractionError(error: unknown): string {
    if (error instanceof AIError && error.code === 'auth') {
      return '密钥不对或没填，请去设置页检查密钥'
    }
    const message = error instanceof Error ? error.message : String(error)
    if (/401|auth|unauthorized|认证失败|密钥/i.test(message)) {
      return '密钥不对或没填，请去设置页检查密钥'
    }
    if (/timeout|超时/i.test(message)) {
      return '请求超时，请重试'
    }
    return `提取失败：${message}`
  }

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

  const handleExtract = async () => {
    if (extracting) return
    setExtractMessage(null)
    const text = points
      .map((point) => `${point.title}\n${blocksToText(point.blocks)}`)
      .join('\n')
      .slice(0, 4000)
    if (!text.trim()) {
      setExtractMessage('本章没有可提取的文字')
      return
    }
    const settings = loadAISettings()
    if (settings.transport === 'direct' && !hasSessionKey()) {
      setExtractMessage('请先去设置页输入密钥（只保存在本次会话）')
      return
    }
    setExtracting(true)
    try {
      const result = await extractWords(text)
      const seen = new Set<string>()
      const unique = result.words.filter((item) => {
        const key = item.word.trim().toLowerCase()
        if (!key || seen.has(key)) return false
        seen.add(key)
        return true
      })
      setCandidates(unique)
      setSelectedWords(unique.map((item) => item.word))
      if (unique.length === 0) setExtractMessage('本章没有找到值得学的生词')
    } catch (err) {
      setExtractMessage(describeExtractionError(err))
    } finally {
      setExtracting(false)
    }
  }

  const handleAddSelected = async () => {
    if (selectedWords.length === 0) return
    const existing = await listAllWords()
    const existingKeys = new Set(existing.map((w) => w.word.trim().toLowerCase()))
    const toAdd = candidates.filter((item) => selectedWords.includes(item.word))
    let added = 0
    let skipped = 0
    for (const item of toAdd) {
      if (existingKeys.has(item.word.trim().toLowerCase())) {
        skipped += 1
        continue
      }
      await addWord({
        word: item.word,
        meaning: item.meaning,
        partOfSpeech: item.partOfSpeech,
        example: item.example,
        exampleMeaning: item.exampleMeaning,
      })
      existingKeys.add(item.word.trim().toLowerCase())
      added += 1
    }
    setCandidates([])
    setSelectedWords([])
    setExtractMessage(
      skipped > 0 ? `已加入 ${added} 个单词，${skipped} 个已在单词本里` : `已加入 ${added} 个单词`,
    )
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

      <div className="flex flex-col gap-3">
        <button
          type="button"
          onClick={() => void handleExtract()}
          disabled={extracting || points.length === 0}
          className="w-fit rounded-pill border border-line px-5 py-2 text-[12px] font-semibold text-ink hover:bg-surface-alt disabled:opacity-60"
        >
          {extracting ? '提取中…' : '提取本章单词'}
        </button>
        {extractMessage && <p className="text-[12px] text-ink-soft">{extractMessage}</p>}
        {candidates.length > 0 && (
          <>
            {candidates.map((item) => (
              <label className="flex items-start gap-3 rounded-card border border-line bg-surface px-4 py-3">
                <input
                  type="checkbox"
                  checked={selectedWords.includes(item.word)}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedWords((previous) => [...previous, item.word])
                    } else {
                      setSelectedWords((previous) => previous.filter((w) => w !== item.word))
                    }
                  }}
                  className="mt-1"
                />
                <span className="flex-1">
                  <span className="text-[13px] font-semibold text-ink">
                    {item.word}
                    {item.partOfSpeech ? ` · ${item.partOfSpeech}` : ''}
                  </span>
                  <span className="mt-0.5 block text-[12px] text-ink-soft">{item.meaning}</span>
                  {item.example && <span className="mt-0.5 block text-[12px] text-ink-muted">{item.example}</span>}
                  {item.exampleMeaning && <span className="block text-[12px] text-ink-muted">{item.exampleMeaning}</span>}
                </span>
              </label>
            ))}
            <button
              type="button"
              onClick={() => void handleAddSelected()}
              disabled={selectedWords.length === 0}
              className="w-fit rounded-pill bg-accent px-5 py-2 text-[12px] font-semibold text-white disabled:opacity-60"
            >
              {`加入单词本（${selectedWords.length} 个）`}
            </button>
          </>
        )}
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
