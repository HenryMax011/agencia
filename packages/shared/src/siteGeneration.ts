export type SiteFormat = 'landing' | 'institutional'

export type SiteStyle = 'professional-gsap' | 'professional-micro' | 'cinematic-webgl'

export const SITE_FORMATS: {
  id: SiteFormat
  label: string
  blurb: string
  guide: string
}[] = [
  {
    id: 'landing',
    label: 'Landing page',
    blurb: 'Uma oferta, um público e uma ação principal (WhatsApp, ligação, agendamento).',
    guide:
      'Landing page de conversão: uma oferta → um público → uma ação principal. Hero com proposta de valor e CTA, benefícios/problema resolvido, oferta ou serviços, como funciona, prova social, FAQ curto e CTA final. Repita o mesmo CTA ao longo da página. Entre 6 e 8 seções.',
  },
  {
    id: 'institutional',
    label: 'Site institucional',
    blurb: 'Apresenta a empresa: sobre, serviços, diferenciais, depoimentos e contato.',
    guide:
      'Site institucional one-page com navegação por âncoras: hero, sobre a empresa, serviços, diferenciais, galeria/portfólio (com espaços para fotos do cliente), depoimentos, localização e horário, contato. Transmite confiança e facilita o contato. Entre 7 e 9 seções.',
  },
]

export const SITE_STYLES: {
  id: SiteStyle
  label: string
  blurb: string
  mode: 'professional' | 'cinematic'
  guide: string
}[] = [
  {
    id: 'professional-gsap',
    label: 'Profissional com GSAP',
    blurb: 'Visual premium com animações de entrada e scroll suaves.',
    mode: 'professional',
    guide:
      'Estilo profissional premium (referência Rapid Image Layers / Awwwards): layout editorial com hierarquia forte, hero com camadas animadas na entrada (timeline GSAP), revelações por seção com ScrollTrigger (y + autoAlpha, stagger curto), micro-interações em botões e cards. Movimento com propósito, nunca exagerado.',
  },
  {
    id: 'professional-micro',
    label: 'Minimalista',
    blurb: 'Página enxuta em coluna única, estilo Linktree: mobile first e carrega rápido.',
    mode: 'professional',
    guide:
      'Estilo micro (referência Linktree/Kiwify): coluna única centralizada (máx. ~560px), mobile first, avatar/monograma da marca, botões grandes empilhados (WhatsApp, ligar, rota no mapa, Instagram se houver), blocos curtos de oferta. Animações mínimas (entrada leve com GSAP ou CSS). Prioridade: carregar rápido e converter no celular.',
  },
  {
    id: 'cinematic-webgl',
    label: 'Cinematográfico realista (WebGL)',
    blurb: 'Cena 3D realista que reage ao scroll: céu HDR, reflexos, luz volumétrica. Impacto máximo.',
    mode: 'cinematic',
    guide:
      'Estilo cinematográfico realista (referência Sylva Hero / Kage): a cena 3D em tela cheia atrás do conteúdo é renderizada pelo AgencyOS Cinema Kit (ruído procedural, mapas de normais/rugosidade/oclusão, céu HDR, sombras suaves, reflexo planar, dispersão de luz, partículas, luz volumétrica, desfoque de movimento e correção de cor), com a câmera dirigida pelo progresso de scroll 0–1. Capítulos como "takes" contínuos, paleta restrita, tipografia editorial grande, overlays de texto que entram e saem com GSAP ScrollTrigger, sempre legíveis sobre a cena.',
  },
]

export type SiteFeature =
  | 'links'
  | 'contact-form'
  | 'quote-form'
  | 'booking-form'
  | 'gallery'
  | 'testimonials'
  | 'faq'
  | 'map'
  | 'pricing'
  | 'catalog'

const FORM_GUIDE =
  'Formulário com <label> visível em cada campo, type/autocomplete/required corretos e mensagens de erro acessíveis. Funciona sem servidor: no envio, o JS monta uma mensagem com os campos e abre https://wa.me/<telefone só dígitos com DDI>?text=<encodeURIComponent(mensagem)> (se houver telefone) ou mailto:<e-mail>?subject=…&body=… (se houver e-mail), chamando window.open/location direto no handler de submit (sem setTimeout, senão o navegador bloqueia o pop-up); depois mostra uma confirmação inline com aria-live. Nunca envie dados para APIs externas.'

