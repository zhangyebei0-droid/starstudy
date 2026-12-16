/**
 * AI Provider 统一接口（架构预留）
 *
 * 设计目标：
 * - StarStudy 不绑定任何一家模型服务商；所有模型通过本接口接入。
 * - 能力可探测：不同模型支持的输入/输出不同，调用方必须先查 capabilities。
 * - 统一错误、超时与请求状态，避免每个 Provider 各写一套。
 * - 本目录只定义结构与协议映射，当前项目没有调用入口，不会发起请求或产生费用。
 */

/** 内置 Provider 标识；custom 可承接任意兼容 OpenAI 协议的端点 */
export type AIProviderId = 'openai' | 'deepseek' | 'claude' | 'custom'

/**
 * 调用传输方式，定义在数据层并在此重新导出，避免数据层反向依赖服务层。
 * - proxy：经用户自部署的服务端代理，密钥只存在服务端（推荐）
 * - direct：浏览器直连模型服务，用户需显式选择并自行承担密钥暴露风险
 */
export type { AITransport } from '../../types/domain'
import type { AITransport } from '../../types/domain'

/** 模型能力声明。禁止假设所有模型都支持相同能力。 */
export interface ProviderCapabilities {
  text: boolean
  structuredJson: boolean
  imageInput: boolean
  fileInput: boolean
  streaming: boolean
}

/** 图片输入（未来能力，当前仅预留类型） */
export interface AIImageInput {
  dataUrl?: string
  url?: string
  mimeType?: string
}

/** 统一请求体 */
export interface AIRequest {
  system?: string
  prompt: string
  /** 要求模型返回 JSON；由 Provider 映射到具体协议的 json_mode / response_format */
  jsonMode?: boolean
  temperature?: number
  maxTokens?: number
  /** 仅当 capabilities.imageInput 为 true 时可用 */
  images?: AIImageInput[]
}

/** 统一响应体 */
export interface AIResponse {
  text: string
  /** jsonMode 时由 Provider 解析出的对象，供 AIService 做 schema 校验 */
  json?: unknown
  model?: string
  usage?: {
    promptTokens?: number
    completionTokens?: number
  }
}

/** 超时、取消与状态追踪 */
export interface RequestOptions {
  timeoutMs?: number
  signal?: AbortSignal
}

export type AIRequestStatus = 'idle' | 'loading' | 'success' | 'error'

/** 统一错误码 */
export type AIErrorCode =
  | 'auth'
  | 'rate_limit'
  | 'timeout'
  | 'network'
  | 'invalid_json'
  | 'schema_mismatch'
  | 'unsupported_capability'
  | 'aborted'
  | 'server'
  | 'unknown'

/** 统一错误类型；retryable 决定是否由 AIService 自动重试 */
export class AIError extends Error {
  readonly code: AIErrorCode
  readonly providerId?: string
  readonly retryable: boolean

  constructor(code: AIErrorCode, message: string, providerId?: string, retryable = false) {
    super(message)
    this.name = 'AIError'
    this.code = code
    this.providerId = providerId
    this.retryable = retryable
  }
}

/**
 * Provider 运行时配置。
 * 注意：这里不含密钥明文；密钥由 AICredentialResolver 在运行时按 keyRef 解析。
 */
export interface AIProviderRuntimeConfig {
  baseUrl?: string
  model: string
  keyRef?: string
  transport: AITransport
  timeoutMs?: number
}

/**
 * 密钥解析器。
 * - proxy 模式：代理持有密钥，浏览器端解析器返回 undefined，请求不带 Authorization。
 * - direct 模式：由未来的本地安全存储实现；当前默认实现始终返回 undefined。
 */
export interface AICredentialResolver {
  resolve(keyRef: string): Promise<string | undefined>
}

/** 所有 Provider 必须实现的统一接口 */
export interface AIProvider {
  readonly id: AIProviderId | string
  readonly label: string
  readonly capabilities: ProviderCapabilities

  /** 纯文本请求 */
  chat(request: AIRequest, options?: RequestOptions): Promise<AIResponse>

  /** 结构化 JSON 请求：Provider 负责取回并解析 JSON，AIService 负责 schema 校验 */
  structured<T = unknown>(request: AIRequest, options?: RequestOptions): Promise<T>

  /** 图片输入能力：未提供该方法的 Provider 视为不支持 */
  chatWithImages?(request: AIRequest, options?: RequestOptions): Promise<AIResponse>
}
