import { ExternalLink } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { Badge, EmptyState, Panel } from '@/components/ui'
import { useAgency } from '@/data/store'

const statusLabel = {
  draft: 'Rascunho',
  preview: 'Prévia',
  in_development: 'Em desenvolvimento',
  review: 'Revisão',
  ready: 'Pronto',
  delivered: 'Entregue',
} as const

const statusTone = {
  draft: 'default',
  preview: 'accent',
  in_development: 'warn',
  review: 'warn',
  ready: 'success',
  delivered: 'success',
} as const

export function ProjectsPage() {
  const { projects } = useAgency()

  return (
    <div>
      <PageHeader
        eyebrow="Produção"
        title="Projetos"
        description="Sites em andamento. Geração com IA entra nas fases 3–6."
        action={<Badge tone="accent">{projects.length} no ar</Badge>}
      />

      {projects.length === 0 ? (
        <Panel className="frame">
          <EmptyState
            title="Nenhum projeto ainda"
            description="Quando o AI Studio estiver ativo, os sites gerados aparecerão aqui."
          />
        </Panel>
      ) : (
        <div className="stagger grid gap-4 lg:grid-cols-2">
          {projects.map((project) => (
            <Panel key={project.id} className="frame overflow-hidden p-0 transition hover:-translate-y-0.5">
              <div className="relative border-b border-line px-5 py-5">
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_90%_0%,rgba(200,245,49,0.12),transparent_40%)]" />
                <div className="relative flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] tracking-[0.16em] text-muted uppercase">
                      {project.mode === 'cinematic' ? 'Cinematic Engine' : 'Professional Site'}
                    </p>
                    <h3 className="mt-1 font-display text-2xl font-bold tracking-tight text-bone">
                      {project.name}
                    </h3>
                  </div>
                  <Badge tone={statusTone[project.status]}>{statusLabel[project.status]}</Badge>
                </div>
              </div>
              <div className="px-5 py-4">
                <div className="space-y-2">
                  {project.preview_url ? (
                    <a
                      href={project.preview_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 text-sm font-medium text-accent hover:underline"
                    >
                      Abrir prévia <ExternalLink size={14} />
                    </a>
                  ) : (
                    <p className="text-sm text-muted">Prévia ainda não publicada</p>
                  )}
                  {project.github_url ? (
                    <a
                      href={project.github_url}
                      target="_blank"
                      rel="noreferrer"
                      className="block text-sm text-muted hover:text-accent"
                    >
                      GitHub: {project.github_url}
                    </a>
                  ) : null}
                  {project.lead_id ? (
                    <a
                      href={`/leads/${project.lead_id}/fluxo/mensagem`}
                      className="block text-sm font-semibold text-accent hover:underline"
                    >
                      Abrir fluxo do lead
                    </a>
                  ) : null}
                </div>
              </div>
            </Panel>
          ))}
        </div>
      )}
    </div>
  )
}
