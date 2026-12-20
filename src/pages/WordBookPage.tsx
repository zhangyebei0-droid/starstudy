import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { addWord, deleteWord, listAllWords, listDueWords, reviewWord } from '../data/localDb/words'
import { hasSessionKey } from '../services/ai/credentials'
import { loadAISettings } from '../services/ai/settings'
import { lookupWord } from '../services/ai/wordLookup'
import type { WordRecord } from '../types/domain'

/** 把底层错误转成给用户看的中文提示，只取 message，不显示堆栈 */
function describeLookupError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error)
  if (/401|auth|unauthorized|认证失败|密钥/i.test(message)) {
    return '密钥不对或没填，请去设置页检查密钥'
  }
  if (/timeout|超时/i.test(message)) {
    return '请求超时，请重试'
  }
  return `查询失败：${message}`
}

/** 单词本：手动添加单词，按 SM-2 复习；写错了删掉重加 */
export default function WordBookPage() {
  const [word, setWord] = useState('')
  const [partOfSpeech, setPartOfSpeech] = useState('')
  const [meaning, setMeaning] = useState('')
  const [example, setExample] = useState('')
  const [exampleMeaning, setExampleMeaning] = useState('')
  const [lookingUp, setLookingUp] = useState(false)
  const [words, setWords] = useState<WordRecord[]>([])
  const [dueQueue, setDueQueue] = useState<WordRecord[]>([])
  const [reviewedCount, setReviewedCount] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    const [all, due] = await Promise.all([listAllWords(), listDueWords()])
    setWords(all)
    setDueQueue(due)
  }, [])

  useEffect(() => {
    void reload()
      .catch((err) => setError(err instanceof Error ? err.message : '加载单词本失败'))
      .finally(() => setLoading(false))
  }, [reload])

  const handleLookup = async () => {
    if (!word.trim() || lookingUp) return
    const settings = loadAISettings()
    if (settings.transport === 'direct' && !hasSessionKey()) {
      setError('请先去设置页输入密钥（只保存在本次会话）')
      return
    }
    setError(null)
    setLookingUp(true)
    try {
      const result = await lookupWord(word)
      setPartOfSpeech(result.partOfSpeech ?? '')
      setMeaning(result.meaning)
      setExample(result.example)
      setExampleMeaning(result.exampleMeaning ?? '')
    } catch (err) {
      setError(describeLookupError(err))
    } finally {
      setLookingUp(false)
    }
  }

  const handleAdd = async (event: FormEvent) => {
    event.preventDefault()
    if (!word.trim() || !meaning.trim()) {
      setError('单词和中文释义都要填写')
      return
    }
    try {
      setError(null)
      const exists = words.some((w) => w.word.trim().toLowerCase() === word.trim().toLowerCase())
      if (exists) {
        setError('这个单词已经在单词本里了')
        return
      }
      await addWord({ word, meaning, partOfSpeech, example, exampleMeaning })
      setWord('')
      setPartOfSpeech('')
      setMeaning('')
      setExample('')
      setExampleMeaning('')
      await reload()
    } catch (err) {
      setError(err instanceof Error ? err.message : '添加单词失败')
    }
  }

  const handleReview = async (correct: boolean) => {
    const current = dueQueue[0]
    if (!current) return
    try {
      setError(null)
      await reviewWord({ wordId: current.wordId, correct })
      setRevealed(false)
      setReviewedCount((count) => count + 1)
      await reload()
    } catch (err) {
      setError(err instanceof Error ? err.message : '复习单词失败')
    }
  }

  const handleDelete = async (wordId: string) => {
    try {
      setError(null)
      await deleteWord(wordId)
      await reload()
    } catch (err) {
      setError(err instanceof Error ? err.message : '删除单词失败')
    }
  }

  const current = dueQueue[0]
  const masteredCount = words.filter((w) => w.mastered).length
  const totalInCycle = reviewedCount + dueQueue.length

  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="eyebrow">Words / 单词本</p>
        <h2 className="mt-1.5 font-display text-[26px] font-semibold tracking-tight text-ink">单词本</h2>
        <p className="mt-1 text-[12px] text-ink-muted">手动添加单词，按 SM-2 复习</p>
      </div>

      {error && <p className="text-[12px] text-accent">{error}</p>}

      <form onSubmit={(e) => void handleAdd(e)} className="panel flex flex-col gap-4 p-5 sm:p-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-2">
            <span className="text-[12px] font-semibold text-ink-soft">单词</span>
            <input
              type="text"
              value={word}
              onChange={(e) => setWord(e.target.value)}
              placeholder="输入英语单词，例如 apple"
              className="rounded-card border border-line bg-surface px-3 py-2.5 text-[13px] text-ink outline-none focus:border-accent"
            />
          </label>
          <label className="flex flex-col gap-2">
            <span className="text-[12px] font-semibold text-ink-soft">词性</span>
            <input
              type="text"
              value={partOfSpeech}
              onChange={(e) => setPartOfSpeech(e.target.value)}
              placeholder="词性，例如 n. / v. / adj."
              className="rounded-card border border-line bg-surface px-3 py-2.5 text-[13px] text-ink outline-none focus:border-accent"
            />
          </label>
          <label className="flex flex-col gap-2">
            <span className="text-[12px] font-semibold text-ink-soft">中文释义</span>
            <input
              type="text"
              value={meaning}
              onChange={(e) => setMeaning(e.target.value)}
              placeholder="输入中文释义，例如 苹果"
              className="rounded-card border border-line bg-surface px-3 py-2.5 text-[13px] text-ink outline-none focus:border-accent"
            />
          </label>
          <label className="flex flex-col gap-2">
            <span className="text-[12px] font-semibold text-ink-soft">例句</span>
            <input
              type="text"
              value={example}
              onChange={(e) => setExample(e.target.value)}
              placeholder="例句（选填）"
              className="rounded-card border border-line bg-surface px-3 py-2.5 text-[13px] text-ink outline-none focus:border-accent"
            />
          </label>
          <label className="flex flex-col gap-2">
            <span className="text-[12px] font-semibold text-ink-soft">例句翻译</span>
            <input
              type="text"
              value={exampleMeaning}
              onChange={(e) => setExampleMeaning(e.target.value)}
              placeholder="例句翻译（选填）"
              className="rounded-card border border-line bg-surface px-3 py-2.5 text-[13px] text-ink outline-none focus:border-accent"
            />
          </label>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => void handleLookup()}
            disabled={!word.trim() || lookingUp}
            className="w-fit rounded-pill border border-line px-5 py-2 text-[12px] font-medium text-ink-soft hover:bg-surface-alt disabled:opacity-60"
          >
            {lookingUp ? '查询中…' : 'AI 查询'}
          </button>
          <button
            type="submit"
            className="w-fit rounded-pill bg-accent px-5 py-2 text-[12px] font-semibold text-white"
          >
            添加到单词本
          </button>
        </div>
      </form>

      <section className="panel flex flex-col gap-4 p-5 sm:p-6">
        <div>
          <p className="eyebrow">Review / 今日复习</p>
          <h3 className="mt-1.5 font-display text-[19px] font-semibold tracking-tight text-ink">今日复习</h3>
        </div>

        {loading ? (
          <p className="py-6 text-center text-[13px] text-ink-muted">加载中…</p>
        ) : current ? (
          <div className="rounded-card border border-line bg-surface-alt p-6 text-center">
            <p className="text-[11px] text-ink-muted">第 {reviewedCount + 1} / {totalInCycle} 个</p>
            <p className="mt-4 font-display text-[30px] font-semibold tracking-tight text-ink">{current.word}</p>
            {current.partOfSpeech && (
              <p className="mt-1 text-[12px] text-ink-muted">{current.partOfSpeech}</p>
            )}
            {revealed && (
              <div className="mt-5 border-t border-line pt-5">
                <p className="text-[16px] font-semibold text-ink">{current.meaning}</p>
                {current.example && <p className="mt-2 text-[12px] text-ink-soft">{current.example}</p>}
                {current.exampleMeaning && <p className="mt-1 text-[12px] text-ink-muted">{current.exampleMeaning}</p>}
              </div>
            )}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {!revealed ? (
                <button
                  type="button"
                  onClick={() => setRevealed(true)}
                  className="rounded-pill bg-accent px-5 py-2 text-[12px] font-semibold text-white"
                >
                  显示释义
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => void handleReview(true)}
                    className="rounded-pill bg-accent px-5 py-2 text-[12px] font-semibold text-white"
                  >
                    记得
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleReview(false)}
                    className="rounded-pill border border-line px-5 py-2 text-[12px] font-medium text-ink-soft hover:bg-surface"
                  >
                    忘了
                  </button>
                </>
              )}
            </div>
          </div>
        ) : reviewedCount > 0 ? (
          <div className="rounded-card border border-line bg-surface-alt px-6 py-10 text-center">
            <p className="text-[13px] text-ink-soft">今天的单词都复习完啦</p>
            <p className="mt-2 text-[11px] text-ink-muted">已掌握 {masteredCount} / 共 {words.length} 个</p>
          </div>
        ) : (
          <div className="rounded-card border border-line bg-surface-alt px-6 py-10 text-center">
            <p className="text-[13px] text-ink-soft">今天没有待复习的单词，先去添加几个吧</p>
          </div>
        )}
      </section>

      <section className="panel flex flex-col gap-3 p-5 sm:p-6">
        <div className="flex items-baseline justify-between gap-3">
          <div>
            <p className="eyebrow">Words / 全部单词</p>
            <h3 className="mt-1.5 font-display text-[19px] font-semibold tracking-tight text-ink">全部单词</h3>
          </div>
          <span className="text-[11px] text-ink-muted">共 {words.length} 个</span>
        </div>

        {words.length === 0 ? (
          <p className="py-8 text-center text-[13px] text-ink-muted">还没有单词，先在上面添加几个吧</p>
        ) : (
          <div className="flex flex-col gap-2">
            {words.map((row) => (
              <div
                key={row.wordId}
                className="flex flex-col gap-2 rounded-card border border-line bg-surface px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="text-[14px] font-semibold text-ink">{row.word}</span>
                    {row.partOfSpeech && <span className="text-[11px] text-ink-muted">{row.partOfSpeech}</span>}
                    {row.mastered && <span className="text-[10px] font-semibold text-accent">已掌握</span>}
                  </div>
                  <p className="mt-1 text-[12px] text-ink-soft">{row.meaning}</p>
                  <p className="mt-1 text-[11px] text-ink-muted">
                    间隔 {row.intervalDays} 天
                    {row.nextReviewAt && ` · 下次复习：${new Date(row.nextReviewAt).toLocaleDateString()}`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDelete(row.wordId)}
                  className="w-fit rounded-pill border border-line px-4 py-1.5 text-[12px] font-medium text-ink-soft hover:bg-surface-alt hover:text-accent"
                >
                  删除
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
