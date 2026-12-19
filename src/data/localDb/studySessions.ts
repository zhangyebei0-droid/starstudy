import { openDb, requestToPromise, STUDY_SESSIONS_STORE } from './db'
import type { StudySession } from '../../types/domain'

/** 记录一次完成的专注会话；sessionId 不传时自动生成 */
export async function recordStudySession(input: {
  startedAt: string
  endedAt: string
  minutes: number
  courseId?: string
  chapterId?: string
  sessionId?: string
}): Promise<string> {
  const sessionId = input.sessionId ?? crypto.randomUUID()
  const row: StudySession = {
    sessionId,
    startedAt: input.startedAt,
    endedAt: input.endedAt,
    minutes: input.minutes,
    courseId: input.courseId,
    chapterId: input.chapterId,
  }
  const db = await openDb()
  const tx = db.transaction(STUDY_SESSIONS_STORE, 'readwrite')
  await requestToPromise(tx.objectStore(STUDY_SESSIONS_STORE).add(row))
  return sessionId
}

/** 列出全部专注会话，按开始时间从早到晚排序 */
export async function listAllStudySessions(): Promise<StudySession[]> {
  const db = await openDb()
  const tx = db.transaction(STUDY_SESSIONS_STORE, 'readonly')
  const sessions = await requestToPromise(
    tx.objectStore(STUDY_SESSIONS_STORE).getAll() as IDBRequest<StudySession[]>,
  )
  return sessions.sort((a, b) => a.startedAt.localeCompare(b.startedAt))
}
