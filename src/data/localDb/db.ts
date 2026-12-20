/**
 * IndexedDB 数据库初始化。
 *
 * 数据库名 starstudy，版本 6，建 courses、chapters、knowledgePoints、exercises、
 * attempts、mistakes、chapterProgress、pointProgress、assets、studySessions、words 共 11 个 object store。
 * 后续阶段需要 reviewPlans / studySessions 等 store 时，升级版本号并在此迁移。
 * 本文件只负责“打开数据库”，不提供业务 CRUD（在 courses.ts）。
 */

export const DB_NAME = 'starstudy'
export const DB_VERSION = 6
export const COURSES_STORE = 'courses'
export const CHAPTERS_STORE = 'chapters'
export const KNOWLEDGE_POINTS_STORE = 'knowledgePoints'
export const EXERCISES_STORE = 'exercises'
export const ATTEMPTS_STORE = 'attempts'
export const MISTAKES_STORE = 'mistakes'
export const CHAPTER_PROGRESS_STORE = 'chapterProgress'
export const POINT_PROGRESS_STORE = 'pointProgress'
export const ASSETS_STORE = 'assets'
export const STUDY_SESSIONS_STORE = 'studySessions'
export const WORDS_STORE = 'words'

let dbPromise: Promise<IDBDatabase> | null = null

/** 打开（或复用）数据库连接；失败时抛错，不静默吞掉 */
export function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise

  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('当前环境不支持 IndexedDB'))
      return
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION)

    request.onupgradeneeded = (event) => {
      const oldVersion = event.oldVersion
      const db = request.result
      if (!db.objectStoreNames.contains(COURSES_STORE)) {
        const store = db.createObjectStore(COURSES_STORE, { keyPath: 'courseId' })
        store.createIndex('status', 'status', { unique: false })
        store.createIndex('updatedAt', 'updatedAt', { unique: false })
      }
      if (!db.objectStoreNames.contains(CHAPTERS_STORE)) {
        const store = db.createObjectStore(CHAPTERS_STORE, { keyPath: ['courseId', 'chapterId'] })
        store.createIndex('courseId', 'courseId', { unique: false })
      }
      if (!db.objectStoreNames.contains(KNOWLEDGE_POINTS_STORE)) {
        const store = db.createObjectStore(KNOWLEDGE_POINTS_STORE, { keyPath: ['courseId', 'pointId'] })
        store.createIndex('courseId', 'courseId', { unique: false })
        store.createIndex('chapterId', 'chapterId', { unique: false })
      }
      if (!db.objectStoreNames.contains(EXERCISES_STORE)) {
        const store = db.createObjectStore(EXERCISES_STORE, { keyPath: ['courseId', 'exerciseId'] })
        store.createIndex('courseId', 'courseId', { unique: false })
        store.createIndex('chapterId', 'chapterId', { unique: false })
      }
      if (oldVersion < 3) {
        const attempts = db.createObjectStore(ATTEMPTS_STORE, { keyPath: 'attemptId' })
        attempts.createIndex('courseId', 'courseId', { unique: false })
        attempts.createIndex('chapterId', 'chapterId', { unique: false })
        attempts.createIndex('exerciseId', 'exerciseId', { unique: false })
        attempts.createIndex('answeredAt', 'answeredAt', { unique: false })
        attempts.createIndex('correct', 'correct', { unique: false })
        const mistakes = db.createObjectStore(MISTAKES_STORE, { keyPath: ['courseId', 'exerciseId'] })
        mistakes.createIndex('courseId', 'courseId', { unique: false })
        mistakes.createIndex('chapterId', 'chapterId', { unique: false })
        mistakes.createIndex('resolved', 'resolved', { unique: false })
        mistakes.createIndex('lastWrongAt', 'lastWrongAt', { unique: false })
        mistakes.createIndex('nextReviewAt', 'nextReviewAt', { unique: false })
        const chapterProgress = db.createObjectStore(CHAPTER_PROGRESS_STORE, { keyPath: ['courseId', 'chapterId'] })
        chapterProgress.createIndex('courseId', 'courseId', { unique: false })
        const pointProgress = db.createObjectStore(POINT_PROGRESS_STORE, { keyPath: ['courseId', 'pointId'] })
        pointProgress.createIndex('courseId', 'courseId', { unique: false })
      }
      if (oldVersion < 4) {
        const assets = db.createObjectStore(ASSETS_STORE, { keyPath: 'assetId' })
        assets.createIndex('courseId', 'courseId', { unique: false })
        assets.createIndex('kind', 'kind', { unique: false })
        assets.createIndex('createdAt', 'createdAt', { unique: false })
      }
      if (oldVersion < 5) {
        const studySessions = db.createObjectStore(STUDY_SESSIONS_STORE, { keyPath: 'sessionId' })
        studySessions.createIndex('startedAt', 'startedAt', { unique: false })
        studySessions.createIndex('courseId', 'courseId', { unique: false })
      }
      if (oldVersion < 6) {
        const words = db.createObjectStore(WORDS_STORE, { keyPath: 'wordId' })
        words.createIndex('nextReviewAt', 'nextReviewAt', { unique: false })
        words.createIndex('mastered', 'mastered', { unique: false })
      }
    }

    request.onsuccess = () => resolve(request.result)
    request.onerror = () => {
      dbPromise = null
      reject(request.error ?? new Error('打开数据库失败'))
    }
    request.onblocked = () => {
      dbPromise = null
      reject(new Error('数据库升级被其他标签页阻塞，请关闭其他标签页后重试'))
    }
  })

  return dbPromise
}

/** 把 IDBRequest 包装成 Promise，统一错误出口 */
export function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('数据库请求失败'))
  })
}
