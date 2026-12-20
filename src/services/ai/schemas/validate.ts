/**
 * 轻量 Schema 校验器（零依赖）
 *
 * 不引入 zod 等校验库：当前只是架构预留，避免为未启用的能力增加依赖。
 * 这里提供最小但真实的字段/类型校验；后续如需更严格的约束可替换实现，
 * 但 AIService 只依赖 Validator<T> 接口，不受影响。
 */
import type {
  ChapterSchema,
  CourseSchema,
  FormulaSchema,
  KnowledgeCardSchema,
  QuizSchema,
  StudyPlanSchema,
  ThemeSchema,
  WordExtractionSchema,
  WordLookupSchema,
} from './types'

export interface ValidationResult<T> {
  ok: boolean
  errors: string[]
  value?: T
}

export type Validator<T> = (input: unknown) => ValidationResult<T>

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function fail<T>(errors: string[]): ValidationResult<T> {
  return { ok: false, errors }
}

function requiredString(
  obj: Record<string, unknown>,
  key: string,
  path: string,
  errors: string[],
): string | undefined {
  const value = obj[key]
  if (typeof value !== 'string' || value.trim() === '') {
    errors.push(`${path}.${key} 必须是非空字符串`)
    return undefined
  }
  return value
}

function optionalString(
  obj: Record<string, unknown>,
  key: string,
  errors: string[],
): void {
  const value = obj[key]
  if (value !== undefined && typeof value !== 'string') {
    errors.push(`${key} 必须是字符串`)
  }
}

function requiredNumber(
  obj: Record<string, unknown>,
  key: string,
  path: string,
  errors: string[],
): number | undefined {
  const value = obj[key]
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    errors.push(`${path}.${key} 必须是数字`)
    return undefined
  }
  return value
}

const CONTENT_BLOCK_TYPES = new Set([
  'paragraph', 'heading', 'list', 'formula', 'callout', 'image', 'table',
])
const KNOWLEDGE_TYPES = new Set([
  'concept', 'vocabulary', 'formula', 'calculation', 'case', 'procedure', 'comparison',
])
const EXERCISE_KINDS = new Set([
  'choice', 'fillBlank', 'shortAnswer', 'calculation', 'caseAnalysis',
])
const SUBJECT_TYPES = new Set(['language', 'exam', 'professional', 'science', 'custom'])

function validateOneOf(
  obj: Record<string, unknown>,
  key: string,
  allowed: Set<string>,
  path: string,
  errors: string[],
): string | undefined {
  const value = obj[key]
  if (typeof value !== 'string' || !allowed.has(value)) {
    errors.push(`${path}.${key} 必须是以下值之一：${[...allowed].join(' / ')}`)
    return undefined
  }
  return value
}

/** 校验统一内容块；渲染层只接受通过校验的 blocks */
export function validateContentBlocks(value: unknown, path = 'blocks', errors: string[] = []): boolean {
  if (!Array.isArray(value)) {
    errors.push(`${path} 必须是数组`)
    return false
  }
  value.forEach((block, index) => {
    const blockPath = `${path}[${index}]`
    if (!isRecord(block)) {
      errors.push(`${blockPath} 必须是对象`)
      return
    }
    if (!CONTENT_BLOCK_TYPES.has(String(block.type))) {
      errors.push(`${blockPath}.type 不是合法内容块类型`)
      return
    }
    switch (block.type) {
      case 'paragraph':
      case 'heading':
        if (typeof block.text !== 'string') errors.push(`${blockPath}.text 必须是字符串`)
        break
      case 'list':
        if (!Array.isArray(block.items)) errors.push(`${blockPath}.items 必须是数组`)
        break
      case 'formula':
        if (typeof block.latex !== 'string') errors.push(`${blockPath}.latex 必须是字符串`)
        break
      case 'callout':
        if (typeof block.text !== 'string') errors.push(`${blockPath}.text 必须是字符串`)
        break
      case 'image':
        if (typeof block.assetRef !== 'string') errors.push(`${blockPath}.assetRef 必须是字符串`)
        break
      case 'table':
        if (!Array.isArray(block.headers) || !Array.isArray(block.rows)) {
          errors.push(`${blockPath} 的 headers / rows 必须是数组`)
        }
        break
    }
  })
  return errors.length === 0
}

