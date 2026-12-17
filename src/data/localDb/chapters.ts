import { openDb, requestToPromise } from './db'
import type { Chapter } from '../../types/domain'
import { CHAPTERS_STORE } from './db'

/**
 * 章节数据访问层。
 * 页面展示层一律通过本文件读写章节，不直接操作 IndexedDB。
 * 所有函数返回 Promise，出错时抛错，不静默吞掉。
 *
 * 注意：IndexedDB 事务会在事件循环让出后自动关闭，因此每个函数都避免
 * “await 之后复用同一个事务”，需要多步时拆成独立事务。
 */

/** 按 courseId 列出章节，按 order 从小到大排序 */
export async function listChaptersByCourse(courseId: string): Promise<Chapter[]> {
  const db = await openDb()
  const tx = db.transaction(CHAPTERS_STORE, 'readonly')
  const index = tx.objectStore(CHAPTERS_STORE).index('courseId')
  const chapters = await requestToPromise(
    index.getAll(IDBKeyRange.only(courseId)) as IDBRequest<Chapter[]>,
  )
  return chapters.sort((a, b) => a.order - b.order)
}

/** 按复合主键 [courseId, chapterId] 读取章节；不存在时返回 undefined */
export async function getChapter(courseId: string, chapterId: string): Promise<Chapter | undefined> {
  const db = await openDb()
  const tx = db.transaction(CHAPTERS_STORE, 'readonly')
  return requestToPromise(
    tx.objectStore(CHAPTERS_STORE).get([courseId, chapterId]) as IDBRequest<Chapter | undefined>,
  )
}

/** 新建章节：存进去后原样返回 */
export async function createChapter(chapter: Chapter): Promise<Chapter> {
  const db = await openDb()
  const tx = db.transaction(CHAPTERS_STORE, 'readwrite')
  await requestToPromise(tx.objectStore(CHAPTERS_STORE).add(chapter))
  return chapter
}
