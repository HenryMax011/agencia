export * from './siteGeneration'

export type Organization = {
  id: string
  name: string
  slug: string
  created_at: string
}

export type Profile = {
  id: string
  organization_id: string
  full_name: string | null
  email: string
  role: 'owner' | 'admin' | 'member'
  created_at: string
}

export type LeadStatus =
  | 'identified'
  | 'qualified'
  | 'contacted'
  | 'negotiating'
  | 'briefing_sent'
  | 'preview_shown'
  | 'awaiting_approval'
  | 'won'
  | 'in_development'
  | 'delivered'
  | 'lost'

export type Lead = {
  id: string
  organization_id: string
  company_name: string
  segment: string | null
  country: string | null
  city: string | null
  region: string | null
  website_url: string | null
  score: number | null
  status: LeadStatus
  notes: string | null
  created_at: string
  updated_at: string
}

export const PROSPECT_SEGMENTS = [
  {
    id: 'pizzaria',
    label: 'Pizzaria',
    blurb: 'Site com cardápio, horário e botão de pedido.',
    googleQuery: 'pizzaria',
    osmFilters: ['["amenity"="fast_food"]["cuisine"~"pizza",i]', '["amenity"="restaurant"]["cuisine"~"pizza",i]'],
  },
  {
    id: 'restaurante',
    label: 'Restaurante',
    blurb: 'Site com cardápio, reservas e como chegar.',
    googleQuery: 'restaurante',
    osmFilters: ['["amenity"="restaurant"]'],
  },
  {
    id: 'contabilidade',
    label: 'Escritório de contabilidade',
    blurb: 'Site com serviços, contato e cidades atendidas.',
    googleQuery: 'escritório de contabilidade',
    osmFilters: ['["office"="accountant"]'],
  },
  {
    id: 'barbearia',
    label: 'Barbearia',
    blurb: 'Site com serviços, horário e agendamento.',
    googleQuery: 'barbearia',
    osmFilters: ['["shop"="hairdresser"]', '["craft"="hairdresser"]'],
  },
  {
    id: 'salao',
    label: 'Salão de beleza',
    blurb: 'Site com serviços, galeria e agendamento.',
    googleQuery: 'salão de beleza',
    osmFilters: ['["shop"="beauty"]', '["shop"="hairdresser"]'],
  },
  {
    id: 'odontologia',
    label: 'Clínica odontológica',
    blurb: 'Site com tratamentos, equipe e agendamento.',
    googleQuery: 'dentista',
    osmFilters: ['["amenity"="dentist"]', '["healthcare"="dentist"]'],
  },
  {
    id: 'academia',
    label: 'Academia',
    blurb: 'Site com modalidades, planos e horários.',
    googleQuery: 'academia',
    osmFilters: ['["leisure"="fitness_centre"]', '["leisure"="sports_centre"]'],
  },
  {
    id: 'oficina',
    label: 'Oficina mecânica',
    blurb: 'Site com serviços, orçamento e localização.',
    googleQuery: 'oficina mecânica',
    osmFilters: ['["shop"="car_repair"]', '["craft"="car_repair"]'],
  },
  {
    id: 'petshop',
    label: 'Pet shop',
    blurb: 'Site com banho & tosa, produtos e contato.',
    googleQuery: 'pet shop',
    osmFilters: ['["shop"="pet"]', '["amenity"="veterinary"]'],
  },
  {
    id: 'padaria',
    label: 'Padaria',
    blurb: 'Site com produtos, encomendas e horário.',
    googleQuery: 'padaria',
    osmFilters: ['["shop"="bakery"]'],
  },
  {
    id: 'advocacia',
    label: 'Advogado',
    blurb: 'Site com áreas de atuação, contato e confiança.',
    googleQuery: 'escritório de advocacia',
    osmFilters: ['["office"="lawyer"]'],
  },
  {
    id: 'autoescola',
    label: 'Autoescola',
    blurb: 'Site com categorias, aulas e matrícula.',
    googleQuery: 'autoescola',
    osmFilters: ['["amenity"="driving_school"]'],
  },
  {
    id: 'estetica',
    label: 'Estética e manicure',
    blurb: 'Site com procedimentos, fotos e agendamento.',
    googleQuery: 'clínica de estética',
    osmFilters: ['["shop"="beauty"]', '["shop"="cosmetics"]'],
  },
  {
    id: 'roupas',
    label: 'Loja de roupas',
    blurb: 'Site com coleções, endereço e WhatsApp.',
    googleQuery: 'loja de roupas',
    osmFilters: ['["shop"="clothes"]', '["shop"="boutique"]'],
  },
  {
    id: 'marcenaria',
    label: 'Marcenaria',
    blurb: 'Site com projetos, orçamento e contato.',
    googleQuery: 'marcenaria',
    osmFilters: ['["craft"="carpenter"]', '["craft"="joiner"]'],
  },
  {
    id: 'eletricista',
    label: 'Eletricista',
    blurb: 'Site com serviços, atendimento e contato rápido.',
    googleQuery: 'eletricista',
    osmFilters: ['["craft"="electrician"]'],
  },
  {
    id: 'arquitetura',
    label: 'Arquitetura',
    blurb: 'Site com portfólio, serviços e contato.',
    googleQuery: 'escritório de arquitetura',
    osmFilters: ['["office"="architect"]'],
  },
  {
    id: 'imobiliaria',
    label: 'Imobiliária',
    blurb: 'Site com imóveis, busca e contato.',
    googleQuery: 'imobiliária',
    osmFilters: ['["office"="estate_agent"]'],
  },
  {
    id: 'hoteis',
    label: 'Hotéis',
    blurb: 'Site com quartos, reserva e localização.',
    googleQuery: 'hotel',
    osmFilters: ['["tourism"="hotel"]'],
  },
  {
    id: 'clinica',
    label: 'Clínica / saúde',
    blurb: 'Site com especialidades, equipe e agendamento.',
    googleQuery: 'clínica médica',
    osmFilters: ['["amenity"="clinic"]', '["healthcare"="clinic"]'],
  },
] as const

