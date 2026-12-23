import { LEAD_PIPELINE } from '@agencyos/shared'
import {
  ArrowUpRight,
  BriefcaseBusiness,
  FolderKanban,
  Radar,
  Sparkles,
  Wallet,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageHeader } from '@/components/PageHeader'
import { StatCard } from '@/components/StatCard'
import { Badge, Button, Panel, SectionTitle } from '@/components/ui'
import { useAgency } from '@/data/store'
import { useAuth } from '@/data/auth'

export function DashboardPage() {
  const { cloudEnabled } = useAuth()
  const { leads, deals, briefings, projects, resetDemoData, cloudMode, ready } = useAgency()
  const openDeals = deals.filter((d) => !['delivered', 'lost'].includes(d.stage)).length
  const pipelineValue = deals.reduce((sum, deal) => sum + (deal.value ?? 0), 0)
  const hotLeads = leads.filter((lead) => (lead.score ?? 0) >= 80)
  const recentLeads = [...leads]
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
    .slice(0, 5)
  const coverage = Math.min(100, Math.round((hotLeads.length / Math.max(leads.length, 1)) * 100))

  return (
    <div>
      <section className="animate-rise relative mb-8 overflow-hidden rounded-[1.6rem] border border-line bg-[#090a0c]">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_20%,rgba(200,245,49,0.16),transparent_35%),radial-gradient(circle_at_85%_10%,rgba(125,211,252,0.12),transparent_30%)]" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-1/2 bg-[linear-gradient(120deg,transparent,rgba(255,255,255,0.02))]" />
        <div className="relative grid gap-6 p-6 lg:grid-cols-[1.3fr_0.7fr] lg:p-8">
          <div>
            <Badge tone="accent">AgencyOS · Fase 1</Badge>
            <h1 className="mt-4 font-display text-4xl leading-[0.95] font-extrabold tracking-tight text-bone sm:text-6xl">
              A máquina de
              <br />
              <span className="text-accent">fechar sites</span>
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
              Do lead frio à prévia cinematográfica — um sistema interno para prospectar,
              negociar e entregar com ritmo de agência.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Link to="/prospeccao/nova" className="btn btn-primary">
                <Radar size={15} />
                Começar prospecção
              </Link>
              <Link to="/crm" className="btn btn-secondary">
                Abrir pipeline
              </Link>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center gap-4 rounded-[1.25rem] border border-line/80 bg-black/30 p-5">
            <div className="ring-stat" style={{ ['--p' as string]: coverage }}>
              <div className="text-center">
                <p className="font-display text-3xl font-bold text-accent">{coverage}%</p>
                <p className="text-[10px] tracking-[0.14em] text-muted uppercase">Hot mix</p>
              </div>
            </div>
            <p className="text-center text-xs text-muted">
              {hotLeads.length} leads quentes de {leads.length} na base
            </p>
          </div>
        </div>
      </section>

      <PageHeader
        eyebrow="Visão geral"
        title="Dashboard"
        description="Pulso comercial e produção em um único painel."
        action={
          <>
            {!cloudMode ? (
              <Button
                variant="ghost"
                onClick={() => {
                  if (confirm('Restaurar dados de demonstração?')) resetDemoData()
                }}
              >
                Reset demo
              </Button>
            ) : (
              <Button variant="ghost" onClick={() => void resetDemoData()}>
                Recarregar cloud
              </Button>
            )}
            <Badge tone={cloudMode ? 'success' : cloudEnabled ? 'warn' : 'warn'}>
              {!ready ? 'Sync…' : cloudMode ? 'Cloud sync' : cloudEnabled ? 'Login cloud' : 'Local mode'}
            </Badge>
          </>
        }
      />

      <div className="stagger grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Leads ativos"
          value={String(leads.length)}
          hint="Na base atual"
          icon={<Radar size={14} />}
          trend="Live"
        />
        <StatCard
          label="Negociações"
          value={String(openDeals)}
          hint="Pipeline aberto"
          icon={<BriefcaseBusiness size={14} />}
        />
        <StatCard
          label="Valor em pipeline"
          value={`R$ ${pipelineValue.toLocaleString('pt-BR')}`}
          hint="Potencial comercial"
          icon={<Wallet size={14} />}
        />
        <StatCard
          label="Projetos"
          value={String(projects.length)}
          hint={`${briefings.length} briefings`}
          icon={<FolderKanban size={14} />}
        />
      </div>

      <section className="mt-6 grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
        <Panel className="frame animate-rise p-5">
          <SectionTitle
            title="Leads em movimento"
            hint="Atualizados recentemente"
            action={
              <Link to="/prospeccao" className="btn btn-ghost px-2 text-xs">
                Ver todos <ArrowUpRight size={14} />
              </Link>
            }
          />
          <div className="space-y-2">
            {recentLeads.map((lead, index) => (
              <div
                key={lead.id}
                className="group flex items-center justify-between gap-3 rounded-2xl border border-line/70 bg-black/25 px-3.5 py-3.5 transition hover:border-accent/30 hover:bg-accent/[0.04]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-panel font-display text-sm font-bold text-accent">
                    {String(index + 1).padStart(2, '0')}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-text">{lead.company_name}</p>
                    <p className="truncate text-xs text-muted">
                      {[lead.segment, lead.country, lead.city].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="font-display text-lg font-bold text-accent">
                    {lead.score ?? '—'}
                  </span>
                  <Badge>{lead.status}</Badge>
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <div className="space-y-4">
          <Panel className="frame animate-rise p-5">
            <SectionTitle title="Pipeline heat" hint="Distribuição por estágio" />
            <ul className="space-y-3">
              {LEAD_PIPELINE.filter((s) => s.status !== 'lost')
                .slice(0, 6)
                .map((stage) => {
                  const count = leads.filter((lead) => lead.status === stage.status).length
                  const width = leads.length ? Math.max(10, (count / leads.length) * 100) : 10
                  return (
                    <li key={stage.status} className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted">{stage.label}</span>
                        <span className="font-semibold text-text">{count}</span>
                      </div>
                      <div className="meter">
                        <span style={{ width: `${width}%` }} />
                      </div>
                    </li>
                  )
                })}
            </ul>
          </Panel>

          <Panel className="relative overflow-hidden p-5">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(200,245,49,0.12),transparent_45%)]" />
            <div className="relative">
              <Badge tone="accent">
                <Sparkles size={12} /> Next
              </Badge>
              <h3 className="mt-3 font-display text-2xl font-bold text-text">AI Studio</h3>
              <p className="mt-2 text-sm text-muted">
                Em breve: gerar prévias cinematográficas e institucionais direto do briefing.
              </p>
              <Link to="/projetos" className="btn btn-secondary mt-4">
                Ver projetos
              </Link>
            </div>
          </Panel>
        </div>
      </section>
    </div>
  )
}
