/**
 * StarStudy 领域数据模型（已接入 IndexedDB，版本 6，共 11 个 store）
 *
 * 设计原则：
 * 1. courseId 是所有课程数据的唯一主键 / 外键，课程之间完全隔离。
 * 2. 学习内容（CourseRecord / Chapter / KnowledgePoint / Exercise ...）与
 *    视觉主题（CourseThemeConfig）分开存放，互不写入对方字段。
 * 3. AI 只产出符合本文件的结构化 JSON，由稳定的前端组件渲染。
 * 4. 个人主页只读取进度摘要做聚合，不复制课程内容。
 *
 * 注意：本文件与 types/index.ts 中的 Demo 类型并存。
 * index.ts 里的 Course / DailyGoal 等仅用于首页视觉原型，后续会由本模型替换。
 */
import type { ThemeId, ThemeTokens } from './index'

/** 学科类型：决定课程内容的组织方式与默认学习组件 */
export type SubjectType = 'language' | 'exam' | 'professional' | 'science' | 'custom'

/** 课程来源 */
export interface ContentSource {
  kind: 'manual' | 'file' | 'ai-generated'
  fileName?: string
  assetRef?: string
}

/** 课程进度摘要：个人主页聚合时只读这一份轻量数据 */
export interface CourseProgressSummary {
  completedChapters: number
  totalChapters: number
  masteredPoints: number
  totalPoints: number
  percent: number
  lastPosition?: {
    chapterId: string
    pointId?: string
  }
}

/** 课程独立主题配置：与学习内容完全分离 */
export interface CourseThemeConfig {
  courseId: string
  presetId: ThemeId | 'custom'
  overrides?: Partial<ThemeTokens>
  coverImageRef?: string
  updatedAt: string
}

/** 课程实体：每门课程一个唯一 courseId */
export interface CourseRecord {
  courseId: string
  title: string
  subjectType: SubjectType
  status: 'active' | 'archived'
  source: ContentSource
  createdAt: string
  updatedAt: string
  lastStudiedAt?: string
  theme: CourseThemeConfig
  progress: CourseProgressSummary
}

/** 课程封面图片：dataUrl 为压缩后的 JPEG，只存本地 IndexedDB */
export interface CourseAsset {
  assetId: string
  courseId: string
  kind: 'cover'
  dataUrl: string
  mimeType: string
  width: number
  height: number
  createdAt: string
}

/** 章节实体 */
export interface Chapter {
  courseId: string
  chapterId: string
  title: string
  order: number
  summary?: string
  knowledgePointIds: string[]
}

/** 知识点类型：前端据此选择稳定的学习组件 */
export type KnowledgePointType =
  | 'concept'
  | 'vocabulary'
  | 'formula'
  | 'calculation'
  | 'case'
  | 'procedure'
  | 'comparison'

/** AI 输出的结构化内容块（联合类型，前端组件按 type 渲染） */
export type ContentBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'heading'; text: string; level: 2 | 3 }
  | { type: 'list'; items: string[]; ordered?: boolean }
  | { type: 'formula'; latex: string; caption?: string }
  | { type: 'callout'; tone: 'info' | 'warning' | 'tip'; text: string }
  | { type: 'image'; assetRef: string; caption?: string }
  | { type: 'table'; headers: string[]; rows: string[][] }

/** 知识点实体：内容存为结构化 JSON，不存 AI 原始自由文本 */
export interface KnowledgePoint {
  courseId: string
  pointId: string
  chapterId: string
  type: KnowledgePointType
  title: string
  blocks: ContentBlock[]
  tags?: string[]
  order: number
}

/** 练习类型：决定使用哪类学习组件 */
export type ExerciseKind =
  | 'choice'
  | 'fillBlank'
  | 'shortAnswer'
  | 'calculation'
  | 'caseAnalysis'