export const PROSPECT_COUNTRIES = [
  { code: 'BR', label: 'Brasil', osmName: 'Brazil', flag: '🇧🇷', currency: 'real (R$)', language: 'Português' },
  { code: 'PT', label: 'Portugal', osmName: 'Portugal', flag: '🇵🇹', currency: 'euro (€)', language: 'Português' },
  { code: 'ES', label: 'Espanha', osmName: 'Spain', flag: '🇪🇸', currency: 'euro (€)', language: 'Espanhol' },
  { code: 'US', label: 'Estados Unidos', osmName: 'United States', flag: '🇺🇸', currency: 'dólar (US$)', language: 'Inglês' },
  { code: 'MX', label: 'México', osmName: 'Mexico', flag: '🇲🇽', currency: 'peso (MXN)', language: 'Espanhol' },
  { code: 'AR', label: 'Argentina', osmName: 'Argentina', flag: '🇦🇷', currency: 'peso (ARS)', language: 'Espanhol' },
  { code: 'CL', label: 'Chile', osmName: 'Chile', flag: '🇨🇱', currency: 'peso (CLP)', language: 'Espanhol' },
  { code: 'CO', label: 'Colômbia', osmName: 'Colombia', flag: '🇨🇴', currency: 'peso (COP)', language: 'Espanhol' },
  { code: 'UY', label: 'Uruguai', osmName: 'Uruguay', flag: '🇺🇾', currency: 'peso (UYU)', language: 'Espanhol' },
  { code: 'PE', label: 'Peru', osmName: 'Peru', flag: '🇵🇪', currency: 'sol (PEN)', language: 'Espanhol' },
  { code: 'GB', label: 'Reino Unido', osmName: 'United Kingdom', flag: '🇬🇧', currency: 'libra (£)', language: 'Inglês' },
  { code: 'DE', label: 'Alemanha', osmName: 'Germany', flag: '🇩🇪', currency: 'euro (€)', language: 'Alemão' },
  { code: 'FR', label: 'França', osmName: 'France', flag: '🇫🇷', currency: 'euro (€)', language: 'Francês' },
  { code: 'IT', label: 'Itália', osmName: 'Italy', flag: '🇮🇹', currency: 'euro (€)', language: 'Italiano' },
  { code: 'CA', label: 'Canadá', osmName: 'Canada', flag: '🇨🇦', currency: 'dólar (CA$)', language: 'Inglês / Francês' },
] as const


