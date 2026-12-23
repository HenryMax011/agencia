import type { Lead } from '@agencyos/shared'
import { LEAD_PIPELINE } from '@agencyos/shared'
import type { ReactNode } from 'react'
import {
  LEAD_FLOW_ORDER,
  LEAD_FLOW_STEPS,
  type LeadFlowStep,
} from '@/lib/leadFlow'

type Props = {
  step: LeadFlowStep
  lead: Lead
  children: ReactNode
  /** Texto de apoio sob o nome do lead */
  subtitle?: string
}

export function LeadFlowPageChrome({ step, lead, children, subtitle }: Props) {
  const meta = LEAD_FLOW_STEPS.find((item) => item.id === step)!
  const index = LEAD_FLOW_ORDER.indexOf(step)
  const statusLabel =
    LEAD_PIPELINE.find((item) => item.status === lead.status)?.label ?? lead.status

  return (
    <div className="lead-flow-page" data-step={step}>
      <header className="lead-flow-page-hero">
        <div className="lead-flow-page-progress" aria-label={`Etapa ${index + 1} de 4`}>
          {LEAD_FLOW_ORDER.map((id, i) => (
            <span
              key={id}
              className={`lead-flow-dot ${i < index ? 'is-done' : ''} ${i === index ? 'is-current' : ''}`}
            />
          ))}
          <span className="lead-flow-page-count">
            {String(index + 1).padStart(2, '0')} · {meta.label}
          </span>
        </div>

        <h1 className="lead-flow-page-title">{lead.company_name}</h1>
        <p className="lead-flow-page-sub">
          {subtitle ?? meta.hint}
          <span className="lead-flow-page-meta">
            {[lead.city, lead.country].filter(Boolean).join(' · ')}
            {lead.segment ? ` · ${lead.segment}` : ''}
            {' · '}
            {statusLabel}
            {lead.score != null ? ` · score ${lead.score}` : ''}
          </span>
        </p>
      </header>

      <div className="lead-flow-page-body">{children}</div>
    </div>
  )
}