/** Recursos combináveis com qualquer formato e estilo; cada um garante ao menos uma seção. */
export const SITE_FEATURES: {
  id: SiteFeature
  label: string
  blurb: string
  section: { id: string; title: string }
  guide: string
}[] = [
  {
    id: 'links',
    label: 'Links rápidos',
    blurb: 'Botões grandes estilo Linktree: WhatsApp, Instagram, rota, e-mail.',
    section: { id: 'links', title: 'Links rápidos' },
    guide:
      'Bloco de links estilo Linktree dentro do site: botões grandes empilhados (mín. 52px de altura, ícone + texto) para WhatsApp, ligar, Instagram, rota no Google Maps (https://www.google.com/maps/search/?api=1&query=<endereço codificado>), e-mail e outros links informados. Use só os canais que existirem nos dados.',
  },
  {
    id: 'contact-form',
    label: 'Formulário de contato',
    blurb: 'Nome, telefone e mensagem — envia pelo WhatsApp ou e-mail.',
    section: { id: 'contato', title: 'Fale conosco' },
    guide: `Formulário de contato <form data-form="contato"> com nome, telefone/WhatsApp, e-mail (opcional) e mensagem. ${FORM_GUIDE}`,
  },
  {
    id: 'quote-form',
    label: 'Pedido de orçamento',
    blurb: 'Campos do serviço desejado para o cliente pedir orçamento.',
    section: { id: 'orcamento', title: 'Peça um orçamento' },
    guide: `Formulário de orçamento <form data-form="orcamento"> com nome, contato, serviço desejado (select com os serviços do negócio), detalhes e prazo. ${FORM_GUIDE}`,
  },
  {
    id: 'booking-form',
    label: 'Agendamento',
    blurb: 'Pedido de horário com data e período preferidos.',
    section: { id: 'agendamento', title: 'Agende um horário' },
    guide: `Formulário de agendamento <form data-form="agendamento"> com nome, contato, serviço, data preferida (type="date") e período (manhã/tarde/noite). Deixe claro que é um pedido de horário a confirmar. ${FORM_GUIDE}`,
  },
  {
    id: 'gallery',
    label: 'Galeria / portfólio',
    blurb: 'Grade de fotos ou trabalhos (espaços para fotos do cliente).',
    section: { id: 'galeria', title: 'Galeria' },
    guide:
      'Galeria em grade responsiva com legendas; cada foto é um bloco data-placeholder="true" com gradiente e descrição do que deve entrar ali.',
  },
  {
    id: 'testimonials',
    label: 'Depoimentos',
    blurb: 'Prova social com depoimentos provisórios marcados.',
    section: { id: 'depoimentos', title: 'Depoimentos' },
    guide:
      'Depoimentos em cards; como não há depoimentos reais, use textos provisórios marcados com data-placeholder="true".',
  },
  {
    id: 'faq',
    label: 'Perguntas frequentes',
    blurb: 'Dúvidas comuns do ramo em acordeão acessível.',
    section: { id: 'faq', title: 'Perguntas frequentes' },
    guide:
      'FAQ com 5 a 7 perguntas reais do ramo, em <details>/<summary> (acessível e funciona sem JS).',
  },
  {
    id: 'map',
    label: 'Mapa e horário',
    blurb: 'Endereço, mapa incorporado e horário de atendimento.',
    section: { id: 'localizacao', title: 'Onde estamos' },
    guide:
      'Localização com endereço, botão "Como chegar" (Google Maps) e mapa em <iframe loading="lazy" src="https://www.google.com/maps?q=<endereço codificado>&output=embed">; horário de atendimento como data-placeholder="true" se não for informado.',
  },
  {
    id: 'pricing',
    label: 'Planos e preços',
    blurb: 'Tabela de planos ou pacotes com destaque no recomendado.',
    section: { id: 'planos', title: 'Planos e preços' },
    guide:
      'Planos/pacotes em cards com o recomendado em destaque; valores não informados ficam como "Sob consulta" ou data-placeholder="true" — nunca invente preços.',
  },
  {
    id: 'catalog',
    label: 'Cardápio / catálogo',
    blurb: 'Lista de produtos ou serviços organizada por categoria.',
    section: { id: 'catalogo', title: 'Cardápio / catálogo' },
    guide:
      'Catálogo/cardápio por categorias com nome, descrição curta e preço (ou "consulte"); itens não informados ficam como data-placeholder="true".',
  },
]

