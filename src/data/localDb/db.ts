/**
 * IndexedDB 数据库初始化。
 *
 * 数据库名 starstudy，版本 1，只建 courses 一个 object store。
 * 后续阶段需要 chapters / knowledgePoints 等 store 时，升级版本号并在此迁移。
 * 本文件只负责“打开数据库”，不提供业务 CRUD（在 courses.ts）。
 */

export const DB_NAME = 'starstudy'
export const DB_VERSION = 2
export const COURSES_STORE = 'courses'
export const CHAPTERS_STORE = 'chapters'
export const KNOWLEDGE_POINTS_STORE = 'knowledgePoints'
export const EXERCISES_STORE = 'exercises'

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

    request.onupgradeneeded = () => {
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
