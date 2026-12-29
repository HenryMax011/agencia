import { LEAD_PIPELINE, type Lead } from '@agencyos/shared'
import { Pencil, Radar, Rocket, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { LeadForm, type LeadFormValues } from '@/components/LeadForm'
import { Modal } from '@/components/Modal'
import { PageHeader } from '@/components/PageHeader'
import { Badge, Button, EmptyState } from '@/components/ui'
import { useAgency } from '@/data/store'

export function ProspectionPage() {
  const navigate = useNavigate()
  const { leads, createLead, updateLead, deleteLead } = useAgency()
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState<Lead | null>(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return leads
    return leads.filter((lead) =>
      [lead.company_name, lead.segment, lead.country, lead.city, lead.region, lead.status]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q)),
    )
  }, [leads, query])

  const labelFor = (status: Lead['status']) =>
    LEAD_PIPELINE.find((item) => item.status === status)?.label ?? status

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

  return (
    <div>
      <section className="animate-rise relative mb-7 overflow-hidden rounded-[1.5rem] border border-line bg-[#090a0c] p-5 sm:p-6">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_0%_0%,rgba(200,245,49,0.14),transparent_40%),radial-gradient(circle_at_100%_0%,rgba(125,211,252,0.1),transparent_35%)]" />
        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <Badge tone="accent">Lead Engine</Badge>
            <h2 className="mt-3 font-display text-4xl leading-none font-extrabold tracking-tight text-bone sm:text-5xl">
              Encontre quem
              <span className="text-accent"> precisa de site</span>
            </h2>
            <p className="mt-3 max-w-xl text-sm text-muted">
              Busca gratuita por ramo e cidade com score automático — sem site e com contato sobem na fila.
            </p>
          </div>
          <Link to="/prospeccao/nova" className="btn btn-primary">
            <Radar size={16} />
            Começar prospecção
          </Link>
        </div>
      </section>

      <PageHeader
        eyebrow="Aquisição"
        title="Base de leads"
        description="Importe da busca ou refine os registros já salvos."
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="field max-w-md"
          placeholder="Buscar por empresa, país, cidade ou status..."
        />
        <div className="flex gap-2">
          <Badge>{filtered.length} na base</Badge>
          <Badge tone="accent">
            {filtered.filter((l) => (l.score ?? 0) >= 80).length} hot
          </Badge>
        </div>
      </div>

      <div className="table-shell">
        <div className="overflow-x-auto">
          <table className="min-w-[960px]">
            <thead>
              <tr>
                <th>Empresa</th>
                <th>Segmento</th>
                <th>País</th>
                <th>Cidade</th>
                <th>Score</th>
                <th>Status</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="!p-0">
                    <EmptyState
                      title="Nenhum lead na base"
                      description="Comece uma prospecção por ramo e país para importar empresas com alta chance."
                      action={
                        <Link to="/prospeccao/nova" className="btn btn-primary">
                          <Radar size={15} />
                          Começar prospecção
                        </Link>
                      }
                    />
                  </td>
                </tr>
              ) : (
                filtered.map((lead) => (
                  <tr key={lead.id}>
                    <td>
                      <p className="font-medium text-text">{lead.company_name}</p>
                      <p className="text-xs text-muted">{lead.website_url ?? 'Sem site'}</p>
                    </td>
                    <td className="text-muted">{lead.segment ?? '—'}</td>
                    <td className="text-muted">{lead.country ?? '—'}</td>
                    <td className="text-muted">
                      {[lead.city, lead.region].filter(Boolean).join('/') || '—'}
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
                          variant="primary"
                          className="px-2"
                          aria-label="Abrir fluxo"
                          title="Mensagem, prévia, site e GitHub"
                          onClick={() => navigate(`/leads/${lead.id}/fluxo/mensagem`)}
                        >
                          <Rocket size={14} />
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

      <p className="mt-4 text-center text-xs text-muted">
        Preferência rápida?{' '}
        <Link to="/prospeccao/nova" className="font-semibold text-accent hover:underline">
          Abrir configuração de busca
        </Link>
      </p>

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
