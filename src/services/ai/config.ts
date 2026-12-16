/**
 * AI 配置结构与设置页字段预留。
 *
 * 当前阶段只有配置结构，不提供真实密钥输入与调用入口。
 * 未来设置页可直接按 AI_SETTINGS_FIELDS 渲染表单，再写入 GlobalSettings.ai。
 */
import type { AICredentialResolver, AITransport } from './AIProvider'

/** 默认密钥解析器：始终不提供密钥。
 * 这保证当前项目即使误触发调用，也不会携带任何密钥。 */
export const noCredentials: AICredentialResolver = {
  resolve: async () => undefined,
}

export interface AIConfigFieldOption {
  value: string
  label: string
}

export interface AIConfigField {
  key: string
  label: string
  type: 'select' | 'text' | 'password' | 'url' | 'number' | 'action'
  options?: AIConfigFieldOption[]
  placeholder?: string
  description?: string
}

/** 设置页 AI 配置区域字段（服务商/密钥/模型/Base URL/测试连接/默认模型） */
export const AI_SETTINGS_FIELDS: AIConfigField[] = [
  {
    key: 'providerId',
    label: '服务商',
    type: 'select',
    options: [
      { value: 'openai', label: 'OpenAI GPT' },
      { value: 'deepseek', label: 'DeepSeek' },
      { value: 'claude', label: 'Claude（兼容端点）' },
      { value: 'custom', label: '自定义兼容端点' },
    ],
    description: '不强制使用某厂商，可随时切换',
  },
  {
    key: 'model',
    label: '模型名称',
    type: 'text',
    placeholder: '例如 deepseek-chat',
  },
  {
    key: 'baseUrl',
    label: 'API Base URL',
    type: 'url',
    placeholder: 'https://.../v1',
    description: '可选。自建代理或兼容端点时填写',
  },
  {
    key: 'keyRef',
    label: '密钥引用名',
    type: 'text',
    placeholder: '例如 MY_AI_KEY',
    description: '只存引用名，不存密钥明文；真实值由服务端环境或本地安全存储提供',
  },
  {
    key: 'transport',
    label: '调用方式',
    type: 'select',
    options: [
      { value: 'proxy', label: '自有服务端代理（推荐）' },
      { value: 'direct', label: '浏览器直连（自行承担风险）' },
    ],
    description: 'proxy 模式下浏览器不持有密钥',
  },
  {
    key: 'timeoutMs',
    label: '超时（毫秒）',
    type: 'number',
    placeholder: '30000',
  },
  {
    key: 'testConnection',
    label: '测试连接',
    type: 'action',
    description: '调用 AIService.testConnection，仅验证连通性',
  },
  {
    key: 'defaultProviderId',
    label: '设为默认模型',
    type: 'action',
    description: '写入 GlobalSettings.ai，影响后续内容生成与主题生成',
  },
]

/** 传输方式的默认建议：架构预留阶段一律推荐代理模式 */
export const DEFAULT_AI_TRANSPORT: AITransport = 'proxy'
