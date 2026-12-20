/**
 * 本地数据备份：把全部学习数据导出为 JSON 文件，或从备份文件恢复。
 * 全程只操作浏览器 IndexedDB，不上传服务器、不打印任何数据内容。
 */
import { openDb, requestToPromise } from '../../data/localDb/db'

export const BACKUP_FORMAT = 'starstudy-backup'
export const BACKUP_VERSION = 6

/** 与 db.ts 中的 11 个 object store 常量一一对应 */
const STORE_NAMES = ['courses', 'chapters', 'knowledgePoints', 'exercises',
  'attempts', 'mistakes', 'chapterProgress', 'pointProgress', 'assets', 'studySessions', 'words'] as const

type BackupPayload = {
  format: string
  version: number
  exportedAt: string
  stores: Record<string, unknown[]>
}

/** 导出全部 store 的数据并触发浏览器下载 */
export async function exportBackup(): Promise<void> {
  const db = await openDb()
  const stores: Record<string, unknown[]> = {}
  for (const name of STORE_NAMES) {
    const tx = db.transaction(name, 'readonly')
    const rows = await requestToPromise(tx.objectStore(name).getAll())
    stores[name] = rows as unknown[]
  }

  const exportedAt = new Date().toISOString()
  const payload: BackupPayload = {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt,
    stores,
  }
  const text = JSON.stringify(payload)
  const blob = new Blob([text], { type: 'application/json' })
  const url = URL.createObjectURL(blob)

  const d = exportedAt.slice(0, 10).replace(/-/g, '')
  const hm = exportedAt.slice(11, 16).replace(':', '')
  const link = document.createElement('a')
  link.href = url
  link.download = `starstudy-backup-${d}-${hm}.json`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

/** 从备份文件恢复：清空当前全部 store 后写入备份内容 */
export async function importBackup(file: File): Promise<{ courses: number }> {
  let parsed: unknown
  try {
    parsed = JSON.parse(await file.text())
  } catch {
    throw new Error('备份文件不是合法的 JSON')
  }

  if (!isRecord(parsed)) {
    throw new Error('这不是 StarStudy 的备份文件')
  }
  if (parsed.format !== BACKUP_FORMAT) {
    throw new Error('这不是 StarStudy 的备份文件')
  }
  if (typeof parsed.version !== 'number' || parsed.version > BACKUP_VERSION) {
    throw new Error('备份文件版本太新，请先更新应用再导入')
  }

  const rawStores = isRecord(parsed.stores) ? parsed.stores : {}
  const stores: Record<string, unknown[]> = {}
  for (const name of STORE_NAMES) {
    const value = rawStores[name]
    stores[name] = Array.isArray(value) ? value : []
  }

  const db = await openDb()
  for (const name of STORE_NAMES) {
    const clearTx = db.transaction(name, 'readwrite')
    await requestToPromise(clearTx.objectStore(name).clear())
    const rows = stores[name]
    if (rows.length > 0) {
      const writeTx = db.transaction(name, 'readwrite')
      const store = writeTx.objectStore(name)
      await Promise.all(rows.map((row) => requestToPromise(store.put(row))))
    }
  }

  return { courses: stores.courses.length }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
