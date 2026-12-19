import { openDb, requestToPromise } from './db'
import type { ChapterProgress } from '../../types/domain'
import { CHAPTER_PROGRESS_STORE } from './db'

function now(): string {
  return new Date().toISOString()
}

/** 读取某章进度；不存在时返回 undefined */
export async function getChapterProgress(
  courseId: string,
  chapterId: string,
): Promise<ChapterProgress | undefined> {
  const db = await openDb()
  const tx = db.transaction(CHAPTER_PROGRESS_STORE, 'readonly')
  return requestToPromise(
    tx.objectStore(CHAPTER_PROGRESS_STORE).get([courseId, chapterId]) as IDBRequest<
      ChapterProgress | undefined
    >,
  )
}

/** 记录一次学习：没有行就新建，有行只刷新 lastStudiedAt */
export async function touchChapterProgress(
  courseId: string,
  chapterId: string,
): Promise<ChapterProgress> {
  const existing = await getChapterProgress(courseId, chapterId)
  const db = await openDb()

  if (!existing) {
    const created: ChapterProgress = {
      courseId,
      chapterId,
      completed: false,
      completedCount: 0,
      lastStudiedAt: now(),
    }
    const tx = db.transaction(CHAPTER_PROGRESS_STORE, 'readwrite')
    await requestToPromise(tx.objectStore(CHAPTER_PROGRESS_STORE).add(created))
    return created
  }

  const updated: ChapterProgress = { ...existing, lastStudiedAt: now() }
  const tx = db.transaction(CHAPTER_PROGRESS_STORE, 'readwrite')
  await requestToPromise(tx.objectStore(CHAPTER_PROGRESS_STORE).put(updated))
  return updated
}

/** 标记本章学完：重复学习只加 completedCount，不重复加总进度 */
export async function markChapterComplete(
  courseId: string,
  chapterId: string,
): Promise<ChapterProgress> {
  const existing = await getChapterProgress(courseId, chapterId)
  const timestamp = now()
  const db = await openDb()

  if (!existing) {
    const created: ChapterProgress = {
      courseId,
      chapterId,
      completed: true,
      completedAt: timestamp,
      completedCount: 1,
      lastStudiedAt: timestamp,
    }
    const tx = db.transaction(CHAPTER_PROGRESS_STORE, 'readwrite')
    await requestToPromise(tx.objectStore(CHAPTER_PROGRESS_STORE).add(created))
    return created
  }

  const updated: ChapterProgress = existing.completed
    ? { ...existing, completedCount: existing.completedCount + 1, lastStudiedAt: timestamp }
    : {
        ...existing,
        completed: true,
        completedAt: timestamp,
        completedCount: existing.completedCount + 1,
        lastStudiedAt: timestamp,
      }
  const tx = db.transaction(CHAPTER_PROGRESS_STORE, 'readwrite')
  await requestToPromise(tx.objectStore(CHAPTER_PROGRESS_STORE).put(updated))
  return updated
}

/** 列出全部章节进度 */
export async function listAllChapterProgress(): Promise<ChapterProgress[]> {
  const db = await openDb()
  const tx = db.transaction(CHAPTER_PROGRESS_STORE, 'readonly')
  const rows = await requestToPromise(
    tx.objectStore(CHAPTER_PROGRESS_STORE).getAll() as IDBRequest<ChapterProgress[]>,
  )
  return rows.sort((a, b) => (a.completedAt ?? '9999').localeCompare(b.completedAt ?? '9999'))
}