/** 练习题实体 */
export interface Exercise {
  courseId: string
  exerciseId: string
  chapterId: string
  pointId?: string
  kind: ExerciseKind
  prompt: ContentBlock[]
  answer: string
  order?: number
  explanation?: ContentBlock[]
}

/** 每次答题一条记录 */
export interface ExerciseAttempt {
  attemptId: string
  courseId: string
  chapterId: string
  exerciseId: string
  pointId?: string
  kind: 'choice' | 'fillBlank'
  userAnswer: string
  correct: boolean
  answeredAt: string
}

/** 复习计划条目（简化版，不含复杂算法） */
export interface ReviewPlan {
  courseId: string
  planId: string
  pointIds: string[]
  dueAt: string
  intervalDays: number
  completed: boolean
}

/** 错题记录：主键是 courseId + exerciseId */
export interface MistakeRecord {
  courseId: string
  chapterId: string
  exerciseId: string
  pointId?: string
  wrongAnswer: string
  wrongCount: number
  correctStreak: number
  firstWrongAt: string
  lastWrongAt: string
  nextReviewAt?: string
  reviewedCount: number
  /** SM-2 记忆难度系数：2.5 开始，答对加 0.1（最高 2.5），答错减 0.2（最低 1.3） */
  easiness: number
  /** SM-2 当前复习间隔（天）：第 1 次答对是 1，第 2 次是 6，之后按间隔 × 难度系数算 */
  intervalDays: number
  /** SM-2 累计答对次数：答对加 1，答错清零；到 3 次标记为已解决 */
  repetitions: number
  resolved: boolean
  resolvedAt?: string
  createdAt: string
}

/** 单词本记录：手动添加的英语单词，复习规则与错题共用 SM-2 */
export interface WordRecord {
  wordId: string
  word: string
  meaning: string
  example?: string
  exampleMeaning?: string
  partOfSpeech?: string
  addedAt: string
  mastered: boolean
  masteredAt?: string
  lastReviewedAt?: string
  reviewCount: number
  easiness: number
  intervalDays: number
  repetitions: number
  nextReviewAt: string
}

/** 每章进度一行，按章记录完成状态 */
export interface ChapterProgress {
  courseId: string
  chapterId: string
  completed: boolean
  completedAt?: string
  completedCount: number
  lastStudiedAt?: string
}

/** 每个知识点一行，只记录是否已掌握 */
export interface PointProgress {
  courseId: string
  pointId: string
  mastered: boolean
  masteredAt?: string
  updatedAt: string
}

/**
 * AI 调用传输方式：
 * - proxy：经用户自部署服务端代理，密钥只在服务端（推荐）
 * - direct：浏览器直连，用户需显式选择并自行承担密钥暴露风险
 */
export type AITransport = 'proxy' | 'direct'

/**
 * 单个 AI Provider 的用户配置。
 * 只存引用，绝不存明文密钥；不写入任何课程数据或课程主题。
 */
export interface AIProviderConfig {
  /** provider 标识，如 openai / deepseek / claude / custom，或用户自定义的兼容端点 */
  providerId: string
  baseUrl?: string
  model?: string
  /** 密钥引用名（如服务端环境变量名），不是密钥本身 */
  keyRef?: string
  transport: AITransport
  timeoutMs?: number
  enabled?: boolean
}

/** AI 设置区：可配置多个服务商，并指定默认模型 */
export interface AISettings {
  providers: AIProviderConfig[]
  defaultProviderId: string
}

/** 全局用户设置：非课程内容、非课程主题 */
export interface GlobalSettings {
  themeId: ThemeId
  pomodoro: {
    focusMinutes: number
    breakMinutes: number
  }
  ai?: AIProviderConfig
  aiSettings?: AISettings
}

/** 学习会话记录：用于个人主页统计，按 courseId 归属 */
/** 学习会话记录：一次完成的番茄专注；首页番茄钟不归属课程，courseId 为空 */
export interface StudySession {
  sessionId: string
  startedAt: string
  endedAt: string
  minutes: number
  courseId?: string
  chapterId?: string
}
