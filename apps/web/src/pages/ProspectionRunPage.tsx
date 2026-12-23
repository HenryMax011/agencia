import { LEAD_PIPELINE, PROSPECT_COUNTRIES, PROSPECT_SEGMENTS, type Lead } from '@agencyos/shared'
import { Loader2, Pencil, Radar, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { CountryFlag } from '@/components/CountryFlag'
import { LeadForm, type LeadFormValues } from '@/components/LeadForm'
import { Modal } from '@/components/Modal'
import { Badge, Button, EmptyState, Panel } from '@/components/ui'
import { useAgency } from '@/data/store'
import { runProspection, type ProspectHit } from '@/lib/prospector'
import { loadProspectSetup } from '@/lib/prospectSetup'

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
  const [editing, setEditing] = useState<Lead | null>(null)
  const [query, setQuery] = useState('')
  const abortRef = useRef<AbortController | null>(null)

  const selectedHits = hits.filter((hit) => selected[hit.external_id])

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
      .then((results) => {
        if (controller.signal.aborted) return
        setHits(results)
        setSelected(
          Object.fromEntries(
            results.filter((hit) => hit.score >= 75).map((hit) => [hit.external_id, true]),
          ),
        )
        setStatusText(
          results.length
            ? `${results.length} empresas encontradas · priorizando alta chance`
            : 'Nenhuma empresa encontrada com esses filtros',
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

  const [lastImportedId, setLastImportedId] = useState<string | null>(null)

  const importSelected = () => {
    const existing = new Set(
      leads.map((lead) => `${lead.company_name.toLowerCase()}|${lead.city ?? ''}`.trim()),
    )
    let imported = 0
    let firstId: string | null = null
    for (const hit of selectedHits) {
      const key = `${hit.company_name.toLowerCase()}|${hit.city ?? ''}`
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
          `Prospecção automática · ${hit.country}`,
          hit.opportunity,
          hit.phone ? `Tel: ${hit.phone}` : null,
          hit.email ? `E-mail: ${hit.email}` : null,
        ]
          .filter(Boolean)
          .join('\n'),
      })
      if (!firstId) firstId = created.id
      existing.add(key)
      imported += 1
    }
    setLastImportedId(firstId)
    setStatusText(
      imported
        ? `${imported} leads importados · continue no fluxo de mensagem`
        : 'Nenhum lead novo (já estavam na base)',
    )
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
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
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

      <Panel
        className={`mb-5 px-4 py-3 text-sm ${
          error ? 'border-danger/40' : running ? 'border-accent/30' : ''
        }`}
      >
        {running ? (
          <p className="flex items-center gap-2 text-accent">
            <Loader2 size={16} className="animate-spin" />
            <span className="animate-pulse-soft">{statusText}</span>
          </p>
        ) : error ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-danger">{error}</p>
            <Button variant="secondary" onClick={() => navigate('/prospeccao/nova')}>
              Voltar e tentar de novo
            </Button>
          </div>
        ) : (
          <p className="text-muted">{statusText}</p>
        )}
      </Panel>

      {hits.length > 0 ? (
        <Panel className="mb-6 overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-sm font-semibold text-text">Resultados da busca</h3>
              <p className="text-xs text-muted">
                {selectedHits.length} selecionadas · score alto pré-marcado
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="ghost"
                onClick={() =>
                  setSelected(Object.fromEntries(hits.map((hit) => [hit.external_id, true])))
                }
              >
                Selecionar todas
              </Button>
              <Button
                variant="primary"
                onClick={importSelected}
                disabled={selectedHits.length === 0}
              >
                Importar selecionadas
              </Button>
              {lastImportedId ? (
                <Button
                  variant="secondary"
                  onClick={() => navigate(`/leads/${lastImportedId}/fluxo/mensagem`)}
                >
                  Abrir fluxo (mensagem)
                </Button>
              ) : null}
            </div>
          </div>
          <div className="table-shell rounded-none border-0">
            <div className="overflow-x-auto">
              <table className="min-w-[920px]">
                <thead>
                  <tr>
                    <th>Sel.</th>
                    <th>Empresa</th>
                    <th>País</th>
                    <th>Cidade</th>
                    <th>Score</th>
                    <th>Oportunidade</th>
                  </tr>
                </thead>
                <tbody>
                  {hits.map((hit) => (
                    <tr key={hit.external_id}>
                      <td>
                        <input
                          type="checkbox"
                          checked={Boolean(selected[hit.external_id])}
                          onChange={(e) =>
                            setSelected((prev) => ({
                              ...prev,
                              [hit.external_id]: e.target.checked,
                            }))
                          }
                        />
                      </td>
                      <td>
                        <p className="font-medium text-text">{hit.company_name}</p>
                        <p className="text-xs text-muted">{hit.website_url ?? 'Sem site'}</p>
                      </td>
                      <td className="text-muted">{hit.country}</td>
                      <td className="text-muted">
                        {[hit.city, hit.region].filter(Boolean).join('/') || '—'}
                      </td>
                      <td>
                        <Badge tone={hit.score >= 80 ? 'success' : 'accent'}>{hit.score}</Badge>
                      </td>
                      <td className="text-xs text-muted">{hit.opportunity}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Panel>
      ) : !running && !error ? (
        <Panel className="mb-6">
          <EmptyState
            title="Nenhum resultado"
            description="Tente outra cidade ou um tipo de negócio diferente."
            action={
              <Button variant="primary" onClick={() => navigate('/prospeccao/nova')}>
                Nova busca
              </Button>
            }
          />
        </Panel>
      ) : null}

      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="font-display text-xl font-bold text-bone">Base de leads</h3>
        <Badge>{filteredLeads.length} salvos</Badge>
      </div>

      <div className="mb-4">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="field max-w-md"
          placeholder="Buscar leads salvos..."
        />
      </div>

      <div className="table-shell">
        <div className="overflow-x-auto">
          <table className="min-w-[900px]">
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
                      description="Importe empresas da busca acima para alimentar o CRM."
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
