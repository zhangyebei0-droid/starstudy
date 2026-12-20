/**
 * 单词 AI 查询：buildAIService + 调 AIService.lookupWord 的小包装。
 * 只查词、只返回结果，不写数据库；入库由调用方在用户确认后做。
 * 密钥只走会话内存；本模块不显示、不记录密钥。
 */
import { buildAIService } from './settings'
import type { WordLookupSchema } from './schemas/types'

/** 查 1 个英语单词，返回音标、词性、中文释义、例句和例句翻译 */
export async function lookupWord(word: string): Promise<WordLookupSchema> {
  const service = buildAIService()
  return service.lookupWord({ word: word.trim() })
}
