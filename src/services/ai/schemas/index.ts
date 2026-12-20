/** Schema 层统一出口 */
export * from './types'
export * from './validate'

import { validateCourseSchema, validateStudyPlanSchema, validateThemeSchema, validateWordExtractionSchema, validateWordLookupSchema } from './validate'

/** AIService 按名称取校验器，避免把校验逻辑散落在业务方法里 */
export const schemaValidators = {
  course: validateCourseSchema,
  theme: validateThemeSchema,
  studyPlan: validateStudyPlanSchema,
  wordLookup: validateWordLookupSchema,
  wordExtraction: validateWordExtractionSchema,
} as const
