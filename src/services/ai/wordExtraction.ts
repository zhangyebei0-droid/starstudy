/**
 * 课文提取单词：buildAIService + 调 AIService.extractWords 的小包装。
 * 只提取、只返回结果，不写数据库；入库由调用方在用户确认后做。
 * 密钥只走会话内存；本模块不显示、不记录密钥。
 */
import { buildAIService } from './settings'
import type { WordExtractionSchema } from './schemas/types'

/** 从一段课文里提取生词，最多 10 个 */
export async function extractWords(text: string): Promise<WordExtractionSchema> {
  const service = buildAIService()
  return service.extractWords({ text: text.trim() })
}