/** Recursos de renderização que todo site cinematográfico realista usa. */
export const CINEMA_FEATURES = [
  'Ruído procedural',
  'Mapa de normais',
  'Mapa de rugosidade',
  'Oclusão de ambiente',
  'Céu HDRI',
  'Sombras suaves',
  'Reflexo planar',
  'Dispersão de luz',
  'Partículas',
  'Luz volumétrica',
  'Desfoque de movimento',
  'Correção de cor',
] as const

export const CINEMA_PRESETS = {
  water: 'Lago espelhado com montanhas ao longe',
  terrain: 'Vale com relevo e lagoa refletora',
  studio: 'Estúdio com piso polido refletivo',
} as const

export const CINEMA_HEROES = {
  monolith: 'Monólitos esculpidos',
  arch: 'Arco / portal',
  spheres: 'Esferas flutuantes',
  rings: 'Anéis em órbita',
  rocks: 'Rochas naturais',
  columns: 'Colunata clássica',
} as const

export const CINEMA_MATERIALS = {
  stone: 'Pedra',
  metal: 'Metal escovado',
  ceramic: 'Cerâmica polida',
} as const

export const CINEMA_PARTICLES = {
  dust: 'Poeira na luz',
  embers: 'Brasas subindo',
  snow: 'Neve',
  fireflies: 'Vaga-lumes',
  none: 'Sem partículas',
} as const

export const CINEMA_GRADES = {
  warm: 'Quente (golden hour)',
  cool: 'Frio (azulado)',
  neutral: 'Neutro',
  noir: 'Noir (dessaturado)',
} as const

export type CinemaScene = {
  preset: keyof typeof CINEMA_PRESETS
  hero: keyof typeof CINEMA_HEROES
  material: keyof typeof CINEMA_MATERIALS
  particles: keyof typeof CINEMA_PARTICLES
  grade: keyof typeof CINEMA_GRADES
  sun_elevation: number
  sun_azimuth: number
  sun_color: string
  sky_zenith: string
  sky_horizon: string
  object_color: string
  ground_color: string
  mood: string
}

export type BusinessInfo = {
  company_name: string
  segment: string | null
  city: string | null
  country: string | null
  language: string | null
  website_url: string | null
  phone: string | null
  email: string | null
  instagram: string | null
  address: string | null
  /** Outros links do cliente, um por linha. */
  links: string | null
  notes: string | null
  extra: string | null
}

export type SiteSection = {
  id: string
  title: string
  goal: string
  /** Recurso que esta seção entrega, quando houver. */
  feature?: SiteFeature
}

export type SiteConcept = {
  id: string
  name: string
  summary: string
  palette: {
    background: string
    surface: string
    text: string
    muted: string
    accent: string
  }
  typography: {
    display: string
    body: string
  }
  tone: string
  motion: string
  sections: SiteSection[]
  /** Só no estilo cinematográfico realista: a cena 3D do Cinema Kit. */
  scene?: CinemaScene
}

export type BusinessAnalysis = {
  summary: string
  audience: string
  primary_action: string
  differentials: string[]
}

export type SiteConceptsResponse = {
  analysis: BusinessAnalysis
  concepts: SiteConcept[]
}

export type SiteSectionResponse = {
  html: string
  css: string
  js: string
}

export type SiteGenerationInput = {
  business: BusinessInfo
  format: SiteFormat
  style: SiteStyle
  features: SiteFeature[]
}
