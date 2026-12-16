/**
 * DeepSeek Provider：DeepSeek 提供 OpenAI 兼容端点，因此复用共享实现。
 * 当前无调用入口，不会产生请求或费用。
 */
import type { AICredentialResolver, AIProviderRuntimeConfig } from '../AIProvider'
import { OpenAICompatibleProvider } from './OpenAICompatibleProvider'

export const DEEPSEEK_DEFAULTS = {
  baseUrl: 'https://api.deepseek.com/v1',
  model: 'deepseek-chat',
} as const

export function createDeepSeekProvider(
  config: Partial<AIProviderRuntimeConfig>,
  resolveCredential: AICredentialResolver,
): OpenAICompatibleProvider {
  return new OpenAICompatibleProvider(
    'deepseek',
    'DeepSeek',
    {
      baseUrl: config.baseUrl ?? DEEPSEEK_DEFAULTS.baseUrl,
      model: config.model ?? DEEPSEEK_DEFAULTS.model,
      keyRef: config.keyRef,
      transport: config.transport ?? 'proxy',
      timeoutMs: config.timeoutMs,
    },
    resolveCredential,
  )
}
