import { LEAD_PIPELINE, PROSPECT_COUNTRIES, PROSPECT_SEGMENTS, type Lead } from '@agencyos/shared'
import { ArrowRight, CheckCircle2, Loader2, Pencil, Radar, Search, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { CountryFlag } from '@/components/CountryFlag'
import { LeadForm, type LeadFormValues } from '@/components/LeadForm'
import { Modal } from '@/components/Modal'
import { Badge, Button, EmptyState, Panel } from '@/components/ui'
import { useAgency } from '@/data/store'
import { PROSPECT_SOURCE_LABEL, runProspection, type ProspectHit } from '@/lib/prospector'
import { loadProspectSetup } from '@/lib/prospectSetup'

type Tab = 'results' | 'saved'

type HitFilter = 'all' | 'hot' | 'no-site' | 'phone'

const HIT_FILTERS: { id: HitFilter; label: string; match: (hit: ProspectHit) => boolean }[] = [
  { id: 'all', label: 'Todas', match: () => true },
  { id: 'hot', label: 'Quentes (80+)', match: (hit) => hit.score >= 80 },
  { id: 'no-site', label: 'Sem site', match: (hit) => !hit.website_url },
  { id: 'phone', label: 'Com telefone', match: (hit) => Boolean(hit.phone) },
]

function leadKey(name: string, city: string | null | undefined) {
  return `${name.toLowerCase()}|${city ?? ''}`
}

export function ProspectionRunPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { leads, createLead, updateLead, deleteLead } = useAgency()

  const setup = useMemo(() => loadProspectSetup(), [])
  const segmentId = params.get('segment') || ''
  const countryCode = params.get('country') || setup.countryCode || 'BR'
  const city = params.get('city') || setup.city || ''
  const customLabel = params.get('label') || ''

  const segment = PROSPECT_SEGMENTS.find((item) => item.id === segmentId)
  const country = PROSPECT_COUNTRIES.find((item) => item.code === countryCode)
  const segmentLabel = segment?.label || customLabel || 'Negócio'

  const [running, setRunning] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [hits, setHits] = useState<ProspectHit[]>([])
  const [selected, setSelected] = useState<Record<string, boolean>>({})
  const [statusText, setStatusText] = useState('Mapeando empresas com alta chance de negócio...')
  const [tab, setTab] = useState<Tab>('results')
  const [hitFilter, setHitFilter] = useState<HitFilter>('all')
  const [hitQuery, setHitQuery] = useState('')
  const [importNotice, setImportNotice] = useState<{ count: number; firstId: string | null } | null>(
    null,
  )
  const [editing, setEditing] = useState<Lead | null>(null)
  const [query, setQuery] = useState('')
  const abortRef = useRef<AbortController | null>(null)

  const savedKeys = useMemo(
    () => new Set(leads.map((lead) => leadKey(lead.company_name, lead.city))),
    [leads],
  )
  const isSaved = (hit: ProspectHit) => savedKeys.has(leadKey(hit.company_name, hit.city))

  const selectedHits = hits.filter((hit) => selected[hit.external_id] && !isSaved(hit))

  const visibleHits = useMemo(() => {
    const match = HIT_FILTERS.find((item) => item.id === hitFilter)?.match ?? (() => true)
    const q = hitQuery.trim().toLowerCase()
    return hits.filter(
      (hit) => match(hit) && (!q || hit.company_name.toLowerCase().includes(q)),
    )
  }, [hits, hitFilter, hitQuery])

  const selectableVisible = visibleHits.filter(
    (hit) => !savedKeys.has(leadKey(hit.company_name, hit.city)),
  )
  const allVisibleSelected =
    selectableVisible.length > 0 && selectableVisible.every((hit) => selected[hit.external_id])
  const someVisibleSelected = selectableVisible.some((hit) => selected[hit.external_id])

  const filteredLeads = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return leads
    return leads.filter((lead) =>
      [lead.company_name, lead.segment, lead.country, lead.city, lead.status]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q)),
    )
  }, [leads, query])

  useEffect(() => {
    if (!segmentId || (!segment && segmentId !== 'custom')) {
      navigate('/prospeccao/nova', { replace: true })
      return
    }
    if (segmentId === 'custom' && !customLabel.trim()) {
      navigate('/prospeccao/nova', { replace: true })
      return
    }

    const controller = new AbortController()
    abortRef.current = controller

    setRunning(true)
    setError(null)
    setHits([])
    setSelected({})
    setImportNotice(null)
    setStatusText(
      `Buscando ${segmentLabel.toLowerCase()} em ${city || country?.label || countryCode}...`,
    )

    void runProspection({
      segmentId,
      countryCode,
      city: city || undefined,
      customLabel: customLabel || undefined,
      limit: 30,
      signal: controller.signal,
    })
      .then(({ source, hits: results }) => {
        if (controller.signal.aborted) return
        setHits(results)
        setSelected(
          Object.fromEntries(
            results.filter((hit) => hit.score >= 75).map((hit) => [hit.external_id, true]),
          ),
        )
        setStatusText(
          results.length
            ? `${results.length} empresas encontradas no ${PROSPECT_SOURCE_LABEL[source]} · priorizando alta chance`
            : `Nenhuma empresa encontrada no ${PROSPECT_SOURCE_LABEL[source]} com esses filtros`,
        )
      })
      .catch((err) => {
        if ((err as Error).name === 'AbortError') return
        setError((err as Error).message || 'Não foi possível concluir a prospecção.')
        setStatusText('')
      })
      .finally(() => {
        if (!controller.signal.aborted) setRunning(false)
      })

    return () => controller.abort()
  }, [segmentId, countryCode, city, customLabel, segment, segmentLabel, country, navigate])

  const toggleHit = (hit: ProspectHit) => {
    if (isSaved(hit)) return
    setSelected((prev) => ({ ...prev, [hit.external_id]: !prev[hit.external_id] }))
  }

  const setVisibleSelection = (checked: boolean) => {
    setSelected((prev) => ({
      ...prev,
      ...Object.fromEntries(selectableVisible.map((hit) => [hit.external_id, checked])),
    }))
  }

  const importSelected = () => {
    const existing = new Set(savedKeys)
    let imported = 0
    let firstId: string | null = null
    for (const hit of selectedHits) {
      const key = leadKey(hit.company_name, hit.city)
      if (existing.has(key)) continue
      const created = createLead({
        company_name: hit.company_name,
        segment: hit.segment,
        country: hit.country,
        city: hit.city ?? undefined,
        region: hit.region ?? undefined,
        website_url: hit.website_url ?? undefined,
        score: hit.score,
        status: hit.score >= 80 ? 'qualified' : 'identified',
        notes: [
          `Prospecção ${PROSPECT_SOURCE_LABEL[hit.source]} · ${hit.country}`,
          hit.opportunity,
          hit.address ? `Endereço: ${hit.address}` : null,
          hit.phone ? `Tel: ${hit.phone}` : null,
          hit.email ? `E-mail: ${hit.email}` : null,
          hit.rating != null
            ? `Google: nota ${hit.rating.toFixed(1)} (${hit.reviews ?? 0} avaliações)`
            : null,
          hit.maps_url ? `Maps: ${hit.maps_url}` : null,
        ]
          .filter(Boolean)
          .join('\n'),
      })
      if (!firstId) firstId = created.id
      existing.add(key)
      imported += 1
    }
    setImportNotice({ count: imported, firstId })
  }

  const persist = (values: LeadFormValues, id?: string) => {
    const payload = {
      company_name: values.company_name,
      segment: values.segment,
      country: values.country,
      city: values.city,
      region: values.region,
      website_url: values.website_url,
      score: values.score === '' ? null : Number(values.score),
      status: values.status,
      notes: values.notes,
    }
    if (id) updateLead(id, payload)
    else createLead(payload)
  }

  const labelFor = (status: Lead['status']) =>
    LEAD_PIPELINE.find((item) => item.status === status)?.label ?? status

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-3xl font-extrabold tracking-tight text-bone sm:text-4xl">
            {segmentLabel}
          </h2>
          <p className="mt-1 flex items-center gap-2 text-sm text-muted">
            {country ? <CountryFlag code={country.code} label={country.label} size={20} /> : null}
            <span>
              {country?.label}
              {city ? ` · ${city}` : ''}
            </span>
          </p>
        </div>
        <Button variant="secondary" onClick={() => navigate('/prospeccao/nova')}>
          <Radar size={15} />
          Trocar tipo
        </Button>
      </div>

      {running || error ? (
        <Panel
          className={`mb-4 px-4 py-3 text-sm ${error ? 'border-danger/40' : 'border-accent/30'}`}
        >
          {running ? (
            <p className="flex items-center gap-2 text-accent">
              <Loader2 size={16} className="animate-spin" />
              <span className="animate-pulse-soft">{statusText}</span>
            </p>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-danger">{error}</p>
              <Button variant="secondary" onClick={() => navigate('/prospeccao/nova')}>
                Voltar e tentar de novo
              </Button>
            </div>
          )}
        </Panel>
      ) : null}

      {importNotice ? (
        <Panel className="mb-4 flex flex-wrap items-center justify-between gap-3 border-success/30 px-4 py-3 text-sm">
          <p className="flex items-center gap-2 text-success">
            <CheckCircle2 size={16} />
            {importNotice.count
              ? `${importNotice.count} leads importados para a base.`
              : 'Nenhum lead novo — as selecionadas já estavam na base.'}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setTab('saved')}>
              Ver leads salvos
            </Button>
            {importNotice.firstId ? (
              <Button
                variant="primary"
                onClick={() => navigate(`/leads/${importNotice.firstId}/fluxo/mensagem`)}
              >
                Abrir fluxo (mensagem)
                <ArrowRight size={14} />
              </Button>
            ) : null}
          </div>
        </Panel>
      ) : null}

      <div className="prospect-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'results'}
          className={`prospect-tab ${tab === 'results' ? 'is-active' : ''}`}
          onClick={() => setTab('results')}
        >
          Resultados da busca
          <span>{hits.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'saved'}
          className={`prospect-tab ${tab === 'saved' ? 'is-active' : ''}`}
          onClick={() => setTab('saved')}
        >
          Leads salvos
          <span>{leads.length}</span>
        </button>
      </div>

      {tab === 'results' ? (
        hits.length > 0 ? (
          <Panel className="overflow-hidden">
            <div className="flex flex-col gap-3 border-b border-line px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                {HIT_FILTERS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`prospect-chip ${hitFilter === item.id ? 'is-active' : ''}`}
                    onClick={() => setHitFilter(item.id)}
                  >
                    {item.label}
                    <span>{hits.filter(item.match).length}</span>
                  </button>
                ))}
                <div className="relative">
                  <Search
                    size={14}
                    className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
                  />
                  <input
                    value={hitQuery}
                    onChange={(e) => setHitQuery(e.target.value)}
                    className="field field-with-icon field-compact w-48"
                    placeholder="Filtrar por nome"
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-muted">
                  <strong className="text-text">{selectedHits.length}</strong> selecionadas
                </span>
                {selectedHits.length > 0 ? (
                  <Button variant="ghost" onClick={() => setSelected({})}>
                    Limpar
                  </Button>
                ) : null}
                <Button
                  variant="primary"
                  onClick={importSelected}
                  disabled={selectedHits.length === 0}
                >
                  Importar {selectedHits.length || ''}
                </Button>
              </div>
            </div>

            <div className="table-shell prospect-results prospect-selectable rounded-none border-0">
              <div className="prospect-results-scroll">
                <table className="min-w-[820px]">
                  <thead>
                    <tr>
                      <th className="w-10">
                        <input
                          type="checkbox"
                          className="prospect-check"
                          aria-label="Selecionar todas visíveis"
                          checked={allVisibleSelected}
                          ref={(el) => {
                            if (el) el.indeterminate = someVisibleSelected && !allVisibleSelected
                          }}
                          disabled={selectableVisible.length === 0}
                          onChange={(e) => setVisibleSelection(e.target.checked)}
                        />
                      </th>
                      <th>Empresa</th>
                      <th>Cidade</th>
                      <th>Score</th>
                      <th>Oportunidade</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleHits.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-10 text-center text-sm text-muted">
                          Nenhuma empresa com esse filtro.
                        </td>
                      </tr>
                    ) : (
                      visibleHits.map((hit) => {
                        const saved = isSaved(hit)
                        const checked = !saved && Boolean(selected[hit.external_id])
                        return (
                          <tr
                            key={hit.external_id}
                            className={`${checked ? 'is-selected' : ''} ${saved ? 'is-saved' : ''}`}
                            onClick={() => toggleHit(hit)}
                          >
                            <td>
                              {saved ? (
                                <CheckCircle2 size={16} className="text-success" />
                              ) : (
                                <input
                                  type="checkbox"
                                  className="prospect-check"
                                  aria-label={`Selecionar ${hit.company_name}`}
                                  checked={checked}
                                  onClick={(e) => e.stopPropagation()}
                                  onChange={() => toggleHit(hit)}
                                />
                              )}
                            </td>
                            <td>
                              <p className="flex items-center gap-2 font-medium text-text">
                                {hit.company_name}
                                {saved ? <Badge tone="success">Salvo</Badge> : null}
                              </p>
                              <p className="mt-0.5 text-xs text-muted">
                                {hit.website_url ? (
                                  <a
                                    href={hit.website_url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="hover:text-text hover:underline"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    {hit.website_url.replace(/^https?:\/\/(www\.)?/, '')}
                                  </a>
                                ) : (
                                  'Sem site'
                                )}
                                {' · '}
                                {hit.phone ?? 'Sem telefone'}
                                {hit.maps_url ? (
                                  <>
                                    {' · '}
                                    <a
                                      href={hit.maps_url}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="text-accent hover:underline"
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      Maps
                                    </a>
                                  </>
                                ) : null}
                              </p>
                            </td>
                            <td className="text-muted">
                              {[hit.city, hit.region].filter(Boolean).join('/') || '—'}
                            </td>
                            <td>
                              <Badge tone={hit.score >= 80 ? 'success' : 'accent'}>
                                {hit.score}
                              </Badge>
                            </td>
                            <td className="text-xs text-muted">{hit.opportunity}</td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </Panel>
        ) : !running && !error ? (
          <Panel>
            <EmptyState
              title="Nenhum resultado"
              description={statusText || 'Tente outra cidade ou um tipo de negócio diferente.'}
              action={
                <Button variant="primary" onClick={() => navigate('/prospeccao/nova')}>
                  Nova busca
                </Button>
              }
            />
          </Panel>
        ) : null
      ) : (
        <Panel className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
            <div className="relative">
              <Search
                size={14}
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
              />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="field field-with-icon field-compact w-64"
                placeholder="Buscar leads salvos..."
              />
            </div>
            <span className="text-xs text-muted">Mais recentes primeiro</span>
          </div>

          <div className="table-shell prospect-results rounded-none border-0">
            <div className="prospect-results-scroll">
              <table className="min-w-[820px]">
                <thead>
                  <tr>
                    <th>Empresa</th>
                    <th>Segmento</th>
                    <th>Cidade</th>
                    <th>Score</th>
                    <th>Status</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLeads.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="!p-0">
                        <EmptyState
                          title="Nenhum lead na base"
                          description="Selecione empresas na aba Resultados e clique em Importar."
                        />
                      </td>
                    </tr>
                  ) : (
                    filteredLeads.map((lead) => (
                      <tr key={lead.id}>
                        <td>
                          <p className="font-medium text-text">{lead.company_name}</p>
                          <p className="text-xs text-muted">{lead.website_url ?? 'Sem site'}</p>
                        </td>
                        <td className="text-muted">{lead.segment ?? '—'}</td>
                        <td className="text-muted">
                          {[lead.city, lead.country].filter(Boolean).join(' · ') || '—'}
                        </td>
                        <td>
                          <Badge tone={(lead.score ?? 0) >= 80 ? 'success' : 'default'}>
                            {lead.score ?? '—'}
                          </Badge>
                        </td>
                        <td>
                          <Badge>{labelFor(lead.status)}</Badge>
                        </td>
                        <td>
                          <div className="flex gap-2">
                            <Button
                              variant="secondary"
                              className="px-2"
                              aria-label="Abrir fluxo"
                              title="Abrir fluxo"
                              onClick={() => navigate(`/leads/${lead.id}/fluxo/mensagem`)}
                            >
                              <ArrowRight size={14} />
                            </Button>
                            <Button
                              variant="ghost"
                              className="px-2"
                              aria-label="Editar"
                              onClick={() => setEditing(lead)}
                            >
                              <Pencil size={14} />
                            </Button>
                            <Button
                              variant="danger"
                              className="px-2"
                              aria-label="Excluir"
                              onClick={() => {
                                if (confirm(`Excluir ${lead.company_name}?`)) deleteLead(lead.id)
                              }}
                            >
                              <Trash2 size={14} />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </Panel>
      )}

      <Modal open={Boolean(editing)} title="Editar lead" onClose={() => setEditing(null)}>
        {editing ? (
          <LeadForm
            initial={editing}
            submitLabel="Salvar"
            onCancel={() => setEditing(null)}
            onSubmit={(values) => {
              persist(values, editing.id)
              setEditing(null)
            }}
          />
        ) : null}
      </Modal>
    </div>
  )
}
