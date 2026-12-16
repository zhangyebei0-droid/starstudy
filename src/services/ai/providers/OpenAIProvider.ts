/**
 * OpenAI Provider：复用 OpenAI 兼容协议实现，只提供默认预设。
 * 当前无调用入口，不会产生请求或费用。
 */
import type { AICredentialResolver, AIProviderRuntimeConfig } from '../AIProvider'
import { OpenAICompatibleProvider } from './OpenAICompatibleProvider'

export const OPENAI_DEFAULTS = {
  baseUrl: 'https://api.openai.com/v1',
  model: 'gpt-4o-mini',
} as const

export function createOpenAIProvider(
  config: Partial<AIProviderRuntimeConfig>,
  resolveCredential: AICredentialResolver,
): OpenAICompatibleProvider {
  return new OpenAICompatibleProvider(
    'openai',
    'OpenAI GPT',
    {
      baseUrl: config.baseUrl ?? OPENAI_DEFAULTS.baseUrl,
      model: config.model ?? OPENAI_DEFAULTS.model,
      keyRef: config.keyRef,
      transport: config.transport ?? 'proxy',
      timeoutMs: config.timeoutMs,
    },
    resolveCredential,
  )
}
