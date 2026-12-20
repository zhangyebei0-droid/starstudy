import { openDb, requestToPromise, WORDS_STORE } from './db'
import type { WordRecord } from '../../types/domain'
import { MAX_EASINESS, MIN_EASINESS, RESOLVE_REPETITIONS, addDays, nextIntervalDays } from '../../services/review/sm2'

/** 添加一个单词；新词当天就能复习 */
export async function addWord(input: {
  word: string
  meaning: string
  example?: string
  exampleMeaning?: string
  partOfSpeech?: string
}): Promise<string> {
  const now = new Date().toISOString()
  const row: WordRecord = {
    wordId: crypto.randomUUID(),
    word: input.word.trim(),
    meaning: input.meaning.trim(),
    example: input.example?.trim() || undefined,
    exampleMeaning: input.exampleMeaning?.trim() || undefined,
    partOfSpeech: input.partOfSpeech?.trim() || undefined,
    addedAt: now,
    mastered: false,
    reviewCount: 0,
    easiness: 2.5,
    intervalDays: 0,
    repetitions: 0,
    nextReviewAt: now,
  }
  const db = await openDb()
  const tx = db.transaction(WORDS_STORE, 'readwrite')
  await requestToPromise(tx.objectStore(WORDS_STORE).add(row))
  return row.wordId
}

/** 列出全部单词，按添加时间从早到晚排序 */
export async function listAllWords(): Promise<WordRecord[]> {
  const db = await openDb()
  const tx = db.transaction(WORDS_STORE, 'readonly')
  const words = await requestToPromise(
    tx.objectStore(WORDS_STORE).getAll() as IDBRequest<WordRecord[]>,
  )
  return words.sort((a, b) => a.addedAt.localeCompare(b.addedAt))
}

/** 列出今天到期的单词（未掌握且下次复习时间已到），按复习时间从早到晚 */
export async function listDueWords(): Promise<WordRecord[]> {
  const now = new Date().toISOString()
  const words = await listAllWords()
  return words
    .filter((w) => !w.mastered && w.nextReviewAt <= now)
    .sort((a, b) => a.nextReviewAt.localeCompare(b.nextReviewAt))
}

/** 按一次复习结果更新单词（SM-2，与错题同一套规则） */
export async function reviewWord(input: { wordId: string; correct: boolean }): Promise<void> {
  const db = await openDb()
  const tx = db.transaction(WORDS_STORE, 'readonly')
  const row = await requestToPromise(
    tx.objectStore(WORDS_STORE).get(input.wordId) as IDBRequest<WordRecord | undefined>,
  )
  if (!row || row.mastered) return
  const now = new Date().toISOString()
  let updated: WordRecord
  if (!input.correct) {
    updated = {
      ...row,
      lastReviewedAt: now,
      reviewCount: row.reviewCount + 1,
      easiness: Math.max(MIN_EASINESS, row.easiness - 0.2),
      intervalDays: 1,
      repetitions: 0,
      nextReviewAt: addDays(new Date(now), 1),
    }
  } else {
    const repetitions = row.repetitions + 1
    const easiness = Math.min(MAX_EASINESS, row.easiness + 0.1)
    const intervalDays = nextIntervalDays(repetitions, row.intervalDays, easiness)
    const mastered = repetitions >= RESOLVE_REPETITIONS
    updated = {
      ...row,
      lastReviewedAt: now,
      reviewCount: row.reviewCount + 1,
      easiness,
      intervalDays,
      repetitions,
      nextReviewAt: addDays(new Date(now), intervalDays),
      mastered,
      masteredAt: mastered ? now : row.masteredAt,
    }
  }
  const writeTx = db.transaction(WORDS_STORE, 'readwrite')
  await requestToPromise(writeTx.objectStore(WORDS_STORE).put(updated))
}

/** 删除一个单词 */
export async function deleteWord(wordId: string): Promise<void> {
  const db = await openDb()
  const tx = db.transaction(WORDS_STORE, 'readwrite')
  await requestToPromise(tx.objectStore(WORDS_STORE).delete(wordId))
}
