import { openDb, requestToPromise } from './db'
import type { MistakeRecord } from '../../types/domain'
import { MISTAKES_STORE } from './db'

const MIN_EASINESS = 1.3
const MAX_EASINESS = 2.5
const RESOLVE_REPETITIONS = 3

/** SM-2 下一次间隔：第 1 次答对 1 天，第 2 次答对 6 天，之后按上次间隔 × 难度系数算 */
function nextIntervalDays(repetitions: number, prevIntervalDays: number, easiness: number): number {
  if (repetitions === 1) return 1
  if (repetitions === 2) return 6
  return Math.max(1, Math.round(prevIntervalDays * easiness))
}

/** 现在加 N 天，返回 ISO 时间字符串 */
function addDays(now: Date, days: number): string {
  return new Date(now.getTime() + days * 24 * 3600 * 1000).toISOString()
}

function now(): string {
  return new Date().toISOString()
}

/** 老行没有 SM-2 字段时按默认值读 */
function sm2Of(row: MistakeRecord): { easiness: number; intervalDays: number; repetitions: number } {
  return {
    easiness: row.easiness ?? 2.5,
    intervalDays: row.intervalDays ?? 0,
    repetitions: row.repetitions ?? 0,
  }
}

/** 按复合主键 [courseId, exerciseId] 读取错题；不存在时返回 undefined */
export async function getMistake(
  courseId: string,
  exerciseId: string,
): Promise<MistakeRecord | undefined> {
  const db = await openDb()
  const tx = db.transaction(MISTAKES_STORE, 'readonly')
  return requestToPromise(
    tx.objectStore(MISTAKES_STORE).get([courseId, exerciseId]) as IDBRequest<
      MistakeRecord | undefined
    >,
  )
}

/** 按课程列出错题，按 nextReviewAt 从早到晚，空的排最后 */
export async function listMistakesByCourse(courseId: string): Promise<MistakeRecord[]> {
  const db = await openDb()
  const tx = db.transaction(MISTAKES_STORE, 'readonly')
  const index = tx.objectStore(MISTAKES_STORE).index('courseId')
  const mistakes = await requestToPromise(
    index.getAll(IDBKeyRange.only(courseId)) as IDBRequest<MistakeRecord[]>,
  )
  return mistakes.sort((a, b) => {
    const left = a.nextReviewAt ?? '9999-12-31T23:59:59.999Z'
    const right = b.nextReviewAt ?? '9999-12-31T23:59:59.999Z'
    return left.localeCompare(right)
  })
}

/**
 * 按一次答题结果更新错题行（SM-2 间隔重复）：
 * 答错则新建或加重一次，间隔回到 1 天，难度系数减 0.2（最低 1.3）；
 * 答对则累计答对次数，间隔按 1 天 → 6 天 → 上次间隔 × 难度系数拉长，
 * 难度系数加 0.1（最高 2.5），累计答对 3 次标记为已解决（不删行）。
 * 每次更新 reviewedCount + 1。
 */
export async function updateMistakeForAnswer(input: {
  courseId: string
  chapterId: string
  exerciseId: string
  pointId?: string
  userAnswer: string
  correct: boolean
}): Promise<void> {
  const existing = await getMistake(input.courseId, input.exerciseId)
  const timestamp = now()

  if (!input.correct) {
    const db = await openDb()

    if (existing) {
      const sm2 = sm2Of(existing)
      const updated: MistakeRecord = {
        ...existing,
        wrongAnswer: input.userAnswer,
        wrongCount: existing.wrongCount + 1,
        correctStreak: 0,
        lastWrongAt: timestamp,
        nextReviewAt: addDays(new Date(timestamp), 1),
        resolved: false,
        resolvedAt: undefined,
        reviewedCount: existing.reviewedCount + 1,
        easiness: Math.max(MIN_EASINESS, sm2.easiness - 0.2),
        intervalDays: 1,
        repetitions: 0,
      }
      const tx = db.transaction(MISTAKES_STORE, 'readwrite')
      await requestToPromise(tx.objectStore(MISTAKES_STORE).put(updated))
      return
    }

    const created: MistakeRecord = {
      courseId: input.courseId,
      chapterId: input.chapterId,
      exerciseId: input.exerciseId,
      pointId: input.pointId,
      wrongAnswer: input.userAnswer,
      wrongCount: 1,
      correctStreak: 0,
      firstWrongAt: timestamp,
      lastWrongAt: timestamp,
      nextReviewAt: addDays(new Date(timestamp), 1),
      reviewedCount: 0,
      resolved: false,
      createdAt: timestamp,
      easiness: 2.5,
      intervalDays: 1,
      repetitions: 0,
    }
    const tx = db.transaction(MISTAKES_STORE, 'readwrite')
    await requestToPromise(tx.objectStore(MISTAKES_STORE).add(created))
    return
  }

  // 答对且没有错题行：什么都不做
  if (!existing) return

  const sm2 = sm2Of(existing)
  const repetitions = sm2.repetitions + 1
  const easiness = Math.min(MAX_EASINESS, sm2.easiness + 0.1)
  const intervalDays = nextIntervalDays(repetitions, sm2.intervalDays, easiness)
  const resolved = repetitions >= RESOLVE_REPETITIONS
  const record: MistakeRecord = {
    ...existing,
    correctStreak: existing.correctStreak + 1,
    nextReviewAt: addDays(new Date(timestamp), intervalDays),
    resolved,
    resolvedAt: resolved ? timestamp : existing.resolvedAt,
    reviewedCount: existing.reviewedCount + 1,
    easiness,
    intervalDays,
    repetitions,
  }

  const db = await openDb()
  const tx = db.transaction(MISTAKES_STORE, 'readwrite')
  await requestToPromise(tx.objectStore(MISTAKES_STORE).put(record))
}

/** 列出全部错题，按创建时间从早到晚排序 */
export async function listAllMistakes(): Promise<MistakeRecord[]> {
  const db = await openDb()
  const tx = db.transaction(MISTAKES_STORE, 'readonly')
  const mistakes = await requestToPromise(
    tx.objectStore(MISTAKES_STORE).getAll() as IDBRequest<MistakeRecord[]>,
  )
  return mistakes.sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}
