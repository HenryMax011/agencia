import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type {
  Briefing,
  BriefingStatus,
  BriefingType,
  Client,
  Lead,
  DealPriority,
  LeadStatus,
  Project,
  ProjectMode,
  ProjectStatus,
  SalesDeal,
} from '@agencyos/shared'
import { useAuth } from '@/data/auth'
import {
  mockBriefings,
  mockClients,
  mockDeals,
  mockLeads,
  mockProjects,
} from '@/data/mock'
import { createId, newUuid, nowIso } from '@/lib/id'
import { supabase } from '@/lib/supabase'

const STORAGE_KEY = 'agencyos.phase1.v7'
const LOCAL_ORG_ID = 'org-1'

type AgencyState = {
  leads: Lead[]
  deals: SalesDeal[]
  clients: Client[]
  briefings: Briefing[]
  projects: Project[]
}

type LeadInput = {
  company_name: string
  segment?: string
  country?: string
  city?: string
  region?: string
  website_url?: string
  score?: number | null
  status?: LeadStatus
  notes?: string
}

type DealInput = {
  lead_id: string
  title: string
  value?: number | null
  stage?: LeadStatus
  priority?: DealPriority
  probability?: number | null
  expected_close_date?: string | null
  owner?: string | null
  source?: string | null
  product?: string | null
  next_step?: string | null
  notes?: string | null
}

type BriefingInput = {
  title: string
  type?: BriefingType
  deal_id?: string | null
  client_id?: string | null
  status?: BriefingStatus
}

type BriefingPatch = Partial<
  Pick<Briefing, 'title' | 'type' | 'deal_id' | 'client_id' | 'status' | 'public_token'>
>

type DealPatch = Partial<
  Pick<
    SalesDeal,
    | 'title'
    | 'value'
    | 'stage'
    | 'priority'
    | 'probability'
    | 'expected_close_date'
    | 'owner'
    | 'source'
    | 'product'
    | 'next_step'
    | 'notes'
  >
>

type ProjectInput = {
  name: string
  lead_id?: string | null
  client_id?: string | null
  briefing_id?: string | null
  mode?: ProjectMode
  status?: ProjectStatus
  preview_url?: string | null
  site_html?: string | null
}

type ProjectPatch = Partial<
  Pick<
    Project,
    | 'name'
    | 'mode'
    | 'status'
    | 'preview_url'
    | 'github_url'
    | 'agency_approved'
    | 'client_approved'
    | 'site_html'
    | 'client_id'
    | 'briefing_id'
    | 'lead_id'
  >
>

type AgencyStore = AgencyState & {
  ready: boolean
  cloudMode: boolean
  createLead: (input: LeadInput) => Lead
  updateLead: (id: string, patch: Partial<LeadInput>) => void
  deleteLead: (id: string) => void
  setLeadStatus: (id: string, status: LeadStatus) => void
  createDeal: (input: DealInput) => SalesDeal
  updateDeal: (id: string, patch: DealPatch) => void
  updateDealStage: (id: string, stage: LeadStatus) => void
  deleteDeal: (id: string) => void
  createBriefing: (input: BriefingInput) => Briefing
  updateBriefing: (id: string, patch: BriefingPatch) => void
  deleteBriefing: (id: string) => void
  createProject: (input: ProjectInput) => Project
  updateProject: (id: string, patch: ProjectPatch) => void
  ensureProjectForLead: (leadId: string) => Project
  createClientFromLead: (leadId: string) => Client | null
  resetDemoData: () => void
  refreshFromCloud: () => Promise<void>
}

function normalizeBriefing(briefing: Briefing): Briefing {
  return { ...briefing, type: briefing.type ?? 'other' }
}

function normalizeDeal(deal: SalesDeal): SalesDeal {
  return {
    ...deal,
    priority: deal.priority ?? 'medium',
    probability: deal.probability ?? null,
    expected_close_date: deal.expected_close_date ?? null,
    owner: deal.owner ?? null,
    source: deal.source ?? null,
    product: deal.product ?? null,
    next_step: deal.next_step ?? null,
    notes: deal.notes ?? null,
  }
}

