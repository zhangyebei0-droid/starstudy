/** SM-2 间隔重复的公共算法：错题和单词共用，不要各写一份 */
export const MIN_EASINESS = 1.3
export const MAX_EASINESS = 2.5
export const RESOLVE_REPETITIONS = 3

/** SM-2 下一次间隔：第 1 次答对 1 天，第 2 次答对 6 天，之后按上次间隔 × 难度系数算 */
export function nextIntervalDays(repetitions: number, prevIntervalDays: number, easiness: number): number {
  if (repetitions === 1) return 1
  if (repetitions === 2) return 6
  return Math.max(1, Math.round(prevIntervalDays * easiness))
}

/** 现在加 N 天，返回 ISO 时间字符串 */
export function addDays(now: Date, days: number): string {
  return new Date(now.getTime() + days * 24 * 3600 * 1000).toISOString()
}
