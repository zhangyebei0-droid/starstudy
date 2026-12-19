import { ArrowUpRight, ImagePlus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { images } from '../../assets/images'
import { cn } from '../../lib/cn'
import { routes } from '../../lib/routes'
import { loadDashboardStats } from '../../services/stats/dashboardStats'

interface HeroSpotlightProps {
  themeName: string
}

function Stat({ value, unit, label, compact }: { value: string; unit?: string; label: string; compact?: boolean }) {
  return (
    <div className="min-w-0">
      <p
        className={cn(
          'truncate font-display font-semibold leading-none text-ink',
          compact ? 'text-[15px] sm:text-[17px]' : 'text-[24px] sm:text-[28px]',
        )}
        title={value}
      >
        {value}
        {unit && <span className="ml-1 font-sans text-[11px] font-medium text-ink-muted">{unit}</span>}
      </p>
      <p className="mt-2 truncate text-[10px] text-ink-muted sm:text-[11px]">{label}</p>
    </div>
  )
}

export function HeroSpotlight({ themeName }: HeroSpotlightProps) {
  const [streakDays, setStreakDays] = useState(0)
  const [weeklyAttempts, setWeeklyAttempts] = useState(0)

  useEffect(() => {
    loadDashboardStats()
      .then((stats) => {
        setStreakDays(stats.streakDays)
        setWeeklyAttempts(stats.weeklyAttempts)
      })
      .catch((error) => console.error('加载学习概览失败', error))
  }, [])

  return (
    <section className="panel overflow-hidden xl:col-span-12" aria-label="专属学习空间主视觉">
      <div className="grid lg:grid-cols-12">
        <div className="relative h-[290px] overflow-hidden sm:h-[350px] lg:col-span-5 lg:h-[398px]">
          <img
            src={images.heroPortrait}
            alt="学习空间主视觉"
            className="h-full w-full object-cover object-[center_30%]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/5 to-transparent" />
          <span className="absolute left-5 top-5 rounded-pill bg-white/85 px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.18em] text-neutral-800 backdrop-blur-sm">
            01 / Personal Space
          </span>
          <div className="absolute bottom-5 left-5 right-5 text-white">
            <p className="font-display text-[24px] font-semibold leading-tight">Ava</p>
          </div>
        </div>

        <div className="flex flex-col justify-center p-6 sm:p-8 lg:col-span-7 lg:p-10">
          <p className="eyebrow flex items-center gap-2">
            <span className="inline-block h-px w-5 bg-accent" />
            Your Space · 专属空间
          </p>
          <h2 className="mt-3 font-display text-[27px] font-semibold leading-[1.22] tracking-tight text-ink sm:text-[33px] lg:text-[37px]">
            把喜欢的人，
            <br />
            放进学习的<span className="italic text-accent">日常</span>。
            <ArrowUpRight className="ml-1 inline h-5 w-5 text-accent sm:h-6 sm:w-6" strokeWidth={1.6} />
          </h2>
          <p className="mt-4 max-w-[52ch] text-[12.5px] leading-[1.85] text-ink-soft sm:text-[13px]">
            主题只改变这里看起来的样子。背单词、复习课程、记录进度——所有学习功能对每个人都一样，
            换一张图片也不会动到你已有的学习数据。
          </p>

          <div className="mt-7 grid grid-cols-3 gap-3 border-t border-line pt-5 sm:gap-5">
            <Stat value={String(streakDays)} unit="天" label="连续学习" />
            <Stat value={String(weeklyAttempts)} unit="道" label="本周答题" />
            <Stat value={themeName} label="当前主题" compact />
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-2">
            <Link
              to={routes.courses}
              className="inline-flex items-center gap-2 rounded-pill border border-dashed border-line bg-surface-alt px-4 py-2 text-[11px] font-medium text-ink-muted"
            >
              <ImagePlus className="h-[15px] w-[15px]" strokeWidth={1.7} />
              去我的课程换主题
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
