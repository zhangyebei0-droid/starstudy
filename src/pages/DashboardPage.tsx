import { Achievements } from '../components/dashboard/Achievements'
import { CourseProgress } from '../components/dashboard/CourseProgress'
import { DailyGoals } from '../components/dashboard/DailyGoals'
import { HeroSpotlight } from '../components/dashboard/HeroSpotlight'
import { PomodoroCard } from '../components/dashboard/PomodoroCard'
import { ReviewDueCard } from '../components/dashboard/ReviewDueCard'
import { StreakCard } from '../components/dashboard/StreakCard'
import { WeeklyStats } from '../components/dashboard/WeeklyStats'
import { WordReviewCard } from '../components/dashboard/WordReviewCard'
import { useThemeContext } from './themeContext'

/** 个人学习主页：原首页组装逻辑原样搬迁，视觉与模块顺序不变 */
export default function DashboardPage() {
  const { theme } = useThemeContext()

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:gap-5 xl:grid-cols-12">
        <HeroSpotlight themeName={theme.name} />
        <DailyGoals />
        <ReviewDueCard />
        <WordReviewCard />
        <StreakCard />
        <CourseProgress />
        <PomodoroCard />
        <WeeklyStats />
        <Achievements />
      </div>

      <footer className="mt-8 flex flex-col gap-2 border-t border-line pt-5 text-[10px] text-ink-muted sm:flex-row sm:items-center sm:justify-between">
        <span>StarStudy · AI 个性化学习空间</span>
        <span>学习数据只保存在你的浏览器本地</span>
      </footer>
    </>
  )
}