export const validateKnowledgeCardSchema: Validator<KnowledgeCardSchema> = (input) => {
  const errors: string[] = []
  if (!isRecord(input)) return fail(errors.concat('知识卡片必须是对象'))
  requiredString(input, 'title', 'card', errors)
  validateOneOf(input, 'type', KNOWLEDGE_TYPES, 'card', errors)
  validateContentBlocks(input.blocks, 'card.blocks', errors)
  if (input.tags !== undefined) {
    if (!Array.isArray(input.tags)) errors.push('card.tags 必须是数组')
    else input.tags.forEach((tag, index) => {
      if (typeof tag !== 'string') errors.push(`card.tags[${index}] 必须是字符串`)
    })
  }
  return errors.length ? fail(errors) : { ok: true, errors: [], value: input as unknown as KnowledgeCardSchema }
}

export const validateQuizSchema: Validator<QuizSchema> = (input) => {
  const errors: string[] = []
  if (!isRecord(input)) return fail(errors.concat('练习题必须是对象'))
  validateOneOf(input, 'kind', EXERCISE_KINDS, 'quiz', errors)
  validateContentBlocks(input.prompt, 'quiz.prompt', errors)
  requiredString(input, 'answer', 'quiz', errors)
  if (input.explanation !== undefined) validateContentBlocks(input.explanation, 'quiz.explanation', errors)
  return errors.length ? fail(errors) : { ok: true, errors: [], value: input as unknown as QuizSchema }
}

export const validateChapterSchema: Validator<ChapterSchema> = (input) => {
  const errors: string[] = []
  if (!isRecord(input)) return fail(errors.concat('章节必须是对象'))
  requiredString(input, 'title', 'chapter', errors)
  requiredNumber(input, 'order', 'chapter', errors)
  optionalString(input, 'summary', errors)
  if (!Array.isArray(input.knowledgeCards)) {
    errors.push('chapter.knowledgeCards 必须是数组')
  } else {
    input.knowledgeCards.forEach((card, index) => {
      const result = validateKnowledgeCardSchema(card)
      errors.push(...result.errors.map((message) => `chapter.knowledgeCards[${index}].${message}`))
    })
  }
  if (input.quizzes !== undefined) {
    if (!Array.isArray(input.quizzes)) errors.push('chapter.quizzes 必须是数组')
    else input.quizzes.forEach((quiz, index) => {
      const result = validateQuizSchema(quiz)
      errors.push(...result.errors.map((message) => `chapter.quizzes[${index}].${message}`))
    })
  }
  return errors.length ? fail(errors) : { ok: true, errors: [], value: input as unknown as ChapterSchema }
}

export const validateCourseSchema: Validator<CourseSchema> = (input) => {
  const errors: string[] = []
  if (!isRecord(input)) return fail(errors.concat('课程草案必须是对象'))
  requiredString(input, 'title', 'course', errors)
  validateOneOf(input, 'subjectType', SUBJECT_TYPES, 'course', errors)
  optionalString(input, 'summary', errors)
  if (!Array.isArray(input.chapters) || input.chapters.length === 0) {
    errors.push('course.chapters 必须是非空数组')
  } else {
    input.chapters.forEach((chapter, index) => {
      const result = validateChapterSchema(chapter)
      errors.push(...result.errors.map((message) => `course.chapters[${index}].${message}`))
    })
  }
  return errors.length ? fail(errors) : { ok: true, errors: [], value: input as unknown as CourseSchema }
}

export const validateFormulaSchema: Validator<FormulaSchema> = (input) => {
  const errors: string[] = []
  if (!isRecord(input)) return fail(errors.concat('公式必须是对象'))
  requiredString(input, 'latex', 'formula', errors)
  optionalString(input, 'caption', errors)
  if (input.variables !== undefined) {
    if (!Array.isArray(input.variables)) errors.push('formula.variables 必须是数组')
    else input.variables.forEach((item, index) => {
      if (!isRecord(item) || typeof item.symbol !== 'string' || typeof item.meaning !== 'string') {
        errors.push(`formula.variables[${index}] 需要 symbol 与 meaning 字符串`)
      }
    })
  }
  return errors.length ? fail(errors) : { ok: true, errors: [], value: input as unknown as FormulaSchema }
}

