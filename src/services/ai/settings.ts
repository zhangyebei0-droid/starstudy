/**
 * AI 配置持久化（仅配置字段，不含密钥）。
 *
 * 密钥永远不写入 localStorage / IndexedDB / 文件：
 * - 本文件只保存服务商、模型、Base URL、调用方式四个字段。
 * - 密钥由 credentials.ts 以模块级内存变量保存，刷新页面即丢失。
 */
import { createProvider, createAIService } from './index'
import type { AIService } from './AIService'
import { createSessionResolver } from './credentials'

export const AI_SETTINGS_KEY = 'starstudy.aiSettings.v1'

export interface AISettingsForm {
  providerId: 'openai' | 'deepseek' | 'claude' | 'custom'
  model: string
  baseUrl: string
  transport: 'proxy' | 'direct'
}

const DEFAULT_SETTINGS: AISettingsForm = {
  providerId: 'deepseek',
  model: 'deepseek-chat',
  baseUrl: 'https://api.deepseek.com/v1',
  transport: 'direct',
}

/** 从 localStorage 读取配置；缺失或解析失败一律回退默认值，不抛错 */
export function loadAISettings(): AISettingsForm {
  try {
    const raw = localStorage.getItem(AI_SETTINGS_KEY)
    if (!raw) return { ...DEFAULT_SETTINGS }
    const parsed = JSON.parse(raw) as Partial<AISettingsForm>
    return {
      providerId: parsed.providerId ?? DEFAULT_SETTINGS.providerId,
      model: parsed.model ?? DEFAULT_SETTINGS.model,
      baseUrl: parsed.baseUrl ?? DEFAULT_SETTINGS.baseUrl,
      transport: parsed.transport ?? DEFAULT_SETTINGS.transport,
    }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

/** 保存配置；只保存这 4 个字段，绝不保存密钥 */
export function saveAISettings(settings: AISettingsForm): void {
  const safe: AISettingsForm = {
    providerId: settings.providerId,
    model: settings.model,
    baseUrl: settings.baseUrl,
    transport: settings.transport,
  }
  localStorage.setItem(AI_SETTINGS_KEY, JSON.stringify(safe))
}

/** 用当前配置与会话密钥构造一个可直接调用的 AIService 实例 */
export function buildAIService(): AIService {
  const settings = loadAISettings()
  const service = createAIService()
  // Provider 仅在 config 带 keyRef 时才调用 resolver。
  // direct 模式：用占位引用名触发 resolver，由它从会话内存返回真正的密钥；
  // proxy 模式：不设 keyRef，请求不带 Authorization，密钥留在用户自己的代理上。
  // 占位引用名不是密钥本身，不会写入任何配置或存储。
  const keyRef = settings.transport === 'direct' ? 'session' : undefined
  const provider = createProvider(
    settings.providerId,
    {
      baseUrl: settings.baseUrl,
      model: settings.model,
      transport: settings.transport,
      keyRef,
    },
    createSessionResolver(),
  )
  service.register(provider)
  return service
}
