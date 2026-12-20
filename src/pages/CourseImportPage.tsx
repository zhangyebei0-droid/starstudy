/**
 * 从 TXT / Markdown 导入课程：解析 → 预览 → AI 生成草稿 → 确认才写库。
 * 密钥只走会话内存；本页不显示、不记录密钥，也不打印全文或 API 原始 JSON。
 */
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { createCourse } from '../data/localDb/courses'
import { AIError } from '../services/ai/AIProvider'
import { hasSessionKey } from '../services/ai/credentials'
import { loadAISettings } from '../services/ai/settings'
import { parseTextFile, type ParsedMaterial } from '../services/import/parseTextFile'
import { parseOfficeFile } from '../services/import/parseOfficeFile'
import { createCourseFromDraft, generateCourseDraft } from '../services/import/courseDraft'
import type { CourseSchema } from '../services/ai/schemas/types'
import { routes } from '../lib/routes'
import { subjectTypeLabels } from '../data/seed'
import type { SubjectType } from '../types/domain'

const subjectTypes: SubjectType[] = ['language', 'exam', 'professional', 'science', 'custom']

type Status = 'idle' | 'parsing' | 'ready' | 'generating' | 'preview' | 'creating'

const inputClass =
  'rounded-card border border-line bg-surface px-3 py-2.5 text-[13px] text-ink outline-none focus:border-accent'
const primaryButtonClass =
  'rounded-pill bg-accent px-5 py-2 text-[12px] font-semibold text-white disabled:opacity-60'
const ghostButtonClass =
  'rounded-pill border border-line px-5 py-2 text-[12px] font-medium text-ink-soft hover:bg-surface-alt disabled:opacity-60'

/** 把底层错误转成给用户看的中文提示，只取 message，不显示堆栈。
 * 注意：密钥不对时 Provider 抛的 AIError 的 code 是 'auth'，
 * 但 message 是“认证失败：请检查密钥配置”，里面没有 401 / auth / unauthorized 这几个字，
 * 所以只按 message 判断会永远匹配不上。
 * 先按 code 判断（精确）；message 正则留着当兜底，
 * 和单词本 describeLookupError 落地的做法一致。 */
function describeGenerationError(error: unknown): string {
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
  return `生成失败：${message}`
}

