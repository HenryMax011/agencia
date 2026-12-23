import type { ReactNode } from 'react'

type PageHeaderProps = {
  eyebrow?: string
  title: string
  description?: string
  action?: ReactNode
}

export function PageHeader({ eyebrow, title, description, action }: PageHeaderProps) {
  return (
    <div className="animate-rise mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0">
        {eyebrow ? (
          <div className="mb-3 inline-flex items-center gap-2">
            <span className="h-px w-6 bg-accent" />
            <p className="text-[11px] font-semibold tracking-[0.22em] text-muted uppercase">
              {eyebrow}
            </p>
          </div>
        ) : null}
        <h2 className="font-display text-[2.75rem] leading-[0.92] font-extrabold tracking-tight text-bone sm:text-6xl">
          {title}
        </h2>
        {description ? (
          <p className="mt-4 max-w-2xl text-[0.95rem] leading-relaxed text-muted">{description}</p>
        ) : null}
      </div>
      {action ? <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div> : null}
    </div>
  )
}