export type DealPriority = 'low' | 'medium' | 'high'

export type SalesDeal = {
  id: string
  organization_id: string
  lead_id: string
  title: string
  value: number | null
  stage: LeadStatus
  priority: DealPriority
  probability: number | null
  expected_close_date: string | null
  owner: string | null
  source: string | null
  product: string | null
  next_step: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export const DEAL_PRIORITIES: { id: DealPriority; label: string }[] = [
  { id: 'low', label: 'Baixa' },
  { id: 'medium', label: 'Média' },
  { id: 'high', label: 'Alta' },
]

export const DEAL_SOURCES = [
  'Prospecção',
  'Indicação',
  'Inbound',
  'Rede social',
  'Parceria',
  'Outro',
] as const

export const DEAL_PRODUCTS = [
  'Site institucional',
  'Landing page',
  'Site cinematográfico',
  'Retainer',
  'E-commerce',
  'Outro',
] as const

export type Client = {
  id: string
  organization_id: string
  lead_id: string | null
  company_name: string
  contact_name: string | null
  contact_email: string | null
  contact_phone: string | null
  created_at: string
}

export type BriefingStatus = 'draft' | 'sent' | 'in_progress' | 'completed'

export type BriefingType =
  | 'logo'
  | 'landing'
  | 'social'
  | 'branding'
  | 'video'
  | 'other'

export type Briefing = {
  id: string
  organization_id: string
  deal_id: string | null
  client_id: string | null
  title: string
  type: BriefingType
  status: BriefingStatus
  public_token: string | null
  created_at: string
  updated_at: string
}

export const BRIEFING_TYPES: {
  id: BriefingType
  label: string
  blurb: string
}[] = [
  { id: 'logo', label: 'Logo', blurb: 'Criação de logotipo e marca' },
  { id: 'landing', label: 'Landing Page', blurb: 'Página de conversão/vendas' },
  { id: 'social', label: 'Social Media / Criativos', blurb: 'Posts, stories e anúncios' },
  { id: 'branding', label: 'Branding / Identidade Visual', blurb: 'Identidade visual completa' },
  { id: 'video', label: 'Vídeo / Motion', blurb: 'Vídeos e animações' },
  { id: 'other', label: 'Outro', blurb: 'Outro tipo de projeto' },
]

export type ProjectMode = 'cinematic' | 'professional'
export type ProjectStatus =
  | 'draft'
  | 'preview'
  | 'in_development'
  | 'review'
  | 'ready'
  | 'delivered'

export type Project = {
  id: string
  organization_id: string
  client_id: string | null
  lead_id: string | null
  briefing_id: string | null
  name: string
  mode: ProjectMode
  status: ProjectStatus
  preview_url: string | null
  github_url: string | null
  agency_approved: boolean
  client_approved: boolean
  site_html: string | null
  created_at: string
  updated_at: string
}

export const LEAD_PIPELINE: { status: LeadStatus; label: string }[] = [
  { status: 'identified', label: 'Lead identificado' },
  { status: 'qualified', label: 'Lead qualificado' },
  { status: 'contacted', label: 'Contato realizado' },
  { status: 'negotiating', label: 'Em negociação' },
  { status: 'briefing_sent', label: 'Briefing enviado' },
  { status: 'preview_shown', label: 'Prévia apresentada' },
  { status: 'awaiting_approval', label: 'Aguardando aprovação' },
  { status: 'won', label: 'Venda fechada' },
  { status: 'in_development', label: 'Em desenvolvimento' },
  { status: 'delivered', label: 'Entregue' },
  { status: 'lost', label: 'Perdido' },
]

export const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: 'layout-dashboard' },
  { to: '/prospeccao', label: 'Prospecção', icon: 'radar' },
  { to: '/crm', label: 'CRM', icon: 'kanban' },
  { to: '/clientes', label: 'Clientes', icon: 'users' },
  { to: '/briefings', label: 'Briefings', icon: 'clipboard-list' },
  { to: '/projetos', label: 'Projetos', icon: 'folder-kanban' },
] as const