function normalizeProject(project: Project): Project {
  return {
    ...project,
    lead_id: project.lead_id ?? null,
    github_url: project.github_url ?? null,
    agency_approved: project.agency_approved ?? false,
    client_approved: project.client_approved ?? false,
    site_html: project.site_html ?? null,
  }
}

const emptyState = (): AgencyState => ({
  leads: [],
  deals: [],
  clients: [],
  briefings: [],
  projects: [],
})

const seedState = (): AgencyState => ({
  leads: mockLeads,
  deals: mockDeals,
  clients: mockClients,
  briefings: mockBriefings,
  projects: mockProjects,
})

function loadLocalState(): AgencyState {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem('agencyos.phase1.v1')
    if (!raw) return seedState()
    const parsed = JSON.parse(raw) as AgencyState
    if (!parsed.leads || !parsed.deals) return seedState()
    return {
      ...parsed,
      leads: parsed.leads.map((lead) => ({
        ...lead,
        country: lead.country ?? 'Brasil',
      })),
      deals: parsed.deals.map((deal) => normalizeDeal(deal)),
      briefings: (parsed.briefings ?? []).map((briefing) => normalizeBriefing(briefing)),
      projects: (parsed.projects ?? []).map((project) => normalizeProject(project)),
    }
  } catch {
    return seedState()
  }
}

async function fetchCloudState(orgId: string): Promise<AgencyState> {
  if (!supabase) return emptyState()
  const [leadsRes, dealsRes, clientsRes, briefingsRes, projectsRes] = await Promise.all([
    supabase.from('leads').select('*').eq('organization_id', orgId).order('updated_at', { ascending: false }),
    supabase.from('sales_deals').select('*').eq('organization_id', orgId).order('updated_at', { ascending: false }),
    supabase.from('clients').select('*').eq('organization_id', orgId).order('created_at', { ascending: false }),
    supabase.from('briefings').select('*').eq('organization_id', orgId).order('updated_at', { ascending: false }),
    supabase.from('projects').select('*').eq('organization_id', orgId).order('updated_at', { ascending: false }),
  ])

  for (const res of [leadsRes, dealsRes, clientsRes, briefingsRes, projectsRes]) {
    if (res.error) throw res.error
  }

  return {
    leads: (leadsRes.data ?? []) as Lead[],
    deals: ((dealsRes.data ?? []) as SalesDeal[]).map(normalizeDeal),
    clients: (clientsRes.data ?? []) as Client[],
    briefings: ((briefingsRes.data ?? []) as Briefing[]).map(normalizeBriefing),
    projects: ((projectsRes.data ?? []) as Project[]).map(normalizeProject),
  }
}

function logDbError(scope: string, error: { message: string } | null) {
  if (error) console.error(`[agencyos:${scope}]`, error.message)
}

const AgencyContext = createContext<AgencyStore | null>(null)

