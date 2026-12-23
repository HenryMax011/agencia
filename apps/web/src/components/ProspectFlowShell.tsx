import { ArrowLeft, X } from 'lucide-react'
import { Link, Outlet, useLocation, useParams } from 'react-router-dom'
import { LEAD_FLOW_STEPS, type LeadFlowStep } from '@/lib/leadFlow'

export function ProspectFlowShell() {
  const location = useLocation()
  const { leadId } = useParams()
  const isSearch = location.pathname.includes('/buscar')
  const isLeadFlow = location.pathname.includes('/fluxo') || Boolean(leadId)

  const flowStep = location.pathname.split('/').pop() as LeadFlowStep | undefined
  const stepMeta = LEAD_FLOW_STEPS.find((item) => item.id === flowStep)

  const stepNumber = stepMeta
    ? LEAD_FLOW_STEPS.findIndex((item) => item.id === flowStep) + 1
    : 0

  const kicker = isLeadFlow
    ? stepNumber
      ? `Página ${String(stepNumber).padStart(2, '0')} de 04`
      : 'Pipeline do lead'
    : isSearch
      ? 'Busca em andamento'
      : 'Fluxo dedicado'
  const title = isLeadFlow
    ? stepMeta
      ? `Pipeline · ${stepMeta.label}`
      : 'Pipeline do lead'
    : isSearch
      ? 'Resultados da prospecção'
      : 'Nova prospecção'

  return (
    <div className="prospect-flow">
      <header className="prospect-flow-bar">
        <div className="flex items-center gap-3">
          <Link to="/prospeccao" className="prospect-flow-back" aria-label="Fechar e voltar">
            <X size={16} />
          </Link>
          <div>
            <p className="text-[10px] font-semibold tracking-[0.18em] text-muted uppercase">
              {kicker}
            </p>
            <p className="font-display text-lg font-bold tracking-tight text-bone">{title}</p>
          </div>
        </div>
        <Link to="/prospeccao" className="prospect-flow-link">
          <ArrowLeft size={14} />
          Base de leads
        </Link>
      </header>

      <main className="prospect-flow-main prospect-flow-main-wide">
        <Outlet />
      </main>
    </div>
  )
}
