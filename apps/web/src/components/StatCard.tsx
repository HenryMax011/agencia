import type { ReactNode } from 'react'
import { Panel } from '@/components/ui'

type StatCardProps = {
  label: string
  value: string
  hint?: string
  icon?: ReactNode
  trend?: string
}

export function StatCard({ label, value, hint, icon, trend }: StatCardProps) {
  return (
    <Panel className="frame p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-semibold tracking-[0.18em] text-muted uppercase">{label}</p>
        {icon ? (
          <div className="rounded-xl border border-line bg-ink/60 p-2 text-accent">{icon}</div>
        ) : null}
      </div>
      <p className="mt-4 font-display text-5xl leading-none font-bold tracking-tight text-text">
        {value}
      </p>
      <div className="mt-3 flex items-center justify-between gap-2">
        {hint ? <p className="text-xs text-muted">{hint}</p> : <span />}
        {trend ? <span className="badge badge-accent">{trend}</span> : null}
      </div>
    </Panel>
  )
}
