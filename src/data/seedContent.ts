import { listCourses, updateCourse } from './localDb/courses'
import { listChaptersByCourse, createChapter } from './localDb/chapters'
import { createKnowledgePoint } from './localDb/knowledgePoints'
import { createExercise } from './localDb/exercises'
import type { Chapter, KnowledgePoint, Exercise } from '../types/domain'

/**
 * 一次性写入「交互设计基础」的示例章节内容。
 * 只在课程存在且还没有章节时写入；用模块级 in-flight promise 合并并发调用
 * （React StrictMode 会把 effect 执行两次），避免重复写入。
 */
let seedingPromise: Promise<boolean> | null = null

export function seedSampleContentIfEmpty(): Promise<boolean> {
  if (!seedingPromise) {
    seedingPromise = doSeedSampleContentIfEmpty().finally(() => {
      seedingPromise = null
    })
  }
  return seedingPromise
}

async function doSeedSampleContentIfEmpty(): Promise<boolean> {
  // 第一步：找到示例课，找不到就不自己建课
  const courses = await listCourses()
  const course = courses.find((item) => item.title === '交互设计基础')
  if (!course) return false
  const courseId = course.courseId

  // 第二步：已经有章节就不再重复写
  const existingChapters = await listChaptersByCourse(courseId)
  if (existingChapters.length > 0) return false

  // 第三步：写入 1 章、2 个知识点、2 道题
  const chapter: Chapter = {
    courseId,
    chapterId: 'ch-ia-1',
    title: '第 1 章 · 信息架构基础',
    order: 1,
    summary: '先搞懂信息架构是干什么的，再学怎么组织内容。',
    knowledgePointIds: ['kp-ia-1', 'kp-ia-2'],
  }
  const points: KnowledgePoint[] = [
    {
      courseId,
      pointId: 'kp-ia-1',
      chapterId: 'ch-ia-1',
      type: 'concept',
      title: '什么是信息架构',
      order: 1,
      blocks: [
        {
          type: 'paragraph',
          text: '信息架构是组织、结构和标注内容的方式，目标是让用户更快找到想要的东西。',
        },
        {
          type: 'callout',
          tone: 'tip',
          text: '记住一句话：信息架构不是页面长什么样，而是内容怎么组织。',
        },
      ],
    },
    {
      courseId,
      pointId: 'kp-ia-2',
      chapterId: 'ch-ia-1',
      type: 'concept',
      title: '信息架构的 4 个要素',
      order: 2,
      blocks: [
        {
          type: 'list',
          items: [
            '组织系统：内容怎么分组',
            '标注系统：名字怎么起',
            '导航系统：怎么从一个地方到另一个地方',
            '搜索系统：找不到时怎么搜',
          ],
        },
      ],
    },
  ]
  const exercises: Exercise[] = [
    {
      courseId,
      exerciseId: 'ex-ia-1',
      chapterId: 'ch-ia-1',
      kind: 'choice',
      prompt: [
        { type: 'paragraph', text: '信息架构主要解决什么问题？' },
        {
          type: 'list',
          items: [
            'A. 页面颜色好不好看',
            'B. 用户能不能快速找到想要的内容',
            'C. 图片够不够大',
            'D. 字体够不够花哨',
          ],
        },
      ],
      answer: 'B',
      explanation: [
        { type: 'paragraph', text: '信息架构管的是内容的组织和查找，不是视觉装饰。' },
      ],
    },
    {
      courseId,
      exerciseId: 'ex-ia-2',
      chapterId: 'ch-ia-1',
      kind: 'fillBlank',
      prompt: [
        {
          type: 'paragraph',
          text: '信息架构的 4 个要素是组织系统、标注系统、导航系统和 ____。',
        },
      ],
      answer: '搜索系统',
      explanation: [
        { type: 'paragraph', text: '第 4 个要素是搜索系统，找不到时靠它兜底。' },
      ],
    },
  ]

  await createChapter(chapter)
  for (const point of points) await createKnowledgePoint(point)
  for (const exercise of exercises) await createExercise(exercise)

  // 第四步：更新课程进度摘要
  await updateCourse(courseId, {
    progress: {
      completedChapters: 0,
      totalChapters: 1,
      masteredPoints: 0,
      totalPoints: 2,
      percent: 0,
    },
  })

  return true
}
