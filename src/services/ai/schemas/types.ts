/**
 * AI 输出 Schema（统一契约）
 *
 * 关键约定：
 * - 所有模型输出必须先符合这里的类型，再经 validate.ts 校验，最后才交给前端组件渲染。
 * - 禁止模型直接输出 HTML / React 代码。
 * - Schema 描述的是「AI 生成的草案」，与 domain.ts 中持久化的实体分开：
 *   CourseSchema -> CourseRecord + Chapter + KnowledgePoint + Exercise + ReviewPlan
 *   ThemeSchema  -> CourseThemeConfig（只影响视觉，不触碰学习内容）
 *
 * 这里复用 domain.ts / types/index.ts 的既有类型，不重复定义内容块与令牌结构。
 */
import type {
  ContentBlock,
  ExerciseKind,
  KnowledgePointType,
  SubjectType,
} from '../../../types/domain'
import type { ThemeTokens } from '../../../types'

/** 课程草案：AI 对整份资料的顶层输出 */
export interface CourseSchema {
  title: string
  subjectType: SubjectType
  summary?: string
  chapters: ChapterSchema[]
}

/** 章节草案 */
export interface ChapterSchema {
  title: string
  order: number
  summary?: string
  knowledgeCards: KnowledgeCardSchema[]
  quizzes?: QuizSchema[]
}

/** 知识卡片草案：blocks 直接复用统一内容块 */
export interface KnowledgeCardSchema {
  title: string
  type: KnowledgePointType
  blocks: ContentBlock[]
  tags?: string[]
}

/** 练习题草案 */
export interface QuizSchema {
  kind: ExerciseKind
  prompt: ContentBlock[]
  answer: string
  explanation?: ContentBlock[]
}

/** 公式草案：ContentBlock 中 formula 的结构化细化 */
export interface FormulaSchema {
  latex: string
  caption?: string
  variables?: Array<{ symbol: string; meaning: string }>
}

/** 学习计划草案：不写复杂算法，只给出到期建议 */
export interface StudyPlanSchema {
  items: Array<{
    pointTitle: string
    dueInDays: number
    reason?: string
  }>
}

/**
 * 主题草案：只含视觉令牌，不含任何课程知识字段。
 * 与内容生成使用不同 prompt 与不同 schema，两条链路相互独立。
 */
export interface ThemeSchema {
  presetId?: string
  tokens: Partial<ThemeTokens>
  rationale?: string
}

/** 单词查询草案：AI 对 1 个英语单词的输出 */
export interface WordLookupSchema {
  word: string
  phonetic?: string
  partOfSpeech?: string
  meaning: string
  example: string
  exampleMeaning?: string
}

/** 从一段课文里提取的生词：就是 WordLookupSchema 的数组 */
export interface WordExtractionSchema {
  words: WordLookupSchema[]
}

/** Schema 名称到类型的映射，供校验器与 AIService 复用 */
export interface SchemaMap {
  course: CourseSchema
  theme: ThemeSchema
  studyPlan: StudyPlanSchema
  wordLookup: WordLookupSchema
  wordExtraction: WordExtractionSchema
}
