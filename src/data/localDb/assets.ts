/**
 * 课程图片资源数据层。
 * 图片只存本地 IndexedDB 的 assets 表，不上传服务器。
 *
 * 注意：IndexedDB 事务会在事件循环让出后自动关闭，因此删除时每行单独开写事务，
 * 不在同一事务里 await 之后继续复用。
 */
import { openDb, requestToPromise } from './db'
import { ASSETS_STORE } from './db'
import type { CourseAsset } from '../../types/domain'

/** 列出某门课的全部资源，按 createdAt 从早到晚排序 */
export async function listAssetsByCourse(courseId: string): Promise<CourseAsset[]> {
  const db = await openDb()
  const tx = db.transaction(ASSETS_STORE, 'readonly')
  const assets = await requestToPromise(
    tx.objectStore(ASSETS_STORE).index('courseId').getAll(IDBKeyRange.only(courseId)) as IDBRequest<
      CourseAsset[]
    >,
  )
  return assets.sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

/** 取某门课最新的封面；一门课同时最多只有 1 张 cover */
export async function getCoverAsset(courseId: string): Promise<CourseAsset | undefined> {
  const db = await openDb()
  const tx = db.transaction(ASSETS_STORE, 'readonly')
  const assets = await requestToPromise(
    tx.objectStore(ASSETS_STORE).index('courseId').getAll(IDBKeyRange.only(courseId)) as IDBRequest<
      CourseAsset[]
    >,
  )
  return assets
    .filter((asset) => asset.kind === 'cover')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
}

/** 删除某门课的全部资源；每个 key 单独开一个写事务 */
export async function deleteAssetsByCourse(courseId: string): Promise<void> {
  const db = await openDb()
  const readTx = db.transaction(ASSETS_STORE, 'readonly')
  const keys = await requestToPromise(
    readTx.objectStore(ASSETS_STORE).index('courseId').getAllKeys(IDBKeyRange.only(courseId)),
  )
  for (const key of keys) {
    const writeDb = await openDb()
    const writeTx = writeDb.transaction(ASSETS_STORE, 'readwrite')
    await requestToPromise(writeTx.objectStore(ASSETS_STORE).delete(key))
  }
}

/** 保存封面：先删掉这门课以前的 cover，再写入新的一张，返回新建行 */
export async function saveCoverAsset(input: {
  courseId: string
  dataUrl: string
  mimeType: string
  width: number
  height: number
}): Promise<CourseAsset> {
  // a. 先删旧的 cover，每行单独写事务
  const readDb = await openDb()
  const readTx = readDb.transaction(ASSETS_STORE, 'readonly')
  const existing = await requestToPromise(
    readTx.objectStore(ASSETS_STORE).index('courseId').getAll(IDBKeyRange.only(input.courseId)) as IDBRequest<
      CourseAsset[]
    >,
  )
  const oldCovers = existing.filter((asset) => asset.kind === 'cover')
  for (const cover of oldCovers) {
    const writeDb = await openDb()
    const writeTx = writeDb.transaction(ASSETS_STORE, 'readwrite')
    await requestToPromise(writeTx.objectStore(ASSETS_STORE).delete(cover.assetId))
  }

  // b. 新建一行
  const asset: CourseAsset = {
    assetId: crypto.randomUUID(),
    courseId: input.courseId,
    kind: 'cover',
    dataUrl: input.dataUrl,
    mimeType: input.mimeType,
    width: input.width,
    height: input.height,
    createdAt: new Date().toISOString(),
  }
  const addDb = await openDb()
  const addTx = addDb.transaction(ASSETS_STORE, 'readwrite')
  await requestToPromise(addTx.objectStore(ASSETS_STORE).add(asset))

  // c. 返回新建行
  return asset
}
