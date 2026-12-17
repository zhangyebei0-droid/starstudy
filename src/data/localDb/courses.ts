/**
 * 课程数据访问层。
 * 页面展示层一律通过本文件读写课程，不直接操作 IndexedDB。
 * 所有函数返回 Promise，出错时抛错，不静默吞掉。
 *
 * 注意：IndexedDB 事务会在事件循环让出后自动关闭，因此每个函数都避免
 * “await 之后复用同一个事务”，需要多步时拆成独立事务。
 */
import { themePresets } from '../../themes/themePresets'
import type { CourseRecord, CourseProgressSummary, SubjectType } from '../../types/domain'
import { COURSES_STORE, openDb, requestToPromise } from './db'

/** createCourse 的输入：只有标题、学科类型、来源（固定 manual） */
export interface CreateCourseInput {
  title: string
  subjectType: SubjectType
  source: { kind: 'manual' }
}

const VALID_SUBJECT_TYPES: SubjectType[] = ['language', 'exam', 'professional', 'science', 'custom']

function emptyProgress(): CourseProgressSummary {
  return {
    completedChapters: 0,
    totalChapters: 0,
    masteredPoints: 0,
    totalPoints: 0,
    percent: 0,
  }
}

function now(): string {
  return new Date().toISOString()
}

/** 列出全部课程 */
export async function listCourses(): Promise<CourseRecord[]> {
  const db = await openDb()
  const tx = db.transaction(COURSES_STORE, 'readonly')
  return requestToPromise(tx.objectStore(COURSES_STORE).getAll() as IDBRequest<CourseRecord[]>)
}

/** 按 courseId 读取单门课程；不存在时返回 undefined */
export async function getCourse(courseId: string): Promise<CourseRecord | undefined> {
  const db = await openDb()
  const tx = db.transaction(COURSES_STORE, 'readonly')
  return requestToPromise(tx.objectStore(COURSES_STORE).get(courseId) as IDBRequest<CourseRecord | undefined>)
}

/** 新建课程：字段校验 + 自动生成其余字段 */
export async function createCourse(input: CreateCourseInput): Promise<CourseRecord> {
  const title = input.title?.trim()
  if (!title) throw new Error('课程标题不能为空')
  if (!VALID_SUBJECT_TYPES.includes(input.subjectType)) {
    throw new Error('学科类型不合法')
  }
  if (input.source?.kind !== 'manual') {
    throw new Error('课程来源只能是 manual')
  }
  if (typeof crypto === 'undefined' || typeof crypto.randomUUID !== 'function') {
    throw new Error('当前环境不支持 crypto.randomUUID，无法生成课程 ID')
  }

  const timestamp = now()
  const courseId = crypto.randomUUID()
  const course: CourseRecord = {
    courseId,
    title,
    subjectType: input.subjectType,
    status: 'active',
    source: { kind: 'manual' },
    createdAt: timestamp,
    updatedAt: timestamp,
    theme: {
      courseId,
      presetId: themePresets.editorial.id,
      updatedAt: timestamp,
    },
    progress: emptyProgress(),
  }

  const db = await openDb()
  const tx = db.transaction(COURSES_STORE, 'readwrite')
  await requestToPromise(tx.objectStore(COURSES_STORE).add(course))
  return course
}

/** 局部更新课程；updatedAt 自动刷新。课程不存在时抛错 */
export async function updateCourse(
  courseId: string,
  patch: Partial<Pick<CourseRecord, 'title' | 'subjectType' | 'status' | 'progress' | 'theme'>>,
): Promise<CourseRecord> {
  // 第一步：独立只读事务取出现有记录
  const existing = await getCourse(courseId)
  if (!existing) throw new Error('课程不存在')

  const updated: CourseRecord = {
    ...existing,
    ...patch,
    courseId: existing.courseId,
    createdAt: existing.createdAt,
    updatedAt: now(),
  }

  // 第二步：独立写事务保存
  const db = await openDb()
  const tx = db.transaction(COURSES_STORE, 'readwrite')
  await requestToPromise(tx.objectStore(COURSES_STORE).put(updated))
  return updated
}

/** 归档课程（status -> archived） */
export async function archiveCourse(courseId: string): Promise<CourseRecord> {
  return updateCourse(courseId, { status: 'archived' })
}

/** 恢复课程（status -> active），用于从已归档筛选中恢复 */
export async function restoreCourse(courseId: string): Promise<CourseRecord> {
  return updateCourse(courseId, { status: 'active' })
}

/** 删除课程（仅删 courses 这一条记录，其他 store 尚未建立） */
export async function deleteCourse(courseId: string): Promise<void> {
  const db = await openDb()
  const tx = db.transaction(COURSES_STORE, 'readwrite')
  await requestToPromise(tx.objectStore(COURSES_STORE).delete(courseId))
}

/**
 * 一次性种子写入：仅在 courses store 为空时写入示例课。
 * 返回是否实际写入，避免重复写。
 *
 * 用模块级 in-flight promise 合并并发调用（React StrictMode 会把 effect 执行两次），
 * 避免两次 count 都读到 0 后重复写入同一批种子课。
 */
let seedingPromise: Promise<boolean> | null = null

export function seedCoursesIfEmpty(
  samples: Array<Pick<CourseRecord, 'title' | 'subjectType'>>,
): Promise<boolean> {
  if (!seedingPromise) {
    seedingPromise = doSeedCoursesIfEmpty(samples).finally(() => {
      seedingPromise = null
    })
  }
  return seedingPromise
}

async function doSeedCoursesIfEmpty(
  samples: Array<Pick<CourseRecord, 'title' | 'subjectType'>>,
): Promise<boolean> {
  const db = await openDb()

  // 独立只读事务判断是否为空
  const countTx = db.transaction(COURSES_STORE, 'readonly')
  const count = await requestToPromise(countTx.objectStore(COURSES_STORE).count())
  if (count > 0) return false

  const timestamp = now()
  const courses: CourseRecord[] = samples.map((sample) => {
    const courseId = crypto.randomUUID()
    return {
      courseId,
      title: sample.title,
      subjectType: sample.subjectType,
      status: 'active',
      source: { kind: 'manual' },
      createdAt: timestamp,
      updatedAt: timestamp,
      theme: { courseId, presetId: themePresets.editorial.id, updatedAt: timestamp },
      progress: emptyProgress(),
    }
  })

  // 单个写事务内连续 add，不中途 await，避免事务自动关闭
  const tx = db.transaction(COURSES_STORE, 'readwrite')
  const store = tx.objectStore(COURSES_STORE)
  const requests = courses.map((course) => store.add(course))
  await Promise.all(requests.map((request) => requestToPromise(request)))
  return true
}
