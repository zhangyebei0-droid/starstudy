import { openDb, requestToPromise } from './db'
import type { MistakeRecord } from '../../types/domain'
import { MISTAKES_STORE } from './db'

function now(): string {
  return new Date().toISOString()
}

function nextReview(): string {
  return new Date(Date.now() + 24 * 3600 * 1000).toISOString()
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
 * 按一次答题结果更新错题行：
 * 答错则新建或加重一次；答对则累计正确次数，连续 2 次标记为已解决（不删行）。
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
      const updated: MistakeRecord = {
        ...existing,
        wrongAnswer: input.userAnswer,
        wrongCount: existing.wrongCount + 1,
        correctStreak: 0,
        lastWrongAt: timestamp,
        nextReviewAt: nextReview(),
        resolved: false,
        resolvedAt: undefined,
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
      nextReviewAt: nextReview(),
      reviewedCount: 0,
      resolved: false,
      createdAt: timestamp,
    }
    const tx = db.transaction(MISTAKES_STORE, 'readwrite')
    await requestToPromise(tx.objectStore(MISTAKES_STORE).add(created))
    return
  }

  // 答对且没有错题行：什么都不做
  if (!existing) return

  const correctStreak = existing.correctStreak + 1
  const record: MistakeRecord = {
    ...existing,
    correctStreak,
    resolved: correctStreak >= 2,
    resolvedAt: correctStreak >= 2 ? timestamp : existing.resolvedAt,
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
