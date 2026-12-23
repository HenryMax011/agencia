import {
  DEAL_PRIORITIES,
  DEAL_PRODUCTS,
  DEAL_SOURCES,
  type DealPriority,
  type LeadStatus,
  type SalesDeal,
} from '@agencyos/shared'
import {
  Calendar,
  ChartNoAxesColumn,
  Filter,
  LayoutGrid,
  List,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Table2,
  Trash2,
  UserRound,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Modal } from '@/components/Modal'
import { Button } from '@/components/ui'
import { useAgency } from '@/data/store'

type BoardView = 'board' | 'table' | 'list' | 'graph'

const BOARD_STAGES: { status: LeadStatus; label: string; accent: string }[] = [
  { status: 'qualified', label: 'Qualificação', accent: '#c8f531' },
  { status: 'contacted', label: 'Contato', accent: '#7dd3fc' },
  { status: 'negotiating', label: 'Negociação', accent: '#f5c14a' },
  { status: 'preview_shown', label: 'Contrato', accent: '#a8b0c0' },
  { status: 'won', label: 'Fechado', accent: '#5ee9a2' },
]

const BOARD_STATUS = BOARD_STAGES.map((s) => s.status)

const PRIORITY_LABEL: Record<DealPriority, string> = {
  low: 'Baixa',
  medium: 'Média',
  high: 'Alta',
}

function boardColumn(stage: LeadStatus): LeadStatus | null {
  if (BOARD_STATUS.includes(stage)) return stage
  if (stage === 'awaiting_approval' || stage === 'briefing_sent') return 'preview_shown'
  if (stage === 'identified') return 'qualified'
  return null
}

function daysSince(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)))
}

function weightedValue(deal: SalesDeal, score: number | null) {
  if (!deal.value) return 0
  const weight =
    deal.probability != null
      ? Math.min(1, Math.max(0, deal.probability / 100))
      : Math.min(1, Math.max(0.35, (score ?? 60) / 100))
  return Math.round(deal.value * weight)
}

function money(n: number) {
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })
}

function formatDate(iso: string | null) {
  if (!iso) return '—'
  const [y, m, d] = iso.split('-')
  if (!y || !m || !d) return iso
  return `${d}/${m}/${y}`
}

type DealFormState = {
  leadId: string
  title: string
  value: string
  stage: LeadStatus
  priority: DealPriority
  probability: string
  expectedClose: string
  owner: string
  source: string
  product: string
  nextStep: string
  notes: string
}

const emptyForm = (leadId = '', stage: LeadStatus = 'qualified'): DealFormState => ({
  leadId,
  title: '',
  value: '',
  stage,
  priority: 'medium',
  probability: '',
  expectedClose: '',
  owner: '',
  source: 'Prospecção',
  product: '',
  nextStep: '',
  notes: '',
})