export default function CourseImportPage() {
  const navigate = useNavigate()
  const [file, setFile] = useState<File | null>(null)
  const [material, setMaterial] = useState<ParsedMaterial | null>(null)
  const [draft, setDraft] = useState<CourseSchema | null>(null)
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState<string | null>(null)
  const [usage, setUsage] = useState<string | null>(null)
  const [subjectType, setSubjectType] = useState<SubjectType>('professional')

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0] ?? null
    setFile(selected)
    setDraft(null)
    setError(null)
    setUsage(null)
    if (!selected) {
      setMaterial(null)
      setStatus('idle')
      return
    }
    setStatus('parsing')
    try {
      const lowerName = selected.name.toLowerCase()
      const parsed =
        lowerName.endsWith('.pdf') || lowerName.endsWith('.docx') || lowerName.endsWith('.pptx')
          ? await parseOfficeFile(selected)
          : await parseTextFile(selected)
      setMaterial(parsed)
      setSubjectType('professional')
      setStatus('ready')
    } catch (err) {
      setMaterial(null)
      setError(err instanceof Error ? err.message : '文件解析失败')
      setStatus('idle')
    }
  }

  const handleGenerate = async () => {
    if (!material) return
    const settings = loadAISettings()
    if (settings.transport === 'direct' && !hasSessionKey()) {
      setError('请先去设置页输入密钥（只保存在本次会话）')
      return
    }
    setError(null)
    setUsage(null)
    setStatus('generating')
    try {
      const generated = await generateCourseDraft({
        materialText: material.text,
        subjectType,
        title: material.title,
      })
      setDraft(generated)
      const chapterCount = generated.chapters.length
      const cardCount = generated.chapters.reduce((sum, c) => sum + c.knowledgeCards.length, 0)
      const quizCount = generated.chapters.reduce((sum, c) => sum + (c.quizzes?.length ?? 0), 0)
      setUsage(`${chapterCount} 章 · ${cardCount} 张卡片 · ${quizCount} 道题`)
      setStatus('preview')
    } catch (err) {
      setError(describeGenerationError(err))
      setStatus('ready')
    }
  }

  const handleSkipAI = async () => {
    if (!material) return
    setError(null)
    try {
      const course = await createCourse({
        title: material.title,
        subjectType,
        source: { kind: 'file', fileName: material.fileName },
      })
      navigate(routes.course(course.courseId))
    } catch (err) {
      setError(err instanceof Error ? err.message : '创建课程失败')
    }
  }

  const handleConfirm = async () => {
    if (!draft || !material) return
    setError(null)
    setStatus('creating')
    try {
      const course = await createCourseFromDraft(draft, material.fileName)
      navigate(routes.course(course.courseId))
    } catch (err) {
      setError(err instanceof Error ? err.message : '创建课程失败')
      setStatus('preview')
    }
  }

  const handleCancel = () => {
    setDraft(null)
    setUsage(null)
    setError(null)
    setStatus('ready')
  }

  return (
    <div className="max-w-[760px]">
      <p className="eyebrow">Courses / 导入课程</p>
      <h2 className="mt-1.5 font-display text-[26px] font-semibold tracking-tight text-ink">
        从文件导入课程
      </h2>
      <p className="mt-2 text-[12px] text-ink-soft">
        支持 .txt / .md / .pdf / .docx / .pptx；TXT / MD 2MB 以内，PDF / DOCX / PPTX 10MB 以内，正文只取前 12000 字
      </p>

      {error && <p className="mt-4 text-[12px] text-accent">{error}</p>}

      <section className="panel mt-6 flex flex-col gap-4 p-6">
        <label className="flex flex-col gap-2">
          <span className="text-[12px] font-semibold text-ink-soft">选择文件</span>
          <input
            type="file"
            accept=".txt,.md,.pdf,.docx,.pptx"
            onChange={handleFileChange}
            disabled={status === 'generating' || status === 'creating'}
            className={`${inputClass} w-fit`}
          />
        </label>
        {file && <p className="text-[11px] text-ink-soft">已选择：{file.name}</p>}
      </section>

      {material && status !== 'preview' && status !== 'creating' && (
        <section className="panel mt-5 flex flex-col gap-4 p-6">
          <p className="text-[12px] font-semibold text-ink">文件预览</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <p className="text-[11px] text-ink-soft">文件名</p>
              <p className="mt-1 break-all text-[13px] text-ink">{material.fileName}</p>
            </div>
            <div>
              <p className="text-[11px] text-ink-soft">标题</p>
              <p className="mt-1 break-all text-[13px] text-ink">{material.title}</p>
            </div>
          </div>
          <label className="flex flex-col gap-2">
            <span className="text-[12px] font-semibold text-ink-soft">学科类型</span>
            <select
              value={subjectType}
              onChange={(e) => setSubjectType(e.target.value as SubjectType)}
              className={`${inputClass} w-fit`}
            >
              {subjectTypes.map((type) => (
                <option key={type} value={type}>{subjectTypeLabels[type]}</option>
              ))}
            </select>
          </label>
          <div>
            <p className="text-[11px] text-ink-soft">正文前 500 字</p>
            <p className="mt-1 whitespace-pre-wrap text-[12px] leading-relaxed text-ink-soft">
              {material.text.slice(0, 500)}……
            </p>
            {material.truncated && (
              <p className="mt-2 text-[11px] text-ink-soft">（原文已截断，仅使用前 12000 字）</p>
            )}
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={handleGenerate}
              disabled={status === 'generating'}
              className={primaryButtonClass}
            >
              {status === 'generating' ? '生成中，请稍等…' : '用 AI 生成课程内容'}
            </button>
            <button type="button" onClick={handleSkipAI} className={ghostButtonClass}>
              跳过 AI，直接创建空课程
            </button>
          </div>
        </section>
      )}

      {draft && (
        <section className="panel mt-5 flex flex-col gap-4 p-6">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[12px] font-semibold text-ink">课程草稿预览</p>
            {usage && <span className="text-[11px] text-ink-soft">{usage}</span>}
          </div>
          <div className="flex flex-col gap-2">
            {draft.chapters.map((chapter, index) => (
              <div
                key={`${chapter.title}-${index}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-card border border-line bg-surface-alt/40 px-4 py-3"
              >
                <span className="text-[13px] font-medium text-ink">{chapter.title}</span>
                <span className="text-[11px] text-ink-soft">
                  第 {index + 1} 章 · {chapter.knowledgeCards.length} 张卡片 ·{' '}
                  {chapter.quizzes?.length ?? 0} 道题
                </span>
              </div>
            ))}
          </div>
          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={handleConfirm}
              disabled={status === 'creating'}
              className={primaryButtonClass}
            >
              {status === 'creating' ? '创建中，请稍等…' : '确认创建这门课'}
            </button>
            <button type="button" onClick={handleCancel} className={ghostButtonClass}>
              取消
            </button>
          </div>
        </section>
      )}

      <div className="mt-6">
        <Link to={routes.courses} className="text-[12px] text-accent hover:underline">
          返回我的课程
        </Link>
      </div>
    </div>
  )
}
