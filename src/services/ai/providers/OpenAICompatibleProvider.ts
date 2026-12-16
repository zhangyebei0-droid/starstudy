/**
 * OpenAI 兼容协议的共享实现。
 *
 * OpenAI / DeepSeek / 多数自建端点都使用 /chat/completions 形态，
 * 因此把协议映射写在这里，具体厂商 Provider 只提供标识、默认地址和模型预设。
 *
 * 安全说明：
 * - 本文件只描述如何构造请求，当前项目没有任何调用入口，不会发起请求或产生费用。
 * - 密钥不从源码读取，而是通过 AICredentialResolver 按 keyRef 在运行时解析。
 * - proxy 模式下解析结果为 undefined，请求不带 Authorization，密钥留在用户服务端。
 */
import {
  AIError,
  type AIErrorCode,
  type AIProvider,
  type AIProviderId,
  type AICredentialResolver,
  type AIProviderRuntimeConfig,
  type AIRequest,
  type AIResponse,
  type ProviderCapabilities,
  type RequestOptions,
} from '../AIProvider'

const DEFAULT_CAPABILITIES: ProviderCapabilities = {
  text: true,
  structuredJson: true,
  imageInput: false,
  fileInput: false,
  streaming: false,
}

function statusToError(status: number, providerId: string): AIError {
  const map: Record<number, { code: AIErrorCode; retryable: boolean; message: string }> = {
    401: { code: 'auth', retryable: false, message: '认证失败：请检查密钥配置' },
    403: { code: 'auth', retryable: false, message: '无权限访问该模型或服务' },
    404: { code: 'server', retryable: false, message: '接口地址或模型名称不存在' },
    429: { code: 'rate_limit', retryable: true, message: '请求过于频繁，稍后重试' },
  }
  const hit = map[status]
  if (hit) return new AIError(hit.code, hit.message, providerId, hit.retryable)
  const retryable = status >= 500
  return new AIError(
    'server',
    `服务端返回 ${status}`,
    providerId,
    retryable,
  )
}

/** 从可能带 markdown 代码块的文本中提取 JSON */
export function extractJson(text: string): unknown {
  const trimmed = text.trim()
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i)
  const candidate = fenced ? fenced[1].trim() : trimmed
  try {
    return JSON.parse(candidate) as unknown
  } catch {
    throw new AIError('invalid_json', '模型返回内容不是合法 JSON', undefined, true)
  }
}

export class OpenAICompatibleProvider implements AIProvider {
  readonly id: AIProviderId | string
  readonly label: string
  readonly capabilities: ProviderCapabilities
  protected readonly config: AIProviderRuntimeConfig
  protected readonly resolveCredential: AICredentialResolver

  constructor(
    id: AIProviderId | string,
    label: string,
    config: AIProviderRuntimeConfig,
    resolveCredential: AICredentialResolver,
    capabilities: ProviderCapabilities = DEFAULT_CAPABILITIES,
  ) {
    this.id = id
    this.label = label
    this.config = config
    this.resolveCredential = resolveCredential
    this.capabilities = capabilities
  }

  async chat(request: AIRequest, options: RequestOptions = {}): Promise<AIResponse> {
    if (!this.capabilities.text) {
      throw new AIError('unsupported_capability', '当前 Provider 不支持文本请求', this.id)
    }
    if (request.images?.length && !this.capabilities.imageInput) {
      throw new AIError('unsupported_capability', '当前 Provider 不支持图片输入', this.id)
    }

    const baseUrl = (this.config.baseUrl ?? '').replace(/\/+$/, '')
    if (!baseUrl) {
      throw new AIError('server', '未配置 API Base URL', this.id)
    }

    const keyRef = this.config.keyRef
    const token = keyRef ? await this.resolveCredential.resolve(keyRef) : undefined

    const messages: Array<{ role: string; content: string }> = []
    if (request.system) messages.push({ role: 'system', content: request.system })
    messages.push({ role: 'user', content: request.prompt })

    const body: Record<string, unknown> = {
      model: this.config.model,
      messages,
      temperature: request.temperature ?? 0.4,
    }
    if (request.maxTokens !== undefined) body.max_tokens = request.maxTokens
    if (request.jsonMode) body.response_format = { type: 'json_object' }

    const controller = new AbortController()
    const timeoutMs = options.timeoutMs ?? this.config.timeoutMs ?? 30000
    const timer = window.setTimeout(() => controller.abort(), timeoutMs)
    const onAbort = () => controller.abort()
    options.signal?.addEventListener('abort', onAbort)

    try {
      const response = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      })

      if (!response.ok) {
        throw statusToError(response.status, String(this.id))
      }

      const payload = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>
        model?: string
        usage?: { prompt_tokens?: number; completion_tokens?: number }
      }
      const content = payload.choices?.[0]?.message?.content
      if (typeof content !== 'string') {
        throw new AIError('server', '响应中缺少文本内容', this.id, true)
      }

      return {
        text: content,
        model: payload.model,
        usage: {
          promptTokens: payload.usage?.prompt_tokens,
          completionTokens: payload.usage?.completion_tokens,
        },
      }
    } catch (error) {
      if (error instanceof AIError) throw error
      if (controller.signal.aborted && !options.signal?.aborted) {
        throw new AIError('timeout', `请求超时（${timeoutMs}ms）`, this.id, true)
      }
      if (options.signal?.aborted) {
        throw new AIError('aborted', '请求已取消', this.id)
      }
      throw new AIError('network', '网络连接失败', this.id, true)
    } finally {
      window.clearTimeout(timer)
      options.signal?.removeEventListener('abort', onAbort)
    }
  }

  async structured<T = unknown>(request: AIRequest, options?: RequestOptions): Promise<T> {
    if (!this.capabilities.structuredJson) {
      throw new AIError('unsupported_capability', '当前 Provider 不支持结构化 JSON 输出', this.id)
    }
    const response = await this.chat({ ...request, jsonMode: true }, options)
    const value = extractJson(response.text)
    return value as T
  }
}
