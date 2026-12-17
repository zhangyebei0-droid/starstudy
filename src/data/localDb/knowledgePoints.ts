import { openDb, requestToPromise } from './db'
import type { KnowledgePoint } from '../../types/domain'
import { KNOWLEDGE_POINTS_STORE } from './db'

/**
 * 知识点数据访问层。
 * 页面展示层一律通过本文件读写知识点，不直接操作 IndexedDB。
 * 所有函数返回 Promise，出错时抛错，不静默吞掉。
 *
 * 注意：IndexedDB 事务会在事件循环让出后自动关闭，因此每个函数都避免
 * “await 之后复用同一个事务”，需要多步时拆成独立事务。
 */

/** 按 chapterId 列出知识点，过滤 courseId 后按 order 从小到大排序 */
export async function listPointsByChapter(
  courseId: string,
  chapterId: string,
): Promise<KnowledgePoint[]> {
  const db = await openDb()
  const tx = db.transaction(KNOWLEDGE_POINTS_STORE, 'readonly')
  const index = tx.objectStore(KNOWLEDGE_POINTS_STORE).index('chapterId')
  const points = await requestToPromise(
    index.getAll(IDBKeyRange.only(chapterId)) as IDBRequest<KnowledgePoint[]>,
  )
  return points
    .filter((point) => point.courseId === courseId && point.chapterId === chapterId)
    .sort((a, b) => a.order - b.order)
}

/** 按复合主键 [courseId, pointId] 读取知识点；不存在时返回 undefined */
export async function getPoint(
  courseId: string,
  pointId: string,
): Promise<KnowledgePoint | undefined> {
  const db = await openDb()
  const tx = db.transaction(KNOWLEDGE_POINTS_STORE, 'readonly')
  return requestToPromise(
    tx.objectStore(KNOWLEDGE_POINTS_STORE).get([courseId, pointId]) as IDBRequest<
      KnowledgePoint | undefined
    >,
  )
}

/** 新建知识点：存进去后原样返回 */
export async function createKnowledgePoint(point: KnowledgePoint): Promise<KnowledgePoint> {
  const db = await openDb()
  const tx = db.transaction(KNOWLEDGE_POINTS_STORE, 'readwrite')
  await requestToPromise(tx.objectStore(KNOWLEDGE_POINTS_STORE).add(point))
  return point
}
