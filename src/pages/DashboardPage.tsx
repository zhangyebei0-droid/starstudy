import { Achievements } from '../components/dashboard/Achievements'
import { CourseProgress } from '../components/dashboard/CourseProgress'
import { DailyGoals } from '../components/dashboard/DailyGoals'
import { HeroSpotlight } from '../components/dashboard/HeroSpotlight'
import { PomodoroCard } from '../components/dashboard/PomodoroCard'
import { StreakCard } from '../components/dashboard/StreakCard'
import { WeeklyStats } from '../components/dashboard/WeeklyStats'
import { WordReview } from '../components/dashboard/WordReview'
import { useThemeContext } from './themeContext'

/** 个人学习主页：原首页组装逻辑原样搬迁，视觉与模块顺序不变 */
export default function DashboardPage() {
  const { theme } = useThemeContext()

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:gap-5 xl:grid-cols-12">
        <HeroSpotlight themeName={theme.name} />
        <DailyGoals />
        <WordReview />
        <StreakCard />
        <CourseProgress />
        <PomodoroCard />
        <WeeklyStats />
        <Achievements />
      </div>

      <footer className="mt-8 flex flex-col gap-2 border-t border-line pt-5 text-[10px] text-ink-muted sm:flex-row sm:items-center sm:justify-between">
        <span>StarStudy · AI 个性化学习空间 · 视觉原型 v0.1</span>
        <span>所有数据均为示例，不代表真实学习记录</span>
      </footer>
    </>
  )
}
