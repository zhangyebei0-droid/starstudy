import { openDb, requestToPromise } from './db'
import type { PointProgress } from '../../types/domain'
import { POINT_PROGRESS_STORE } from './db'
import { getCourse, updateCourse } from './courses'

function now(): string {
  return new Date().toISOString()
}

/** 读取某个知识点的掌握状态；不存在时返回 undefined */
export async function getPointProgress(
  courseId: string,
  pointId: string,
): Promise<PointProgress | undefined> {
  const db = await openDb()
  const tx = db.transaction(POINT_PROGRESS_STORE, 'readonly')
  return requestToPromise(
    tx.objectStore(POINT_PROGRESS_STORE).get([courseId, pointId]) as IDBRequest<
      PointProgress | undefined
    >,
  )
}

/** 设置（或取消）知识点的“已掌握” */
export async function setPointMastered(
  courseId: string,
  pointId: string,
  mastered: boolean,
): Promise<PointProgress> {
  const existing = await getPointProgress(courseId, pointId)
  const timestamp = now()
  const db = await openDb()

  if (!existing) {
    const created: PointProgress = {
      courseId,
      pointId,
      mastered,
      masteredAt: mastered ? timestamp : undefined,
      updatedAt: timestamp,
    }
    const tx = db.transaction(POINT_PROGRESS_STORE, 'readwrite')
    await requestToPromise(tx.objectStore(POINT_PROGRESS_STORE).add(created))
    return created
  }

  const updated: PointProgress = {
    ...existing,
    mastered,
    masteredAt: mastered ? timestamp : undefined,
    updatedAt: timestamp,
  }
  const tx = db.transaction(POINT_PROGRESS_STORE, 'readwrite')
  await requestToPromise(tx.objectStore(POINT_PROGRESS_STORE).put(updated))
  return updated
}

/** 统计已掌握知识点数量并回写课程的 masteredPoints；不碰其他进度字段 */
export async function syncMasteredPoints(courseId: string): Promise<number> {
  const db = await openDb()
  const tx = db.transaction(POINT_PROGRESS_STORE, 'readonly')
  const index = tx.objectStore(POINT_PROGRESS_STORE).index('courseId')
  const rows = await requestToPromise(
    index.getAll(IDBKeyRange.only(courseId)) as IDBRequest<PointProgress[]>,
  )
  const count = rows.filter((row) => row.mastered).length

  const course = await getCourse(courseId)
  if (course) {
    await updateCourse(courseId, {
      progress: { ...course.progress, masteredPoints: count },
    })
  }

  return count
}

/** 列出全部知识点掌握记录 */
export async function listAllPointProgress(): Promise<PointProgress[]> {
  const db = await openDb()
  const tx = db.transaction(POINT_PROGRESS_STORE, 'readonly')
  const rows = await requestToPromise(
    tx.objectStore(POINT_PROGRESS_STORE).getAll() as IDBRequest<PointProgress[]>,
  )
  return rows.sort((a, b) => a.updatedAt.localeCompare(b.updatedAt))
}
