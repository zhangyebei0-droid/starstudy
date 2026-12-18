/**
 * 会话密钥：只存在当前浏览器会话的内存变量里，刷新页面即丢失。
 *
 * 安全约定：
 * - 不碰 localStorage、不碰 IndexedDB、不写任何文件。
 * - 页面卸载 / 刷新后模块重新加载，sessionKey 回到 undefined。
 * - proxy 模式下浏览器本就不持有密钥，这里保持 undefined 即可。
 */
import type { AICredentialResolver } from './AIProvider'

let sessionKey: string | undefined = undefined

/** 设置（或清空）本次会话的密钥；空字符串按清空处理 */
export function setSessionKey(key: string | undefined): void {
  sessionKey = key ? key : undefined
}

/** 供 Provider 在运行时取密钥的解析器 */
export function createSessionResolver(): AICredentialResolver {
  return {
    resolve: async () => sessionKey,
  }
}

/** 当前会话是否已经输入了非空密钥 */
export function hasSessionKey(): boolean {
  return typeof sessionKey === 'string' && sessionKey.length > 0
}