export function CrmPage() {
  const { deals, leads, clients, createDeal, updateDeal, updateDealStage, deleteDeal } =
    useAgency()

  const contactFor = (leadId: string) => {
    const client = clients.find((item) => item.lead_id === leadId)
    const lead = leads.find((item) => item.id === leadId)
    return client?.contact_name || lead?.company_name || 'Sem contato'
  }

  const [view, setView] = useState<BoardView>('board')
  const [query, setQuery] = useState('')
  const [filterOpen, setFilterOpen] = useState(false)
  const [hotOnly, setHotOnly] = useState(false)
  const [priorityFilter, setPriorityFilter] = useState<DealPriority | 'all'>('all')
  const [ownerFilter, setOwnerFilter] = useState('all')
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [dropStage, setDropStage] = useState<LeadStatus | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [form, setForm] = useState<DealFormState>(emptyForm())

  const owners = useMemo(() => {
    const set = new Set<string>()
    for (const deal of deals) if (deal.owner) set.add(deal.owner)
    return [...set].sort()
  }, [deals])

  const boardDeals = useMemo(() => {
    const q = query.trim().toLowerCase()
    return deals.filter((deal) => {
      const column = boardColumn(deal.stage)
      if (!column) return false
      const lead = leads.find((item) => item.id === deal.lead_id)
      if (hotOnly && (lead?.score ?? 0) < 80) return false
      if (priorityFilter !== 'all' && deal.priority !== priorityFilter) return false
      if (ownerFilter !== 'all' && deal.owner !== ownerFilter) return false
      if (!q) return true
      const contact = contactFor(deal.lead_id)
      return [
        deal.title,
        lead?.company_name,
        contact,
        lead?.segment,
        deal.stage,
        deal.owner,
        deal.product,
        deal.source,
        deal.next_step,
        deal.notes,
      ]
        .filter(Boolean)
        .some((item) => String(item).toLowerCase().includes(q))
    })
  }, [deals, leads, clients, query, hotOnly, priorityFilter, ownerFilter])

  const columnData = useMemo(
    () =>
      BOARD_STAGES.map((stage) => {
        const columnDeals = boardDeals.filter((d) => boardColumn(d.stage) === stage.status)
        const gross = columnDeals.reduce((sum, d) => sum + (d.value ?? 0), 0)
        const weighted = columnDeals.reduce((sum, d) => {
          const lead = leads.find((item) => item.id === d.lead_id)
          return sum + weightedValue(d, lead?.score ?? null)
        }, 0)
        return { ...stage, deals: columnDeals, gross, weighted }
      }),
    [boardDeals, leads],
  )

  const maxGross = Math.max(1, ...columnData.map((s) => s.gross))
  const filtersActive = hotOnly || priorityFilter !== 'all' || ownerFilter !== 'all'

  const openAdd = (stage: LeadStatus = 'qualified') => {
    const lead = leads[0]
    setEditId(null)
    setForm({
      ...emptyForm(lead?.id ?? '', stage),
      title: lead ? `Proposta ${lead.company_name}` : '',
      owner: 'Henry',
    })
    setAddOpen(true)
  }

  const openEdit = (dealId: string) => {
    const deal = deals.find((item) => item.id === dealId)
    if (!deal) return
    setEditId(deal.id)
    setForm({
      leadId: deal.lead_id,
      title: deal.title,
      value: deal.value?.toString() ?? '',
      stage: boardColumn(deal.stage) ?? deal.stage,
      priority: deal.priority ?? 'medium',
      probability: deal.probability?.toString() ?? '',
      expectedClose: deal.expected_close_date ?? '',
      owner: deal.owner ?? '',
      source: deal.source ?? '',
      product: deal.product ?? '',
      nextStep: deal.next_step ?? '',
      notes: deal.notes ?? '',
    })
    setAddOpen(true)
  }

  const patchForm = <K extends keyof DealFormState>(key: K, value: DealFormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const submitDeal = () => {
    if (!form.leadId || !form.title.trim()) return
    const payload = {
      title: form.title,
      value: form.value === '' ? null : Number(form.value),
      stage: form.stage,
      priority: form.priority,
      probability: form.probability === '' ? null : Number(form.probability),
      expected_close_date: form.expectedClose || null,
      owner: form.owner || null,
      source: form.source || null,
      product: form.product || null,
      next_step: form.nextStep || null,
      notes: form.notes || null,
    }
    if (editId) updateDeal(editId, payload)
    else createDeal({ lead_id: form.leadId, ...payload })
    setAddOpen(false)
  }

  return (
    <div className="crm-page">
      <header className="crm-toolbar">
        <div className="crm-view-switch" role="tablist" aria-label="Visões do CRM">
          {(
            [
              ['board', LayoutGrid, 'Quadro'],
              ['table', Table2, 'Tabela'],
              ['list', List, 'Lista'],
              ['graph', ChartNoAxesColumn, 'Gráfico'],
            ] as const
          ).map(([id, Icon, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={view === id}
              className={view === id ? 'is-active' : ''}
              onClick={() => setView(id)}
            >
              <Icon size={13} />
              {label}
            </button>
          ))}
        </div>

        <label className="crm-search">
          <Search size={14} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar negócios, dono, produto..."
          />
        </label>

        <button
          type="button"
          className={`crm-filter-btn ${filtersActive || filterOpen ? 'is-on' : ''}`}
          onClick={() => setFilterOpen((v) => !v)}
        >
          <Filter size={13} />
          Filtrar
        </button>

        <div className="crm-org">
          <span>Organização</span>
          <strong>AgencyOS</strong>
        </div>

        <button type="button" className="crm-add-deal" onClick={() => openAdd('qualified')}>
          <Plus size={16} strokeWidth={2.5} />
          Novo negócio
        </button>
      </header>

      {filterOpen ? (
        <div className="crm-filters">
          <label className="crm-filter-field">
            <span>Prioridade</span>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as DealPriority | 'all')}
              className="field"
            >
              <option value="all">Todas</option>
              {DEAL_PRIORITIES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <label className="crm-filter-field">
            <span>Responsável</span>
            <select
              value={ownerFilter}
              onChange={(e) => setOwnerFilter(e.target.value)}
              className="field"
            >
              <option value="all">Todos</option>
              {owners.map((owner) => (
                <option key={owner} value={owner}>
                  {owner}
                </option>
              ))}
            </select>
          </label>
          <label className="crm-filter-check">
            <input
              type="checkbox"
              checked={hotOnly}
              onChange={(e) => setHotOnly(e.target.checked)}
            />
            Só leads quentes (score ≥ 80)
          </label>
          <Button
            variant="ghost"
            onClick={() => {
              setHotOnly(false)
              setPriorityFilter('all')
              setOwnerFilter('all')
            }}
          >
            Limpar
          </Button>
        </div>
      ) : null}

      {view === 'board' ? (
        <div className="crm-board-wrap">
          <div className="crm-board">
            {columnData.map((stage, index) => (
              <section
                key={stage.status}
                className={`crm-column ${dropStage === stage.status ? 'is-drop-target' : ''}`}
                style={{ ['--stage' as string]: stage.accent }}
                onDragOver={(event) => {
                  event.preventDefault()
                  setDropStage(stage.status)
                }}
                onDragLeave={() =>
                  setDropStage((current) => (current === stage.status ? null : current))
                }
                onDrop={(event) => {
                  event.preventDefault()
                  const dealId = event.dataTransfer.getData('text/deal-id') || draggingId
                  if (dealId) updateDealStage(dealId, stage.status)
                  setDraggingId(null)
                  setDropStage(null)
                }}
              >
                <header className="crm-col-head">
                  <div className="crm-col-head-top">
                    <span className="crm-col-index">{String(index + 1).padStart(2, '0')}</span>
                    <span className="crm-col-count">{stage.deals.length}</span>
                  </div>
                  <h3 className="crm-col-title">{stage.label}</h3>
                  <div className="crm-col-rail" />
                </header>

                <div className="crm-lane">
                  <div className="crm-lane-body">
                    {stage.deals.length === 0 ? (
                      <button
                        type="button"
                        className="crm-empty"
                        onClick={() => openAdd(stage.status)}
                      >
                        Solte negócios aqui
                        <span>ou clique para adicionar</span>
                      </button>
                    ) : (
                      stage.deals.map((deal) => {
                        const lead = leads.find((item) => item.id === deal.lead_id)
                        const age = daysSince(deal.updated_at)

                        return (
                          <article
                            key={deal.id}
                            draggable
                            onDragStart={(event) => {
                              event.dataTransfer.setData('text/deal-id', deal.id)
                              event.dataTransfer.effectAllowed = 'move'
                              setDraggingId(deal.id)
                            }}
                            onDragEnd={() => {
                              setDraggingId(null)
                              setDropStage(null)
                            }}
                            className={`crm-card ${draggingId === deal.id ? 'is-dragging' : ''}`}
                          >
                            <div className="crm-card-actions">
                              <button
                                type="button"
                                aria-label="Editar"
                                onClick={() => openEdit(deal.id)}
                              >
                                <Pencil size={12} />
                              </button>
                              <button
                                type="button"
                                aria-label="Excluir"
                                onClick={() => {
                                  if (confirm('Excluir este negócio?')) deleteDeal(deal.id)
                                }}
                              >
                                <Trash2 size={12} />
                              </button>
                              <button
                                type="button"
                                aria-label="Assistente"
                                onClick={() => openEdit(deal.id)}
                              >
                                <Sparkles size={12} />
                              </button>
                            </div>

                            <div className="crm-card-top">
                              <h3>{deal.title}</h3>
                              <p>{contactFor(deal.lead_id)}</p>
                            </div>

                            <div className="crm-card-value">
                              <div>
                                <span className="crm-value-label">Valor estratégico</span>
                                <p className="crm-value">
                                  {deal.value != null ? money(deal.value) : 'R$ —'}
                                </p>
                              </div>
                              <div className="crm-card-meta">
                                <span className="crm-meta" title="Dias no estágio">
                                  {age}d
                                </span>
                                {deal.notes ? (
                                  <span className="crm-meta is-icon" title="Tem notas">
                                    <MessageSquare size={11} />
                                  </span>
                                ) : null}
                              </div>
                            </div>

                            <div className="crm-card-tags">
                              <span className={`crm-tag is-priority-${deal.priority}`}>
                                {PRIORITY_LABEL[deal.priority]}
                              </span>
                              {deal.product ? <span className="crm-tag">{deal.product}</span> : null}
                              {deal.probability != null ? (
                                <span className="crm-tag">{deal.probability}%</span>
                              ) : null}
                            </div>

                            <div className="crm-card-foot">
                              {deal.owner ? (
                                <span>
                                  <UserRound size={11} /> {deal.owner}
                                </span>
                              ) : null}
                              {deal.expected_close_date ? (
                                <span>
                                  <Calendar size={11} /> {formatDate(deal.expected_close_date)}
                                </span>
                              ) : null}
                            </div>

                            {deal.next_step ? (
                              <p className="crm-card-next">Próximo: {deal.next_step}</p>
                            ) : null}

                            {lead?.score != null ? (
                              <p className="crm-card-score">Score lead {lead.score}</p>
                            ) : null}
                          </article>
                        )
                      })
                    )}
                  </div>

                  <footer className="crm-footer">
                    <div>
                      <span>V. ponderado</span>
                      <strong>{money(stage.weighted)}</strong>
                    </div>
                    <div>
                      <span>Bruto</span>
                      <strong>{money(stage.gross)}</strong>
                    </div>
                  </footer>
                </div>
              </section>
            ))}
          </div>
        </div>
      ) : null}

      {view === 'table' || view === 'list' ? (
        <div className={view === 'list' ? 'crm-list' : 'table-shell crm-table'}>
          {view === 'list' ? (
            boardDeals.map((deal) => {
              const column = boardColumn(deal.stage)
              const stage = BOARD_STAGES.find((s) => s.status === column)
              return (
                <button
                  key={deal.id}
                  type="button"
                  className="crm-list-row"
                  onClick={() => openEdit(deal.id)}
                >
                  <span
                    className="crm-list-dot"
                    style={{ background: stage?.accent ?? '#64748b' }}
                  />
                  <div className="min-w-0 flex-1 text-left">
                    <p className="truncate font-semibold text-white">{deal.title}</p>
                    <p className="truncate text-xs text-[#8b93a5]">
                      {contactFor(deal.lead_id)} · {stage?.label}
                      {deal.owner ? ` · ${deal.owner}` : ''}
                    </p>
                  </div>
                  <span className={`crm-tag is-priority-${deal.priority}`}>
                    {PRIORITY_LABEL[deal.priority]}
                  </span>
                  <strong className="font-display text-lg text-white">
                    {deal.value != null ? money(deal.value) : '—'}
                  </strong>
                </button>
              )
            })
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-[1100px]">
                <thead>
                  <tr>
                    <th>Negócio</th>
                    <th>Contato</th>
                    <th>Estágio</th>
                    <th>Prioridade</th>
                    <th>Produto</th>
                    <th>Responsável</th>
                    <th>Fecha em</th>
                    <th>Valor</th>
                    <th>%</th>
                  </tr>
                </thead>
                <tbody>
                  {boardDeals.map((deal) => {
                    const column = boardColumn(deal.stage)
                    const stage = BOARD_STAGES.find((s) => s.status === column)
                    return (
                      <tr key={deal.id} onClick={() => openEdit(deal.id)}>
                        <td className="font-medium text-white">{deal.title}</td>
                        <td className="text-muted">{contactFor(deal.lead_id)}</td>
                        <td>
                          <span
                            className="crm-stage-pill"
                            style={{ ['--stage' as string]: stage?.accent }}
                          >
                            {stage?.label}
                          </span>
                        </td>
                        <td>{PRIORITY_LABEL[deal.priority]}</td>
                        <td className="text-muted">{deal.product ?? '—'}</td>
                        <td className="text-muted">{deal.owner ?? '—'}</td>
                        <td className="text-muted">{formatDate(deal.expected_close_date)}</td>
                        <td className="font-display font-bold text-white">
                          {deal.value != null ? money(deal.value) : '—'}
                        </td>
                        <td>{deal.probability != null ? `${deal.probability}%` : '—'}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : null}

      {view === 'graph' ? (
        <div className="crm-graph">
          {columnData.map((stage) => (
            <div key={stage.status} className="crm-graph-row">
              <div className="crm-graph-label">
                <span style={{ background: stage.accent }} />
                {stage.label}
              </div>
              <div className="crm-graph-track">
                <div
                  className="crm-graph-bar"
                  style={{
                    width: `${Math.max(6, (stage.gross / maxGross) * 100)}%`,
                    background: stage.accent,
                  }}
                />
              </div>
              <div className="crm-graph-meta">
                <strong>{money(stage.gross)}</strong>
                <span>
                  {stage.deals.length} {stage.deals.length === 1 ? 'negócio' : 'negócios'}
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      <Modal
        open={addOpen}
        title={editId ? 'Editar negócio' : 'Novo negócio'}
        onClose={() => setAddOpen(false)}
        wide
        footer={
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="ghost" onClick={() => setAddOpen(false)}>
              Cancelar
            </Button>
            <Button
              variant="primary"
              disabled={!leads.length || !form.leadId || !form.title.trim()}
              onClick={submitDeal}
            >
              {editId ? 'Salvar' : 'Criar negócio'}
            </Button>
          </div>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block space-y-1.5 sm:col-span-2">
            <span className="text-xs tracking-[0.14em] text-muted uppercase">Lead *</span>
            <select
              required
              value={form.leadId}
              disabled={Boolean(editId)}
              onChange={(e) => {
                const next = e.target.value
                patchForm('leadId', next)
                const lead = leads.find((item) => item.id === next)
                if (lead && !editId) patchForm('title', `Proposta ${lead.company_name}`)
              }}
              className="field"
            >
              <option value="" disabled>
                Selecione um lead
              </option>
              {leads.map((lead) => (
                <option key={lead.id} value={lead.id}>
                  {lead.company_name}
                  {lead.city ? ` · ${lead.city}` : ''}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5 sm:col-span-2">
            <span className="text-xs tracking-[0.14em] text-muted uppercase">Título *</span>
            <input
              required
              value={form.title}
              onChange={(e) => patchForm('title', e.target.value)}
              className="field"
              placeholder="Proposta Atelier Norte"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs tracking-[0.14em] text-muted uppercase">
              Valor estratégico
            </span>
            <input
              type="number"
              min={0}
              value={form.value}
              onChange={(e) => patchForm('value', e.target.value)}
              className="field"
              placeholder="9500"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs tracking-[0.14em] text-muted uppercase">
              Probabilidade (%)
            </span>
            <input
              type="number"
              min={0}
              max={100}
              value={form.probability}
              onChange={(e) => patchForm('probability', e.target.value)}
              className="field"
              placeholder="60"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs tracking-[0.14em] text-muted uppercase">Estágio</span>
            <select
              value={form.stage}
              onChange={(e) => patchForm('stage', e.target.value as LeadStatus)}
              className="field"
            >
              {BOARD_STAGES.map((stage) => (
                <option key={stage.status} value={stage.status}>
                  {stage.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs tracking-[0.14em] text-muted uppercase">Prioridade</span>
            <select
              value={form.priority}
              onChange={(e) => patchForm('priority', e.target.value as DealPriority)}
              className="field"
            >
              {DEAL_PRIORITIES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs tracking-[0.14em] text-muted uppercase">Produto</span>
            <select
              value={form.product}
              onChange={(e) => patchForm('product', e.target.value)}
              className="field"
            >
              <option value="">Opcional</option>
              {DEAL_PRODUCTS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs tracking-[0.14em] text-muted uppercase">Origem</span>
            <select
              value={form.source}
              onChange={(e) => patchForm('source', e.target.value)}
              className="field"
            >
              <option value="">Opcional</option>
              {DEAL_SOURCES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs tracking-[0.14em] text-muted uppercase">Responsável</span>
            <input
              value={form.owner}
              onChange={(e) => patchForm('owner', e.target.value)}
              className="field"
              placeholder="Henry"
              list="crm-owners"
            />
            <datalist id="crm-owners">
              {owners.map((owner) => (
                <option key={owner} value={owner} />
              ))}
            </datalist>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs tracking-[0.14em] text-muted uppercase">
              Previsão de fechamento
            </span>
            <input
              type="date"
              value={form.expectedClose}
              onChange={(e) => patchForm('expectedClose', e.target.value)}
              className="field"
            />
          </label>

          <label className="block space-y-1.5 sm:col-span-2">
            <span className="text-xs tracking-[0.14em] text-muted uppercase">Próximo passo</span>
            <input
              value={form.nextStep}
              onChange={(e) => patchForm('nextStep', e.target.value)}
              className="field"
              placeholder="Ex.: Enviar proposta comercial"
            />
          </label>

          <label className="block space-y-1.5 sm:col-span-2">
            <span className="text-xs tracking-[0.14em] text-muted uppercase">Notas</span>
            <textarea
              value={form.notes}
              onChange={(e) => patchForm('notes', e.target.value)}
              className="field min-h-[88px] resize-y"
              placeholder="Contexto, objeções, preferências do cliente..."
            />
          </label>
        </div>
      </Modal>
    </div>
  )
}