export function AgencyProvider({ children }: { children: ReactNode }) {
  const { cloudEnabled, organizationId, loading: authLoading } = useAuth()
  const cloudMode = cloudEnabled && Boolean(organizationId)
  const [ready, setReady] = useState(!cloudEnabled)
  const [state, setState] = useState<AgencyState>(() =>
    typeof window === 'undefined' || cloudEnabled ? emptyState() : loadLocalState(),
  )

  const refreshFromCloud = useCallback(async () => {
    if (!organizationId || !supabase) return
    const next = await fetchCloudState(organizationId)
    setState(next)
  }, [organizationId])

  useEffect(() => {
    if (!cloudEnabled) {
      setState(loadLocalState())
      setReady(true)
      return
    }
    if (authLoading) return
    if (!organizationId) {
      setState(emptyState())
      setReady(true)
      return
    }
    let cancelled = false
    setReady(false)
    void fetchCloudState(organizationId)
      .then((next) => {
        if (!cancelled) setState(next)
      })
      .catch((err) => {
        console.error(err)
        if (!cancelled) setState(emptyState())
      })
      .finally(() => {
        if (!cancelled) setReady(true)
      })
    return () => {
      cancelled = true
    }
  }, [cloudEnabled, authLoading, organizationId])

  useEffect(() => {
    if (cloudMode) return
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }, [state, cloudMode])

  const orgId = organizationId ?? LOCAL_ORG_ID
  const makeId = useCallback(
    (prefix: string) => (cloudMode ? newUuid() : createId(prefix)),
    [cloudMode],
  )

  const createLead = useCallback(
    (input: LeadInput) => {
      const stamp = nowIso()
      const lead: Lead = {
        id: makeId('lead'),
        organization_id: orgId,
        company_name: input.company_name.trim(),
        segment: input.segment?.trim() || null,
        country: input.country?.trim() || null,
        city: input.city?.trim() || null,
        region: input.region?.trim() || null,
        website_url: input.website_url?.trim() || null,
        score: input.score ?? null,
        status: input.status ?? 'identified',
        notes: input.notes?.trim() || null,
        created_at: stamp,
        updated_at: stamp,
      }
      const deal: SalesDeal = {
        id: makeId('deal'),
        organization_id: orgId,
        lead_id: lead.id,
        title: `Proposta — ${lead.company_name}`,
        value: null,
        stage: lead.status,
        priority: 'medium',
        probability: null,
        expected_close_date: null,
        owner: null,
        source: 'Prospecção',
        product: null,
        next_step: null,
        notes: null,
        created_at: stamp,
        updated_at: stamp,
      }

      setState((prev) => ({
        ...prev,
        leads: [lead, ...prev.leads],
        deals: [deal, ...prev.deals],
      }))

      if (cloudMode && supabase) {
        void (async () => {
          const leadIns = await supabase.from('leads').insert(lead)
          logDbError('createLead', leadIns.error)
          const dealIns = await supabase.from('sales_deals').insert(deal)
          logDbError('createDealAuto', dealIns.error)
        })()
      }

      return lead
    },
    [cloudMode, makeId, orgId],
  )

  const updateLead = useCallback(
    (id: string, patch: Partial<LeadInput>) => {
      const stamp = nowIso()
      setState((prev) => ({
        ...prev,
        leads: prev.leads.map((lead) =>
          lead.id === id
            ? {
                ...lead,
                company_name: patch.company_name?.trim() ?? lead.company_name,
                segment:
                  patch.segment !== undefined ? patch.segment.trim() || null : lead.segment,
                country:
                  patch.country !== undefined ? patch.country.trim() || null : lead.country,
                city: patch.city !== undefined ? patch.city.trim() || null : lead.city,
                region: patch.region !== undefined ? patch.region.trim() || null : lead.region,
                website_url:
                  patch.website_url !== undefined
                    ? patch.website_url.trim() || null
                    : lead.website_url,
                score: patch.score !== undefined ? patch.score : lead.score,
                status: patch.status ?? lead.status,
                notes: patch.notes !== undefined ? patch.notes.trim() || null : lead.notes,
                updated_at: stamp,
              }
            : lead,
        ),
      }))

      if (cloudMode && supabase) {
        const payload: Record<string, unknown> = { updated_at: stamp }
        if (patch.company_name !== undefined) payload.company_name = patch.company_name.trim()
        if (patch.segment !== undefined) payload.segment = patch.segment.trim() || null
        if (patch.country !== undefined) payload.country = patch.country.trim() || null
        if (patch.city !== undefined) payload.city = patch.city.trim() || null
        if (patch.region !== undefined) payload.region = patch.region.trim() || null
        if (patch.website_url !== undefined) payload.website_url = patch.website_url.trim() || null
        if (patch.score !== undefined) payload.score = patch.score
        if (patch.status !== undefined) payload.status = patch.status
        if (patch.notes !== undefined) payload.notes = patch.notes.trim() || null
        void supabase.from('leads').update(payload).eq('id', id).then(({ error }) => {
          logDbError('updateLead', error)
        })
      }
    },
    [cloudMode],
  )

  const deleteLead = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        leads: prev.leads.filter((lead) => lead.id !== id),
        deals: prev.deals.filter((deal) => deal.lead_id !== id),
      }))
      if (cloudMode && supabase) {
        void supabase.from('leads').delete().eq('id', id).then(({ error }) => {
          logDbError('deleteLead', error)
        })
      }
    },
    [cloudMode],
  )

  const setLeadStatus = useCallback(
    (id: string, status: LeadStatus) => {
      const stamp = nowIso()
      let clientRow: Client | null = null
      setState((prev) => {
        const next: AgencyState = {
          ...prev,
          leads: prev.leads.map((lead) =>
            lead.id === id ? { ...lead, status, updated_at: stamp } : lead,
          ),
          deals: prev.deals.map((deal) =>
            deal.lead_id === id ? { ...deal, stage: status, updated_at: stamp } : deal,
          ),
        }
        if (status === 'won') {
          const lead = prev.leads.find((item) => item.id === id)
          const alreadyClient = prev.clients.some((client) => client.lead_id === id)
          if (lead && !alreadyClient) {
            clientRow = {
              id: makeId('client'),
              organization_id: orgId,
              lead_id: lead.id,
              company_name: lead.company_name,
              contact_name: null,
              contact_email: null,
              contact_phone: null,
              created_at: stamp,
            }
            next.clients = [clientRow, ...prev.clients]
          }
        }
        return next
      })

      if (cloudMode && supabase) {
        void (async () => {
          logDbError(
            'setLeadStatus',
            (await supabase.from('leads').update({ status, updated_at: stamp }).eq('id', id))
              .error,
          )
          logDbError(
            'setDealStage',
            (
              await supabase
                .from('sales_deals')
                .update({ stage: status, updated_at: stamp })
                .eq('lead_id', id)
            ).error,
          )
          if (clientRow) {
            logDbError('createClientWon', (await supabase.from('clients').insert(clientRow)).error)
          }
        })()
      }
    },
    [cloudMode, makeId, orgId],
  )

  const createDeal = useCallback(
    (input: DealInput) => {
      const stamp = nowIso()
      const stage = input.stage ?? 'qualified'
      const deal: SalesDeal = {
        id: makeId('deal'),
        organization_id: orgId,
        lead_id: input.lead_id,
        title: input.title.trim(),
        value: input.value ?? null,
        stage,
        priority: input.priority ?? 'medium',
        probability: input.probability ?? null,
        expected_close_date: input.expected_close_date ?? null,
        owner: input.owner?.trim() || null,
        source: input.source?.trim() || null,
        product: input.product?.trim() || null,
        next_step: input.next_step?.trim() || null,
        notes: input.notes?.trim() || null,
        created_at: stamp,
        updated_at: stamp,
      }
      setState((prev) => ({
        ...prev,
        deals: [deal, ...prev.deals],
        leads: prev.leads.map((lead) =>
          lead.id === input.lead_id ? { ...lead, status: stage, updated_at: stamp } : lead,
        ),
      }))
      if (cloudMode && supabase) {
        void (async () => {
          logDbError('createDeal', (await supabase.from('sales_deals').insert(deal)).error)
          logDbError(
            'createDealLead',
            (
              await supabase
                .from('leads')
                .update({ status: stage, updated_at: stamp })
                .eq('id', input.lead_id)
            ).error,
          )
        })()
      }
      return deal
    },
    [cloudMode, makeId, orgId],
  )

  const updateDeal = useCallback(
    (id: string, patch: DealPatch) => {
      const stamp = nowIso()
      let leadId: string | null = null
      setState((prev) => {
        const deal = prev.deals.find((item) => item.id === id)
        if (!deal) return prev
        leadId = deal.lead_id
        const nextStage = patch.stage ?? deal.stage
        return {
          ...prev,
          deals: prev.deals.map((item) =>
            item.id === id
              ? {
                  ...item,
                  title: patch.title !== undefined ? patch.title.trim() : item.title,
                  value: patch.value !== undefined ? patch.value : item.value,
                  stage: nextStage,
                  priority: patch.priority ?? item.priority,
                  probability:
                    patch.probability !== undefined ? patch.probability : item.probability,
                  expected_close_date:
                    patch.expected_close_date !== undefined
                      ? patch.expected_close_date
                      : item.expected_close_date,
                  owner: patch.owner !== undefined ? patch.owner?.trim() || null : item.owner,
                  source: patch.source !== undefined ? patch.source?.trim() || null : item.source,
                  product:
                    patch.product !== undefined ? patch.product?.trim() || null : item.product,
                  next_step:
                    patch.next_step !== undefined
                      ? patch.next_step?.trim() || null
                      : item.next_step,
                  notes: patch.notes !== undefined ? patch.notes?.trim() || null : item.notes,
                  updated_at: stamp,
                }
              : item,
          ),
          leads:
            patch.stage !== undefined
              ? prev.leads.map((lead) =>
                  lead.id === deal.lead_id
                    ? { ...lead, status: patch.stage!, updated_at: stamp }
                    : lead,
                )
              : prev.leads,
        }
      })

      if (cloudMode && supabase) {
        void (async () => {
          const payload: Record<string, unknown> = { updated_at: stamp, ...patch }
          if (patch.title !== undefined) payload.title = patch.title.trim()
          if (patch.owner !== undefined) payload.owner = patch.owner?.trim() || null
          if (patch.source !== undefined) payload.source = patch.source?.trim() || null
          if (patch.product !== undefined) payload.product = patch.product?.trim() || null
          if (patch.next_step !== undefined) payload.next_step = patch.next_step?.trim() || null
          if (patch.notes !== undefined) payload.notes = patch.notes?.trim() || null
          logDbError(
            'updateDeal',
            (await supabase.from('sales_deals').update(payload).eq('id', id)).error,
          )
          if (patch.stage !== undefined && leadId) {
            logDbError(
              'updateDealLead',
              (
                await supabase
                  .from('leads')
                  .update({ status: patch.stage, updated_at: stamp })
                  .eq('id', leadId)
              ).error,
            )
          }
        })()
      }
    },
    [cloudMode],
  )

  const updateDealStage = useCallback(
    (id: string, stage: LeadStatus) => {
      updateDeal(id, { stage })
    },
    [updateDeal],
  )

  const deleteDeal = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        deals: prev.deals.filter((deal) => deal.id !== id),
      }))
      if (cloudMode && supabase) {
        void supabase.from('sales_deals').delete().eq('id', id).then(({ error }) => {
          logDbError('deleteDeal', error)
        })
      }
    },
    [cloudMode],
  )

  const createBriefing = useCallback(
    (input: BriefingInput) => {
      const stamp = nowIso()
      const token = input.title
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '')
        .slice(0, 40)

      const briefing: Briefing = {
        id: makeId('brief'),
        organization_id: orgId,
        deal_id: input.deal_id ?? null,
        client_id: input.client_id ?? null,
        title: input.title.trim(),
        type: input.type ?? 'other',
        status: input.status ?? 'draft',
        public_token: token || makeId('briefing'),
        created_at: stamp,
        updated_at: stamp,
      }
      setState((prev) => ({ ...prev, briefings: [briefing, ...prev.briefings] }))
      if (cloudMode && supabase) {
        void supabase.from('briefings').insert(briefing).then(({ error }) => {
          logDbError('createBriefing', error)
        })
      }
      return briefing
    },
    [cloudMode, makeId, orgId],
  )

  const updateBriefing = useCallback(
    (id: string, patch: BriefingPatch) => {
      const stamp = nowIso()
      setState((prev) => ({
        ...prev,
        briefings: prev.briefings.map((item) =>
          item.id === id
            ? {
                ...item,
                title: patch.title !== undefined ? patch.title.trim() : item.title,
                type: patch.type ?? item.type,
                deal_id: patch.deal_id !== undefined ? patch.deal_id : item.deal_id,
                client_id: patch.client_id !== undefined ? patch.client_id : item.client_id,
                status: patch.status ?? item.status,
                public_token:
                  patch.public_token !== undefined ? patch.public_token : item.public_token,
                updated_at: stamp,
              }
            : item,
        ),
      }))
      if (cloudMode && supabase) {
        const payload: Record<string, unknown> = { updated_at: stamp, ...patch }
        if (patch.title !== undefined) payload.title = patch.title.trim()
        void supabase.from('briefings').update(payload).eq('id', id).then(({ error }) => {
          logDbError('updateBriefing', error)
        })
      }
    },
    [cloudMode],
  )

  const deleteBriefing = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        briefings: prev.briefings.filter((item) => item.id !== id),
      }))
      if (cloudMode && supabase) {
        void supabase.from('briefings').delete().eq('id', id).then(({ error }) => {
          logDbError('deleteBriefing', error)
        })
      }
    },
    [cloudMode],
  )

  const createProject = useCallback(
    (input: ProjectInput) => {
      const stamp = nowIso()
      const project: Project = {
        id: makeId('project'),
        organization_id: orgId,
        client_id: input.client_id ?? null,
        lead_id: input.lead_id ?? null,
        briefing_id: input.briefing_id ?? null,
        name: input.name.trim(),
        mode: input.mode ?? 'professional',
        status: input.status ?? 'draft',
        preview_url: input.preview_url ?? null,
        github_url: null,
        agency_approved: false,
        client_approved: false,
        site_html: input.site_html ?? null,
        created_at: stamp,
        updated_at: stamp,
      }
      setState((prev) => ({ ...prev, projects: [project, ...prev.projects] }))
      if (cloudMode && supabase) {
        void supabase.from('projects').insert(project).then(({ error }) => {
          logDbError('createProject', error)
        })
      }
      return project
    },
    [cloudMode, makeId, orgId],
  )

  const updateProject = useCallback(
    (id: string, patch: ProjectPatch) => {
      const stamp = nowIso()
      setState((prev) => ({
        ...prev,
        projects: prev.projects.map((item) =>
          item.id === id
            ? {
                ...item,
                ...patch,
                name: patch.name !== undefined ? patch.name.trim() : item.name,
                updated_at: stamp,
              }
            : item,
        ),
      }))
      if (cloudMode && supabase) {
        const payload: Record<string, unknown> = { updated_at: stamp, ...patch }
        if (patch.name !== undefined) payload.name = patch.name.trim()
        void supabase.from('projects').update(payload).eq('id', id).then(({ error }) => {
          logDbError('updateProject', error)
        })
      }
    },
    [cloudMode],
  )

  const ensureProjectForLead = useCallback(
    (leadId: string) => {
      const existing = state.projects.find((item) => item.lead_id === leadId)
      if (existing) return existing
      const lead = state.leads.find((item) => item.id === leadId)
      const client = state.clients.find((item) => item.lead_id === leadId)
      return createProject({
        name: lead ? `Site — ${lead.company_name}` : 'Novo site',
        lead_id: leadId,
        client_id: client?.id ?? null,
        mode: 'professional',
        status: 'draft',
      })
    },
    [state.projects, state.leads, state.clients, createProject],
  )

  const createClientFromLead = useCallback(
    (leadId: string) => {
      let created: Client | null = null
      setState((prev) => {
        const lead = prev.leads.find((item) => item.id === leadId)
        if (!lead) return prev
        if (prev.clients.some((client) => client.lead_id === leadId)) return prev
        created = {
          id: makeId('client'),
          organization_id: orgId,
          lead_id: lead.id,
          company_name: lead.company_name,
          contact_name: null,
          contact_email: null,
          contact_phone: null,
          created_at: nowIso(),
        }
        return { ...prev, clients: [created, ...prev.clients] }
      })
      if (created && cloudMode && supabase) {
        void supabase.from('clients').insert(created).then(({ error }) => {
          logDbError('createClientFromLead', error)
        })
      }
      return created
    },
    [cloudMode, makeId, orgId],
  )

  const resetDemoData = useCallback(() => {
    if (cloudMode) {
      void refreshFromCloud()
      return
    }
    const next = seedState()
    setState(next)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  }, [cloudMode, refreshFromCloud])

  const value = useMemo<AgencyStore>(
    () => ({
      ...state,
      ready,
      cloudMode,
      createLead,
      updateLead,
      deleteLead,
      setLeadStatus,
      createDeal,
      updateDeal,
      updateDealStage,
      deleteDeal,
      createBriefing,
      updateBriefing,
      deleteBriefing,
      createProject,
      updateProject,
      ensureProjectForLead,
      createClientFromLead,
      resetDemoData,
      refreshFromCloud,
    }),
    [
      state,
      ready,
      cloudMode,
      createLead,
      updateLead,
      deleteLead,
      setLeadStatus,
      createDeal,
      updateDeal,
      updateDealStage,
      deleteDeal,
      createBriefing,
      updateBriefing,
      deleteBriefing,
      createProject,
      updateProject,
      ensureProjectForLead,
      createClientFromLead,
      resetDemoData,
      refreshFromCloud,
    ],
  )

  return <AgencyContext.Provider value={value}>{children}</AgencyContext.Provider>
}

export function useAgency() {
  const ctx = useContext(AgencyContext)
  if (!ctx) throw new Error('useAgency must be used within AgencyProvider')
  return ctx
}
