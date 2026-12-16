import { Achievements } from './components/dashboard/Achievements'
import { CourseProgress } from './components/dashboard/CourseProgress'
import { DailyGoals } from './components/dashboard/DailyGoals'
import { HeroSpotlight } from './components/dashboard/HeroSpotlight'
import { PomodoroCard } from './components/dashboard/PomodoroCard'
import { StreakCard } from './components/dashboard/StreakCard'
import { WeeklyStats } from './components/dashboard/WeeklyStats'
import { WordReview } from './components/dashboard/WordReview'
import { MobileNav } from './components/layout/MobileNav'
import { Sidebar } from './components/layout/Sidebar'
import { Topbar } from './components/layout/Topbar'
import { ThemeSwitcher } from './components/ThemeSwitcher'
import { useTheme } from './hooks/useTheme'
import { themeToCssVars } from './themes/themePresets'

export default function App() {
  const { theme, themeId, setThemeId, themeIds } = useTheme()

  return (
    <div style={themeToCssVars(theme)} className="min-h-screen bg-page text-ink">
      <Sidebar themeName={theme.name} />

      <div className="min-w-0 lg:pl-[252px]">
        <MobileNav />
        <main className="px-4 pb-28 pt-6 sm:px-6 sm:pt-8 lg:px-10 lg:pb-12 lg:pt-9 xl:px-12">
          <div className="mx-auto max-w-[1420px]">
            <Topbar>
              <ThemeSwitcher value={themeId} onChange={setThemeId} ids={themeIds} />
            </Topbar>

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
          </div>
        </main>
      </div>
    </div>
  )
}
