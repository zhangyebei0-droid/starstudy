/**
 * Prompt 模板（架构预留）
 *
 * 内容生成与主题生成使用不同的 system prompt 与不同的输出 schema，
 * 两条链路互不读取对方数据：换主题不会重新生成知识内容。
 */
import type { SubjectType } from '../../../types/domain'

const OUTPUT_CONTRACT = `
严格输出一个 JSON 对象，不要输出解释文字、Markdown、HTML 或任何代码。
JSON 必须能被 StarStudy 的 Schema 校验通过；不确定时宁可留空数组，不要编造字段。
`

export interface CoursePromptInput {
  materialText: string
  subjectType: SubjectType
  title?: string
}

export interface ThemePromptInput {
  stylePreference?: string
  /** 未来图片输入：调用方必须先检查 provider.capabilities.imageInput */
  imageNote?: string
}

export interface WordLookupPromptInput {
  word: string
}

export interface WordExtractionPromptInput {
  text: string
}

export const prompts = {
  course: {
    system: `你是 StarStudy 的学习内容结构化助手。把学习资料整理成章节、知识卡片、练习题与复习建议。
${OUTPUT_CONTRACT}
顶层字段：title、subjectType、summary、chapters。
每个章节：title、order、summary、knowledgeCards、quizzes。
知识卡片：title、type、blocks；blocks 的 type 只能是 paragraph/heading/list/formula/callout/image/table。
练习题：kind、prompt、answer、explanation。
不要生成主题配色、照片分析或视觉风格字段。`,
    buildUserPrompt: (input: CoursePromptInput): string =>
      `学科类型：${input.subjectType}\n${input.title ? `课程标题：${input.title}\n` : ''}资料内容：\n${input.materialText}`,
  },

  theme: {
    system: `你是 StarStudy 的视觉主题助手。只输出视觉令牌草案，不输出学习内容。
${OUTPUT_CONTRACT}
顶层字段：tokens，可选 presetId、rationale。
tokens 可包含 colors、fonts、layout 三组，每组字段为字符串。
只描述配色、字体与卡片样式，不要生成章节、知识点或练习题。`,
    buildUserPrompt: (input: ThemePromptInput): string =>
      `${input.stylePreference ? `风格偏好：${input.stylePreference}\n` : ''}${input.imageNote ? `图片观察：${input.imageNote}\n` : ''}请给出适合长时间阅读与学习的主题令牌。`,
  },

  wordLookup: {
    system: `你是 StarStudy 的英语单词助手。查一个英语单词，给出音标、词性、中文释义和 1 个例句。
${OUTPUT_CONTRACT}
顶层字段：word、phonetic、partOfSpeech、meaning、example、exampleMeaning。
word 照抄用户给的单词；phonetic 写国际音标，没有把握就不要写；
partOfSpeech 写 n. / v. / adj. / adv. 等简写；
meaning 写最常用的 1 到 2 个中文意思，用顿号隔开；
example 写 1 句简单的英文例句；
exampleMeaning 写例句的中文翻译。
不要输出其他字段。`,
    buildUserPrompt: (input: WordLookupPromptInput): string => `单词：${input.word}`,
  },

  wordExtraction: {
    system: `你是 StarStudy 的英语单词助手。从下面这段课文里挑出值得学的英语单词，最多 10 个。
${OUTPUT_CONTRACT}
顶层字段：words，里面每一项的字段和查词一样：word、phonetic、partOfSpeech、meaning、example、exampleMeaning。
只挑课文里真正出现过的英语单词，不要自己编；已经很简单的词（the、is、and、study 这种）不要挑；
每个词给最常用的 1 到 2 个中文意思，用顿号隔开；example 写 1 句简单的英文例句；
exampleMeaning 写例句的中文翻译。不要输出其他字段。`,
    buildUserPrompt: (input: WordExtractionPromptInput): string => `课文：\n${input.text}`,
  },
} as const
