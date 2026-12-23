import { Mail, Phone, UserRound } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { Badge, EmptyState, Panel } from '@/components/ui'
import { useAgency } from '@/data/store'

export function ClientsPage() {
  const { clients } = useAgency()

  return (
    <div>
      <PageHeader
        eyebrow="Carteira"
        title="Clientes"
        description="Empresas convertidas e prontas para briefing ou projeto."
        action={<Badge tone="accent">{clients.length} ativos</Badge>}
      />

      {clients.length === 0 ? (
        <Panel className="frame">
          <EmptyState
            title="Nenhum cliente ainda"
            description='Mova um deal para "Venda fechada" no CRM para criar o cliente automaticamente.'
          />
        </Panel>
      ) : (
        <div className="stagger grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {clients.map((client) => (
            <Panel key={client.id} className="frame p-5 transition hover:-translate-y-0.5">
              <div className="mb-5 flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] tracking-[0.16em] text-muted uppercase">Cliente</p>
                  <h3 className="mt-1 font-display text-2xl font-bold tracking-tight text-bone">
                    {client.company_name}
                  </h3>
                </div>
                <Badge tone="success">Ativo</Badge>
              </div>
              <div className="space-y-2.5 text-sm text-muted">
                <p className="flex items-center gap-2.5">
                  <span className="rounded-lg border border-line p-1.5 text-accent">
                    <UserRound size={14} />
                  </span>
                  {client.contact_name ?? 'Contato pendente'}
                </p>
                <p className="flex items-center gap-2.5">
                  <span className="rounded-lg border border-line p-1.5 text-accent">
                    <Mail size={14} />
                  </span>
                  {client.contact_email ?? '—'}
                </p>
                <p className="flex items-center gap-2.5">
                  <span className="rounded-lg border border-line p-1.5 text-accent">
                    <Phone size={14} />
                  </span>
                  {client.contact_phone ?? '—'}
                </p>
              </div>
            </Panel>
          ))}
        </div>
      )}
    </div>
  )
}
