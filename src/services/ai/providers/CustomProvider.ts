/**
 * 自定义 / 兼容端点 Provider。
 *
 * 用于：用户自建代理、Ollama/OpenRouter 等兼容 OpenAI 协议的服务，
 * 以及 Claude 等提供兼容端点的服务（原生 Anthropic 协议需后续单独实现）。
 * baseUrl 与 model 必须由用户配置，不预设任何厂商地址。
 * 当前无调用入口，不会产生请求或费用。
 */
import type { AICredentialResolver, AIProviderRuntimeConfig } from '../AIProvider'
import { OpenAICompatibleProvider } from './OpenAICompatibleProvider'

export function createCustomProvider(
  config: Partial<AIProviderRuntimeConfig> & { baseUrl: string; model: string },
  resolveCredential: AICredentialResolver,
): OpenAICompatibleProvider {
  return new OpenAICompatibleProvider(
    'custom',
    '自定义兼容端点',
    {
      baseUrl: config.baseUrl,
      model: config.model,
      keyRef: config.keyRef,
      transport: config.transport ?? 'proxy',
      timeoutMs: config.timeoutMs,
    },
    resolveCredential,
  )
}
