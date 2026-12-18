/**
 * AI 草稿：生成时只清洗结构，不写数据库、不生成 ID；
 * 只有用户在预览页点「确认创建」时才落库并生成真实 ID。
 */
import type { CourseRecord } from '../../types/domain'
import type { CourseSchema } from '../ai/schemas/types'
import { buildAIService } from '../ai/settings'
import { createCourse, updateCourse } from '../../data/localDb/courses'
import { createChapter } from '../../data/localDb/chapters'
import { createKnowledgePoint } from '../../data/localDb/knowledgePoints'
import { createExercise } from '../../data/localDb/exercises'

const MAX_CHAPTERS = 6
const MAX_CARDS_PER_CHAPTER = 6
const MAX_QUIZZES_PER_CHAPTER = 4

/** 调 AI 生成课程草稿，并按上限清洗：最多 6 章 / 每章 6 卡 / 每章 4 题 */
export async function generateCourseDraft(input: {
  materialText: string
  subjectType: import('../../types/domain').SubjectType
  title?: string
}): Promise<CourseSchema> {
  const service = buildAIService()
  const result = await service.generateCourseContent(input)

  const chapters = result.chapters.slice(0, MAX_CHAPTERS).map((chapter, chapterIndex) => ({
    ...chapter,
    order: typeof chapter.order === 'number' ? chapter.order : chapterIndex + 1,
    knowledgeCards: chapter.knowledgeCards.slice(0, MAX_CARDS_PER_CHAPTER),
    quizzes: chapter.quizzes?.slice(0, MAX_QUIZZES_PER_CHAPTER),
  }))

  return { ...result, chapters }
}

/**
 * 把确认后的草稿写成正式课程实体。
 * 中途失败不回滚已写入的数据，错误直接抛给页面显示。
 */
export async function createCourseFromDraft(
  draft: CourseSchema,
  fileName?: string,
): Promise<CourseRecord> {
  const course = await createCourse({
    title: draft.title,
    subjectType: draft.subjectType,
    source: { kind: 'ai-generated', fileName },
  })

  const orderedChapters = [...draft.chapters].sort((a, b) => a.order - b.order)
  let totalPoints = 0

  for (const chapter of orderedChapters) {
    const chapterId = crypto.randomUUID()

    // 先为所有卡片生成 pointId（此时不写库），以便 createChapter 时一次写入 knowledgePointIds
    const preparedPoints = chapter.knowledgeCards.map((card, index) => ({
      pointId: crypto.randomUUID(),
      card,
      order: index + 1,
    }))
    const knowledgePointIds = preparedPoints.map((point) => point.pointId)

    await createChapter({
      courseId: course.courseId,
      chapterId,
      title: chapter.title,
      order: chapter.order,
      summary: chapter.summary,
      knowledgePointIds,
    })

    for (const point of preparedPoints) {
      await createKnowledgePoint({
        courseId: course.courseId,
        pointId: point.pointId,
        chapterId,
        type: point.card.type,
        title: point.card.title,
        blocks: point.card.blocks,
        tags: point.card.tags,
        order: point.order,
      })
    }

    const quizzes = chapter.quizzes ?? []
    for (let index = 0; index < quizzes.length; index += 1) {
      const quiz = quizzes[index]
      await createExercise({
        courseId: course.courseId,
        exerciseId: crypto.randomUUID(),
        chapterId,
        kind: quiz.kind,
        prompt: quiz.prompt,
        answer: quiz.answer,
        explanation: quiz.explanation,
        order: index + 1,
      })
    }

    totalPoints += preparedPoints.length
  }

  await updateCourse(course.courseId, {
    progress: {
      completedChapters: 0,
      totalChapters: orderedChapters.length,
      masteredPoints: 0,
      totalPoints,
      percent: 0,
    },
  })

  return course
}
