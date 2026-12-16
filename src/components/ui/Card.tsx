import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

interface CardProps {
  eyebrow?: string
  title?: string
  action?: ReactNode
  children: ReactNode
  className?: string
  bodyClassName?: string
  headerClassName?: string
}

export function Card({
  eyebrow,
  title,
  action,
  children,
  className,
  bodyClassName,
  headerClassName,
}: CardProps) {
  const hasHeader = Boolean(eyebrow || title || action)

  return (
    <section className={cn('panel flex flex-col p-5 sm:p-6', className)}>
      {hasHeader && (
        <header className={cn('mb-5 flex items-start justify-between gap-4', headerClassName)}>
          <div className="min-w-0">
            {eyebrow && <p className="eyebrow mb-1.5">{eyebrow}</p>}
            {title && (
              <h2 className="font-display text-[19px] font-semibold leading-tight tracking-tight text-ink sm:text-[21px]">
                {title}
              </h2>
            )}
          </div>
          {action}
        </header>
      )}
      <div className={cn('min-w-0 flex-1', bodyClassName)}>{children}</div>
    </section>
  )
}
