import { openDb, requestToPromise } from './db'
import type { ExerciseAttempt } from '../../types/domain'
import { ATTEMPTS_STORE } from './db'

/** 记录一次答题；attemptId 和 answeredAt 自动生成，不改动错题表 */
export async function recordAttempt(input: {
  courseId: string
  chapterId: string
  exerciseId: string
  pointId?: string
  kind: 'choice' | 'fillBlank'
  userAnswer: string
  correct: boolean
}): Promise<ExerciseAttempt> {
  const attempt: ExerciseAttempt = {
    attemptId: crypto.randomUUID(),
    courseId: input.courseId,
    chapterId: input.chapterId,
    exerciseId: input.exerciseId,
    pointId: input.pointId,
    kind: input.kind,
    userAnswer: input.userAnswer,
    correct: input.correct,
    answeredAt: new Date().toISOString(),
  }

  const db = await openDb()
  const tx = db.transaction(ATTEMPTS_STORE, 'readwrite')
  await requestToPromise(tx.objectStore(ATTEMPTS_STORE).add(attempt))
  return attempt
}

/** 按题目列出答题记录，按时间从早到晚排序 */
export async function listAttemptsByExercise(
  courseId: string,
  exerciseId: string,
): Promise<ExerciseAttempt[]> {
  const db = await openDb()
  const tx = db.transaction(ATTEMPTS_STORE, 'readonly')
  const index = tx.objectStore(ATTEMPTS_STORE).index('exerciseId')
  const attempts = await requestToPromise(
    index.getAll(IDBKeyRange.only(exerciseId)) as IDBRequest<ExerciseAttempt[]>,
  )
  return attempts
    .filter((attempt) => attempt.courseId === courseId && attempt.exerciseId === exerciseId)
    .sort((a, b) => a.answeredAt.localeCompare(b.answeredAt))
}

/** 按课程列出全部答题记录，按时间从早到晚排序 */
export async function listAttemptsByCourse(courseId: string): Promise<ExerciseAttempt[]> {
  const db = await openDb()
  const tx = db.transaction(ATTEMPTS_STORE, 'readonly')
  const index = tx.objectStore(ATTEMPTS_STORE).index('courseId')
  const attempts = await requestToPromise(
    index.getAll(IDBKeyRange.only(courseId)) as IDBRequest<ExerciseAttempt[]>,
  )
  return attempts.sort((a, b) => a.answeredAt.localeCompare(b.answeredAt))
}

/** 列出全部答题记录，按时间从早到晚排序 */
export async function listAllAttempts(): Promise<ExerciseAttempt[]> {
  const db = await openDb()
  const tx = db.transaction(ATTEMPTS_STORE, 'readonly')
  const attempts = await requestToPromise(
    tx.objectStore(ATTEMPTS_STORE).getAll() as IDBRequest<ExerciseAttempt[]>,
  )
  return attempts.sort((a, b) => a.answeredAt.localeCompare(b.answeredAt))
}