export const validateStudyPlanSchema: Validator<StudyPlanSchema> = (input) => {
  const errors: string[] = []
  if (!isRecord(input)) return fail(errors.concat('学习计划必须是对象'))
  if (!Array.isArray(input.items)) {
    errors.push('studyPlan.items 必须是数组')
  } else {
    input.items.forEach((item, index) => {
      if (!isRecord(item)) {
        errors.push(`studyPlan.items[${index}] 必须是对象`)
        return
      }
      requiredString(item, 'pointTitle', `studyPlan.items[${index}]`, errors)
      requiredNumber(item, 'dueInDays', `studyPlan.items[${index}]`, errors)
    })
  }
  return errors.length ? fail(errors) : { ok: true, errors: [], value: input as unknown as StudyPlanSchema }
}

/** 主题 schema 只校验视觉令牌，不接受任何学习内容字段 */
export const validateThemeSchema: Validator<ThemeSchema> = (input) => {
  const errors: string[] = []
  if (!isRecord(input)) return fail(errors.concat('主题草案必须是对象'))
  if (input.tokens === undefined || !isRecord(input.tokens)) {
    errors.push('theme.tokens 必须是对象')
  } else {
    ;['colors', 'fonts', 'layout'].forEach((group) => {
      const section = input.tokens as Record<string, unknown>
      if (section[group] === undefined) return
      if (!isRecord(section[group])) {
        errors.push(`theme.tokens.${group} 必须是对象`)
        return
      }
      Object.entries(section[group] as Record<string, unknown>).forEach(([key, value]) => {
        if (typeof value !== 'string') errors.push(`theme.tokens.${group}.${key} 必须是字符串`)
      })
    })
  }
  optionalString(input, 'presetId', errors)
  optionalString(input, 'rationale', errors)
  return errors.length ? fail(errors) : { ok: true, errors: [], value: input as unknown as ThemeSchema }
}

/** 单词查询只校验查词字段，不接受课程或主题字段 */
export const validateWordLookupSchema: Validator<WordLookupSchema> = (input) => {
  const errors: string[] = []
  if (!isRecord(input)) return fail(errors.concat('单词查询结果必须是对象'))
  requiredString(input, 'word', 'wordLookup', errors)
  optionalString(input, 'phonetic', errors)
  optionalString(input, 'partOfSpeech', errors)
  requiredString(input, 'meaning', 'wordLookup', errors)
  requiredString(input, 'example', 'wordLookup', errors)
  optionalString(input, 'exampleMeaning', errors)
  return errors.length ? fail(errors) : { ok: true, errors: [], value: input as unknown as WordLookupSchema }
}

/** 课文提取只校验 words 数组：1 到 10 个，每一项按查词的规则校验 */
export const validateWordExtractionSchema: Validator<WordExtractionSchema> = (input) => {
  const errors: string[] = []
  if (!isRecord(input)) return fail(errors.concat('提取结果必须是对象'))
  const words = input.words
  if (!Array.isArray(words)) return fail(errors.concat('wordExtraction.words 必须是数组'))
  if (words.length === 0) return fail(errors.concat('wordExtraction.words 至少要有 1 个词'))
  if (words.length > 10) return fail(errors.concat('wordExtraction.words 最多 10 个词'))
  words.forEach((item, index) => {
    if (!isRecord(item)) {
      errors.push(`wordExtraction.words[${index}] 必须是对象`)
      return
    }
    requiredString(item, 'word', `wordExtraction.words[${index}]`, errors)
    optionalString(item, 'phonetic', errors)
    optionalString(item, 'partOfSpeech', errors)
    requiredString(item, 'meaning', `wordExtraction.words[${index}]`, errors)
    requiredString(item, 'example', `wordExtraction.words[${index}]`, errors)
    optionalString(item, 'exampleMeaning', errors)
  })
  return errors.length ? fail(errors) : { ok: true, errors: [], value: input as unknown as WordExtractionSchema }
}
