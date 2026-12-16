/**
 * AI 服务层统一出口。
 *
 * 当前项目没有任何调用入口：本目录只提供接口、Schema、Prompt 与 Provider 骨架，
 * 不会自动实例化、不会发起请求、不产生任何 API 费用。
 */
export * from './AIProvider'
export * from './config'
export * from './AIService'
export * from './schemas'
export * from './prompts'

import { AIError, type AICredentialResolver, type AIProvider, type AIProviderId, type AIProviderRuntimeConfig } from './AIProvider'
import { noCredentials } from './config'
import { createCustomProvider } from './providers/CustomProvider'
import { createDeepSeekProvider } from './providers/DeepSeekProvider'
import { createOpenAIProvider } from './providers/OpenAIProvider'
import { AIService, type AIServiceOptions } from './AIService'

export { createOpenAIProvider, createDeepSeekProvider, createCustomProvider }
export { OpenAICompatibleProvider } from './providers/OpenAICompatibleProvider'

/**
 * Provider 工厂：新增模型时只需在此加一个分支并实现 AIProvider，
 * Schema、Prompt、AIService 与业务组件都不需要改动。
 */
export function createProvider(
  id: AIProviderId | string,
  config: Partial<AIProviderRuntimeConfig> = {},
  resolver: AICredentialResolver = noCredentials,
): AIProvider {
  switch (id) {
    case 'openai':
      return createOpenAIProvider(config, resolver)
    case 'deepseek':
      return createDeepSeekProvider(config, resolver)
    case 'claude':
      // Claude 官方兼容端点或第三方兼容网关；原生 Anthropic 协议需后续单独实现。
      if (!config.baseUrl || !config.model) {
        throw new AIError('server', 'Claude 兼容端点需要配置 baseUrl 与 model')
      }
      return createCustomProvider({ ...config, baseUrl: config.baseUrl, model: config.model }, resolver)
    case 'custom':
      if (!config.baseUrl || !config.model) {
        throw new AIError('server', '自定义端点需要配置 baseUrl 与 model')
      }
      return createCustomProvider({ ...config, baseUrl: config.baseUrl, model: config.model }, resolver)
    default:
      if (!config.baseUrl || !config.model) {
        throw new AIError('unsupported_capability', `未知 Provider：${id}，请提供 baseUrl 与 model`)
      }
      return createCustomProvider({ ...config, baseUrl: config.baseUrl, model: config.model }, resolver)
  }
}

/** 创建门面实例；调用方显式注册 Provider 后才会具备调用能力 */
export function createAIService(options: AIServiceOptions = {}): AIService {
  return new AIService(options)
}
