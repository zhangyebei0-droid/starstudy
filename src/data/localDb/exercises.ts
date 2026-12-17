import { openDb, requestToPromise } from './db'
import type { Exercise } from '../../types/domain'
import { EXERCISES_STORE } from './db'

/**
 * 练习题数据访问层。
 * 页面展示层一律通过本文件读写题目，不直接操作 IndexedDB。
 * 所有函数返回 Promise，出错时抛错，不静默吞掉。
 *
 * 注意：IndexedDB 事务会在事件循环让出后自动关闭，因此每个函数都避免
 * “await 之后复用同一个事务”，需要多步时拆成独立事务。
 */

/** 按 chapterId 列出题目，过滤 courseId 后按 order 不可用时保持索引顺序 */
export async function listExercisesByChapter(
  courseId: string,
  chapterId: string,
): Promise<Exercise[]> {
  const db = await openDb()
  const tx = db.transaction(EXERCISES_STORE, 'readonly')
  const index = tx.objectStore(EXERCISES_STORE).index('chapterId')
  const exercises = await requestToPromise(
    index.getAll(IDBKeyRange.only(chapterId)) as IDBRequest<Exercise[]>,
  )
  return exercises
    .filter((exercise) => exercise.courseId === courseId && exercise.chapterId === chapterId)
    .sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999) || a.exerciseId.localeCompare(b.exerciseId))
}

/** 按复合主键 [courseId, exerciseId] 读取题目；不存在时返回 undefined */
export async function getExercise(
  courseId: string,
  exerciseId: string,
): Promise<Exercise | undefined> {
  const db = await openDb()
  const tx = db.transaction(EXERCISES_STORE, 'readonly')
  return requestToPromise(
    tx.objectStore(EXERCISES_STORE).get([courseId, exerciseId]) as IDBRequest<
      Exercise | undefined
    >,
  )
}

/** 新建题目：存进去后原样返回 */
export async function createExercise(exercise: Exercise): Promise<Exercise> {
  const db = await openDb()
  const tx = db.transaction(EXERCISES_STORE, 'readwrite')
  await requestToPromise(tx.objectStore(EXERCISES_STORE).add(exercise))
  return exercise
}
