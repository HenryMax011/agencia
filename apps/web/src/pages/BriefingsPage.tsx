import {
  BRIEFING_TYPES,
  type Briefing,
  type BriefingStatus,
  type BriefingType,
} from '@agencyos/shared'
import {
  Camera,
  ClipboardList,
  Copy,
  FileText,
  LayoutTemplate,
  Palette,
  Share2,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { useMemo, useState, type ComponentType } from 'react'
import { Modal } from '@/components/Modal'
import { PageHeader } from '@/components/PageHeader'
import { Badge, Button, EmptyState, Panel } from '@/components/ui'
import { useAgency } from '@/data/store'

const statusTone = {
  draft: 'default',
  sent: 'accent',
  in_progress: 'warn',
  completed: 'success',
} as const

const statusLabel = {
  draft: 'Rascunho',
  sent: 'Enviado',
  in_progress: 'Em preenchimento',
  completed: 'Concluído',
} as const

const TYPE_ICONS: Record<BriefingType, ComponentType<{ size?: number; className?: string }>> = {
  logo: Palette,
  landing: LayoutTemplate,
  social: Share2,
  branding: Sparkles,
  video: Camera,
  other: FileText,
}

type CreateStep = 'type' | 'details'

export function BriefingsPage() {
  const { briefings, deals, leads, createBriefing, updateBriefing, deleteBriefing } = useAgency()
  const [createOpen, setCreateOpen] = useState(false)
  const [step, setStep] = useState<CreateStep>('type')
  const [selectedType, setSelectedType] = useState<BriefingType | null>(null)
  const [title, setTitle] = useState('')
  const [dealId, setDealId] = useState('')
  const [activeId, setActiveId] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const active = useMemo(
    () => briefings.find((item) => item.id === activeId) ?? null,
    [briefings, activeId],
  )

  const typeLabel = (type: BriefingType) =>
    BRIEFING_TYPES.find((item) => item.id === type)?.label ?? type

  const openCreate = () => {
    setStep('type')
    setSelectedType(null)
    setTitle('')
    setDealId('')
    setCreateOpen(true)
  }

  const closeCreate = () => {
    setCreateOpen(false)
    setStep('type')
    setSelectedType(null)
  }

  const continueFromType = () => {
    if (!selectedType) return
    const label = typeLabel(selectedType)
    setTitle(`Briefing ${label}`)
    setStep('details')
  }

  const submitCreate = () => {
    if (!selectedType || !title.trim()) return
    const created = createBriefing({
      title,
      type: selectedType,
      deal_id: dealId || null,
      status: 'draft',
    })
    closeCreate()
    setActiveId(created.id)
  }

  const copyToken = async (briefing: Briefing) => {
    const token = briefing.public_token
    if (!token) return
    const url = `${window.location.origin}/b/${token}`
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      /* ignore */
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Descoberta"
        title="Briefings"
        description="Formulários vinculados às negociações e clientes."
        action={
          <Button variant="primary" onClick={openCreate}>
            <ClipboardList size={15} />
            Novo briefing
          </Button>
        }
      />

      {briefings.length === 0 ? (
        <Panel className="frame">
          <EmptyState
            title="Nenhum briefing criado"
            description="Escolha o tipo de briefing e vincule a um deal para coletar o contexto do cliente."
            action={
              <Button variant="primary" onClick={openCreate}>
                Novo briefing
              </Button>
            }
          />
        </Panel>
      ) : (
        <div className="stagger grid gap-3 lg:grid-cols-2">
          {briefings.map((briefing) => {
            const Icon = TYPE_ICONS[briefing.type] ?? FileText
            return (
              <button
                key={briefing.id}
                type="button"
                className="briefing-card text-left"
                onClick={() => setActiveId(briefing.id)}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="briefing-card-icon">
                      <Icon size={18} />
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-display text-xl font-bold tracking-tight text-bone">
                        {briefing.title}
                      </h3>
                      <p className="mt-1 text-xs text-muted">{typeLabel(briefing.type)}</p>
                      <p className="mt-2 text-sm text-muted">
                        Token público:{' '}
                        <span className="font-medium text-accent">
                          {briefing.public_token ?? '—'}
                        </span>
                      </p>
                    </div>
                  </div>
                  <Badge tone={statusTone[briefing.status]}>
                    {statusLabel[briefing.status]}
                  </Badge>
                </div>
              </button>
            )
          })}
        </div>
      )}

      <Modal
        open={createOpen}
        title={step === 'type' ? 'Selecione o Tipo de Briefing' : 'Detalhes do briefing'}
        onClose={closeCreate}
        wide
        footer={
          step === 'type' ? (
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={closeCreate}>
                Cancelar
              </Button>
              <Button variant="primary" disabled={!selectedType} onClick={continueFromType}>
                Continuar
              </Button>
            </div>
          ) : (
            <div className="flex justify-between gap-2">
              <Button variant="ghost" onClick={() => setStep('type')}>
                Voltar
              </Button>
              <div className="flex gap-2">
                <Button variant="ghost" onClick={closeCreate}>
                  Cancelar
                </Button>
                <Button
                  variant="primary"
                  disabled={!title.trim() || !selectedType}
                  onClick={submitCreate}
                >
                  Criar briefing
                </Button>
              </div>
            </div>
          )
        }
      >
        {step === 'type' ? (
          <div className="briefing-type-grid">
            {BRIEFING_TYPES.map((item) => {
              const Icon = TYPE_ICONS[item.id]
              const activeType = selectedType === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`briefing-type-card ${activeType ? 'is-active' : ''}`}
                  onClick={() => setSelectedType(item.id)}
                >
                  <span className="briefing-type-icon">
                    <Icon size={20} />
                  </span>
                  <span className="briefing-type-copy">
                    <strong>{item.label}</strong>
                    <span>{item.blurb}</span>
                  </span>
                </button>
              )
            })}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="rounded-xl border border-line bg-black/20 px-3 py-2 text-sm text-muted">
              Tipo:{' '}
              <span className="font-semibold text-accent">
                {selectedType ? typeLabel(selectedType) : '—'}
              </span>
            </div>
            <label className="block space-y-1.5">
              <span className="text-xs tracking-[0.14em] text-muted uppercase">Título *</span>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="field"
                placeholder="Briefing Empresa X"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs tracking-[0.14em] text-muted uppercase">
                Deal vinculado
              </span>
              <select
                value={dealId}
                onChange={(e) => setDealId(e.target.value)}
                className="field"
              >
                <option value="">Sem deal</option>
                {deals.map((deal) => {
                  const lead = leads.find((item) => item.id === deal.lead_id)
                  return (
                    <option key={deal.id} value={deal.id}>
                      {deal.title}
                      {lead ? ` — ${lead.company_name}` : ''}
                    </option>
                  )
                })}
              </select>
            </label>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(active)}
        title={active?.title ?? 'Briefing'}
        onClose={() => setActiveId(null)}
        wide
        footer={
          active ? (
            <div className="flex flex-wrap justify-between gap-2">
              <Button
                variant="danger"
                onClick={() => {
                  if (confirm('Excluir este briefing?')) {
                    deleteBriefing(active.id)
                    setActiveId(null)
                  }
                }}
              >
                <Trash2 size={14} />
                Excluir
              </Button>
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" onClick={() => void copyToken(active)}>
                  <Copy size={14} />
                  {copied ? 'Link copiado' : 'Copiar link'}
                </Button>
                <Button variant="ghost" onClick={() => setActiveId(null)}>
                  Fechar
                </Button>
              </div>
            </div>
          ) : null
        }
      >
        {active ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={statusTone[active.status]}>{statusLabel[active.status]}</Badge>
              <Badge tone="accent">{typeLabel(active.type)}</Badge>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <span className="text-xs tracking-[0.14em] text-muted uppercase">Status</span>
                <select
                  value={active.status}
                  onChange={(e) =>
                    updateBriefing(active.id, { status: e.target.value as BriefingStatus })
                  }
                  className="field"
                >
                  {(Object.keys(statusLabel) as BriefingStatus[]).map((status) => (
                    <option key={status} value={status}>
                      {statusLabel[status]}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs tracking-[0.14em] text-muted uppercase">Tipo</span>
                <select
                  value={active.type}
                  onChange={(e) =>
                    updateBriefing(active.id, { type: e.target.value as BriefingType })
                  }
                  className="field"
                >
                  {BRIEFING_TYPES.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1.5 sm:col-span-2">
                <span className="text-xs tracking-[0.14em] text-muted uppercase">Título</span>
                <input
                  value={active.title}
                  onChange={(e) => updateBriefing(active.id, { title: e.target.value })}
                  className="field"
                />
              </label>

              <label className="block space-y-1.5 sm:col-span-2">
                <span className="text-xs tracking-[0.14em] text-muted uppercase">
                  Deal vinculado
                </span>
                <select
                  value={active.deal_id ?? ''}
                  onChange={(e) =>
                    updateBriefing(active.id, { deal_id: e.target.value || null })
                  }
                  className="field"
                >
                  <option value="">Sem deal</option>
                  {deals.map((deal) => {
                    const lead = leads.find((item) => item.id === deal.lead_id)
                    return (
                      <option key={deal.id} value={deal.id}>
                        {deal.title}
                        {lead ? ` — ${lead.company_name}` : ''}
                      </option>
                    )
                  })}
                </select>
              </label>
            </div>

            <div className="rounded-xl border border-line bg-black/25 px-4 py-3 text-sm">
              <p className="text-xs tracking-[0.14em] text-muted uppercase">Link público</p>
              <p className="mt-1 break-all font-medium text-accent">
                {active.public_token
                  ? `${window.location.origin}/b/${active.public_token}`
                  : 'Sem token'}
              </p>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}
