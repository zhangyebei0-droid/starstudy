import { Link, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { MobileNav } from './components/layout/MobileNav'
import { Sidebar } from './components/layout/Sidebar'
import { Topbar } from './components/layout/Topbar'
import { ThemeSwitcher } from './components/ThemeSwitcher'
import { useTheme } from './hooks/useTheme'
import { routes } from './lib/routes'
import { themeToCssVars } from './themes/themePresets'
import ChapterPage from './pages/ChapterPage'
import CourseImportPage from './pages/CourseImportPage'
import CourseDetailPage from './pages/CourseDetailPage'
import ReviewPage from './pages/ReviewPage'
import CourseNewPage from './pages/CourseNewPage'
import CoursesPage from './pages/CoursesPage'
import DashboardPage from './pages/DashboardPage'
import SettingsPage from './pages/SettingsPage'
import WordBookPage from './pages/WordBookPage'
import FocusPage from './pages/FocusPage'
import StatsPage from './pages/StatsPage'
import type { ThemeOutletContext } from './pages/themeContext'

/** 全局布局：侧边栏 / 移动端导航 / 顶栏 / 主题切换，页面内容由 Outlet 注入 */
function AppLayout() {
  const { theme, themeId, setThemeId, themeIds } = useTheme()
  const themeContext: ThemeOutletContext = { theme, themeId, setThemeId, themeIds }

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

            <Outlet context={themeContext} />
          </div>
        </main>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<Navigate to={routes.dashboard} replace />} />
        <Route path={routes.dashboard} element={<DashboardPage />} />
        <Route path={routes.courses} element={<CoursesPage />} />
        <Route path={routes.courseNew} element={<CourseNewPage />} />
        <Route path={routes.courseImport} element={<CourseImportPage />} />
        <Route path={routes.courseDetail} element={<CourseDetailPage />} />
        <Route path={routes.chapterDetail} element={<ChapterPage />} />
        <Route path={routes.reviewDetail} element={<ReviewPage />} />
        <Route path={routes.words} element={<WordBookPage />} />
        <Route path={routes.focus} element={<FocusPage />} />
        <Route path={routes.stats} element={<StatsPage />} />
        <Route path={routes.settings} element={<SettingsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}

/** 未匹配路径的占位页 */
function NotFoundPage() {
  return (
    <div className="panel flex flex-col items-center gap-4 px-6 py-16 text-center">
      <p className="font-display text-[40px] font-semibold leading-none text-ink">404</p>
      <p className="text-[13px] text-ink-soft">这个页面不存在</p>
      <Link
        to={routes.dashboard}
        className="rounded-pill bg-accent px-5 py-2 text-[12px] font-semibold text-white"
      >
        返回首页
      </Link>
    </div>
  )
}
