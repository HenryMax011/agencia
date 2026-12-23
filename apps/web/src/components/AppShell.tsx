import { NAV_ITEMS } from '@agencyos/shared'
import {
  Bell,
  ClipboardList,
  FolderKanban,
  Kanban,
  LayoutDashboard,
  LogOut,
  Radar,
  Search,
  Sparkles,
  Users,
} from 'lucide-react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/data/auth'
import { useAgency } from '@/data/store'
import { Badge, Button } from '@/components/ui'

const icons = {
  'layout-dashboard': LayoutDashboard,
  radar: Radar,
  kanban: Kanban,
  users: Users,
  'clipboard-list': ClipboardList,
  'folder-kanban': FolderKanban,
} as const

const titles: Record<string, { title: string; kicker: string }> = {
  '/': { title: 'Command Center', kicker: 'Visão geral da operação' },
  '/prospeccao': { title: 'Prospecção', kicker: 'Aquisição inteligente' },
  '/prospeccao/nova': { title: 'Nova prospecção', kicker: 'Configurar busca' },
  '/prospeccao/buscar': { title: 'Resultados', kicker: 'Empresas encontradas' },
  '/crm': { title: 'Pipeline CRM', kicker: 'Negociação em tempo real' },
  '/clientes': { title: 'Clientes', kicker: 'Carteira convertida' },
  '/briefings': { title: 'Briefings', kicker: 'Contexto criativo' },
  '/projetos': { title: 'Projetos', kicker: 'Produção e entrega' },
}

export function AppShell() {
  const location = useLocation()
  const { profile, user, cloudEnabled, signOut } = useAuth()
  const { leads, deals, projects, cloudMode } = useAgency()
  const meta = titles[location.pathname] ?? {
    title: 'AgencyOS',
    kicker: 'Workspace interno',
  }
  const hotLeads = leads.filter((lead) => (lead.score ?? 0) >= 80).length
  const openDeals = deals.filter((d) => !['delivered', 'lost'].includes(d.stage)).length
  const winRate = deals.length
    ? Math.round((deals.filter((d) => d.stage === 'won').length / deals.length) * 100)
    : 0
  const displayName = profile?.full_name || user?.email?.split('@')[0] || 'Agência'
  const initials = displayName.slice(0, 2).toUpperCase()

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[288px_1fr]">
      <aside className="relative border-b border-line/80 bg-[#07080a]/95 backdrop-blur-2xl lg:sticky lg:top-0 lg:h-screen lg:border-r lg:border-b-0">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(circle_at_20%_0%,rgba(200,245,49,0.14),transparent_60%)]" />
        <div className="relative flex h-full flex-col px-4 py-5">
          <div className="mb-8 px-2">
            <div className="mb-5 flex items-center gap-3">
              <div className="relative flex h-11 w-11 items-center justify-center overflow-hidden rounded-2xl border border-accent/30 bg-accent text-lg font-extrabold text-ink">
                A
                <span className="absolute inset-x-0 bottom-0 h-1 bg-ink/20" />
              </div>
              <div>
                <p className="font-display text-xl font-bold tracking-tight text-text">AgencyOS</p>
                <p className="text-[11px] tracking-[0.18em] text-muted uppercase">Internal OS</p>
              </div>
            </div>
            <p className="font-display text-[2.65rem] leading-[0.9] font-bold tracking-tight text-bone">
              Opera
              <span className="text-accent">ções</span>
            </p>
            <p className="mt-3 max-w-[18rem] text-sm leading-relaxed text-muted">
              Prospecção, CRM e produção de sites em um único ritmo.
            </p>
          </div>

          <nav className="flex gap-1 overflow-x-auto pb-2 lg:flex-col lg:gap-1.5 lg:overflow-visible lg:pb-0">
            {NAV_ITEMS.map((item) => {
              const Icon = icons[item.icon]
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/' || item.to === '/prospeccao'}
                  className={({ isActive }) =>
                    [
                      'group relative flex items-center gap-3 whitespace-nowrap rounded-2xl px-3.5 py-3 text-sm transition duration-200',
                      isActive ||
                      (item.to === '/prospeccao' && location.pathname.startsWith('/prospeccao'))
                        ? 'bg-accent text-ink shadow-[0_10px_40px_rgba(200,245,49,0.18)]'
                        : 'text-muted hover:bg-white/[0.03] hover:text-text',
                    ].join(' ')
                  }
                >
                  <Icon size={17} />
                  <span className="font-semibold tracking-tight">{item.label}</span>
                </NavLink>
              )
            })}
          </nav>

          <div className="mt-auto hidden space-y-3 pt-8 lg:block">
            <div className="surface frame p-4">
              <div className="flex items-center justify-between">
                <p className="text-[11px] tracking-[0.16em] text-muted uppercase">Pulse</p>
                <Badge tone="accent">Live</Badge>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2">
                <div>
                  <p className="text-[10px] text-muted">Hot</p>
                  <p className="font-display text-2xl font-bold text-accent">{hotLeads}</p>
                </div>
                <div>
                  <p className="text-[10px] text-muted">Deals</p>
                  <p className="font-display text-2xl font-bold text-text">{openDeals}</p>
                </div>
                <div>
                  <p className="text-[10px] text-muted">Sites</p>
                  <p className="font-display text-2xl font-bold text-text">{projects.length}</p>
                </div>
              </div>
              <div className="mt-4">
                <div className="mb-1.5 flex justify-between text-[10px] text-muted">
                  <span>Win rate</span>
                  <span>{winRate}%</span>
                </div>
                <div className="meter">
                  <span style={{ width: `${Math.max(winRate, 8)}%` }} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-20 border-b border-line/60 bg-[#050505]/75 backdrop-blur-2xl">
          <div className="flex items-center gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
            <div className="min-w-0 flex-1 animate-fade">
              <p className="text-[11px] tracking-[0.2em] text-muted uppercase">{meta.kicker}</p>
              <p className="truncate font-display text-lg font-bold tracking-tight text-text">
                {meta.title}
              </p>
            </div>

            <div className="hidden max-w-md flex-1 md:block">
              <label className="relative block">
                <Search
                  size={14}
                  className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted"
                />
                <input
                  className="field field-with-icon rounded-full py-2.5 pr-14 text-sm"
                  placeholder="Buscar leads, deals, projetos..."
                  readOnly
                />
                <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 rounded-md border border-line px-1.5 py-0.5 text-[10px] text-muted">
                  ⌘K
                </span>
              </label>
            </div>

            <Button variant="secondary" className="hidden sm:inline-flex">
              <Sparkles size={14} />
              AI Assist
            </Button>
            <Button variant="ghost" className="relative px-2.5" aria-label="Notificações">
              <Bell size={16} />
              <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-accent" />
            </Button>
            <div className="flex items-center gap-2.5 rounded-full border border-line bg-panel/70 py-1.5 pr-2 pl-1.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-xs font-bold text-ink">
                {initials}
              </div>
              <div className="hidden sm:block">
                <p className="max-w-[9rem] truncate text-xs font-semibold text-text">{displayName}</p>
                <p className="text-[10px] text-muted">
                  {cloudMode ? 'Cloud' : cloudEnabled ? 'Cloud off' : 'Local'} ·{' '}
                  {profile?.role ?? 'member'}
                </p>
              </div>
              {cloudEnabled ? (
                <Button
                  variant="ghost"
                  className="px-2"
                  aria-label="Sair"
                  onClick={() => void signOut()}
                >
                  <LogOut size={14} />
                </Button>
              ) : null}
            </div>
          </div>
        </header>

        <main className="min-w-0 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
