/**
 * AIService：业务门面（架构预留）
 *
 * 职责：
 * - 管理 Provider 注册表与默认 Provider
 * - 对模型输出做 Schema 校验，失败时按错误类型重试
 * - 提供四个互相独立的业务方法：学习内容生成 / 个性化主题生成 / 单词查询 / 课文提取单词
 * - 提供测试连接，供未来设置页使用
 *
 * 当前项目没有任何地方实例化或调用本类，因此不会产生请求或费用。
 */
import {
  AIError,
  type AIProvider,
  type AIProviderId,
  type AIRequest,
  type RequestOptions,
} from './AIProvider'
import { prompts, type CoursePromptInput, type ThemePromptInput, type WordExtractionPromptInput, type WordLookupPromptInput } from './prompts'
import { schemaValidators, type CourseSchema, type ThemeSchema, type Validator, type WordExtractionSchema, type WordLookupSchema } from './schemas'

export interface AIServiceOptions {
  /** 默认 Provider 标识 */
  defaultProviderId?: string
  /** 校验失败 / 可重试错误时的最大尝试次数 */
  maxAttempts?: number
  retryDelayMs?: number
  timeoutMs?: number
}

export interface ConnectionTestResult {
  ok: boolean
  message: string
  providerId?: string
  model?: string
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

function isRetryable(error: unknown): boolean {
  return error instanceof AIError && error.retryable
}

export class AIService {
  private readonly registry = new Map<string, AIProvider>()
  private defaultProviderId: string | undefined
  private readonly maxAttempts: number
  private readonly retryDelayMs: number
  private readonly timeoutMs?: number

  constructor(options: AIServiceOptions = {}) {
    this.defaultProviderId = options.defaultProviderId
    this.maxAttempts = Math.max(1, options.maxAttempts ?? 2)
    this.retryDelayMs = options.retryDelayMs ?? 400
    this.timeoutMs = options.timeoutMs
  }

  register(provider: AIProvider): void {
    this.registry.set(String(provider.id), provider)
    if (!this.defaultProviderId) this.defaultProviderId = String(provider.id)
  }

  setDefault(providerId: AIProviderId | string): void {
    if (!this.registry.has(String(providerId))) {
      throw new AIError('unsupported_capability', `未注册的 Provider：${providerId}`)
    }
    this.defaultProviderId = String(providerId)
  }

  getProvider(providerId?: AIProviderId | string): AIProvider {
    const id = String(providerId ?? this.defaultProviderId ?? '')
    const provider = this.registry.get(id)
    if (!provider) throw new AIError('unsupported_capability', '尚未配置 AI Provider')
    return provider
  }

  /** 供设置页「测试连接」使用；当前无调用入口 */
  async testConnection(providerId?: AIProviderId | string): Promise<ConnectionTestResult> {
    const provider = this.getProvider(providerId)
    try {
      const response = await provider.chat(
        { system: 'Reply with OK.', prompt: 'Ping', maxTokens: 16 },
        { timeoutMs: this.timeoutMs },
      )
      return { ok: true, message: '连接成功', providerId: String(provider.id), model: response.model }
    } catch (error) {
      const message = error instanceof Error ? error.message : '未知错误'
      return { ok: false, message, providerId: String(provider.id) }
    }
  }

  /**
   * 学习内容生成：只产出 CourseSchema，不读取任何主题字段。
   * 要求 Provider 具备 structuredJson 能力。
   */
  async generateCourseContent(
    input: CoursePromptInput,
    providerId?: AIProviderId | string,
  ): Promise<CourseSchema> {
    return this.runStructured(
      {
        system: prompts.course.system,
        prompt: prompts.course.buildUserPrompt(input),
      },
      schemaValidators.course,
      providerId,
    )
  }

  /**
   * 主题生成：只产出 ThemeSchema，不读取任何课程内容。
   * 与 generateCourseContent 使用不同 prompt / schema，换主题不会重算知识内容。
   */
  async generateTheme(
    input: ThemePromptInput,
    providerId?: AIProviderId | string,
  ): Promise<ThemeSchema> {
    return this.runStructured(
      {
        system: prompts.theme.system,
        prompt: prompts.theme.buildUserPrompt(input),
      },
      schemaValidators.theme,
      providerId,
    )
  }

  /**
   * 单词查询：只产出 WordLookupSchema，不读取任何课程或主题字段。
   * 与 generateCourseContent 使用不同 prompt / schema，互不干扰。
   */
  async lookupWord(
    input: WordLookupPromptInput,
    providerId?: AIProviderId | string,
  ): Promise<WordLookupSchema> {
    return this.runStructured(
      {
        system: prompts.wordLookup.system,
        prompt: prompts.wordLookup.buildUserPrompt(input),
      },
      schemaValidators.wordLookup,
      providerId,
    )
  }

  /**
   * 从一段课文里提取生词。
   * 与 lookupWord 使用同一条 runStructured 链路，
   * 只是 prompt / schema 不同，互不干扰。
   */
  async extractWords(
    input: WordExtractionPromptInput,
    providerId?: AIProviderId | string,
  ): Promise<WordExtractionSchema> {
    return this.runStructured(
      {
        system: prompts.wordExtraction.system,
        prompt: prompts.wordExtraction.buildUserPrompt(input),
      },
      schemaValidators.wordExtraction,
      providerId,
    )
  }

  private async runStructured<T>(
    request: AIRequest,
    validator: Validator<T>,
    providerId?: AIProviderId | string,
    options?: RequestOptions,
  ): Promise<T> {
    const provider = this.getProvider(providerId)
    let lastError: unknown

    for (let attempt = 1; attempt <= this.maxAttempts; attempt += 1) {
      try {
        const raw = await provider.structured<unknown>(
          { ...request, jsonMode: true },
          { ...options, timeoutMs: options?.timeoutMs ?? this.timeoutMs },
        )
        const result = validator(raw)
        if (!result.ok || result.value === undefined) {
          const detail = result.errors.join('；')
          throw new AIError('schema_mismatch', `输出格式不符合 Schema：${detail}`, String(provider.id), true)
        }
        return result.value
      } catch (error) {
        lastError = error
        if (!isRetryable(error) || attempt === this.maxAttempts) break
        await delay(this.retryDelayMs * attempt)
      }
    }

    throw lastError instanceof Error
      ? lastError
      : new AIError('unknown', 'AI 请求失败', String(this.getProvider(providerId).id))
  }
}
