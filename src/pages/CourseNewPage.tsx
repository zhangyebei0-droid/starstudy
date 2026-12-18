import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { createCourse } from '../data/localDb/courses'
import { routes } from '../lib/routes'
import type { SubjectType } from '../types/domain'
import { subjectTypeLabels } from '../data/seed'

const subjectTypes: SubjectType[] = ['language', 'exam', 'professional', 'science', 'custom']

/** 新建课程：仅标题 + 学科类型两个字段 */
export default function CourseNewPage() {
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [subjectType, setSubjectType] = useState<SubjectType>('professional')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!title.trim()) {
      setError('请输入课程标题')
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      const course = await createCourse({ title, subjectType, source: { kind: 'manual' } })
      navigate(routes.course(course.courseId))
    } catch (err) {
      setError(err instanceof Error ? err.message : '创建课程失败')
      setSubmitting(false)
    }
  }

  return (
    <div className="max-w-[560px]">
      <p className="eyebrow">Courses / 新建课程</p>
      <h2 className="mt-1.5 font-display text-[26px] font-semibold tracking-tight text-ink">创建一门新课</h2>

      <form onSubmit={handleSubmit} className="panel mt-6 flex flex-col gap-5 p-6">
        <label className="flex flex-col gap-2">
          <span className="text-[12px] font-semibold text-ink-soft">课程标题</span>
          <input
            type="text"
            value={title}
            onChange={(e) => { setTitle(e.target.value); setError(null) }}
            placeholder="例如：线性代数"
            className="rounded-card border border-line bg-surface px-3 py-2.5 text-[13px] text-ink outline-none focus:border-accent"
          />
        </label>

        <label className="flex flex-col gap-2">
          <span className="text-[12px] font-semibold text-ink-soft">学科类型</span>
          <select
            value={subjectType}
            onChange={(e) => setSubjectType(e.target.value as SubjectType)}
            className="rounded-card border border-line bg-surface px-3 py-2.5 text-[13px] text-ink outline-none focus:border-accent"
          >
            {subjectTypes.map((type) => (
              <option key={type} value={type}>{subjectTypeLabels[type]}</option>
            ))}
          </select>
        </label>

        {error && <p className="text-[12px] text-accent">{error}</p>}

        <div className="flex gap-3 pt-1">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-pill bg-accent px-5 py-2 text-[12px] font-semibold text-white disabled:opacity-60"
          >
            {submitting ? '创建中…' : '创建课程'}
          </button>
          <button
            type="button"
            onClick={() => navigate(routes.courses)}
            className="rounded-pill border border-line px-5 py-2 text-[12px] font-medium text-ink-soft hover:bg-surface-alt"
          >
            取消
          </button>
        </div>
      </form>

      <p className="mt-5 text-[12px] text-ink-soft">
        <Link to={routes.importCourse()} className="text-accent hover:underline">
          或者从 TXT / Markdown 文件导入
        </Link>
      </p>
    </div>
  )
}
