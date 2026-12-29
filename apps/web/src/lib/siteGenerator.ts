import {
  PROSPECT_COUNTRIES,
  type BusinessAnalysis,
  type BusinessInfo,
  type Lead,
  type SiteConcept,
  type SiteConceptsResponse,
  type SiteFeature,
  type SiteFormat,
  type SiteSection,
  type SiteSectionResponse,
  type SiteStyle,
} from '@agencyos/shared'

export type GeneratorContact = {
  phone: string
  email: string
  instagram: string
  address: string
  links: string
}

export type GeneratorSetup = {
  format: SiteFormat
  style: SiteStyle
  features: SiteFeature[]
  contact: GeneratorContact
  extra: string
}

export type GeneratorState = GeneratorSetup & {
  analysis: BusinessAnalysis | null
  concepts: SiteConcept[]
  conceptId: string | null
  /** Etapas concluídas: "scaffold" e ids de seção. */
  done: string[]
}

const STORAGE_PREFIX = 'agencyos:site-generator:'

function noteValue(notes: string | null, label: string) {
  const match = notes?.match(new RegExp(`^${label}:\\s*(.+)$`, 'mi'))
  return match?.[1]?.trim() || null
}

function instagramFrom(...sources: (string | null)[]) {
  for (const source of sources) {
    const url = source?.match(/instagram\.com\/([a-z0-9._]+)/i)
    if (url) return `@${url[1]}`
    const handle = source?.match(/(?:^|\s)@([a-z0-9._]{3,30})\b/i)
    if (handle) return `@${handle[1]}`
  }
  return ''
}

export function contactFromLead(lead: Lead): GeneratorContact {
  return {
    phone: noteValue(lead.notes, 'Tel') ?? '',
    email: noteValue(lead.notes, 'E-mail') ?? '',
    instagram: instagramFrom(lead.website_url, lead.notes),
    address: noteValue(lead.notes, 'Endereço') ?? '',
    links: '',
  }
}

export function emptyGeneratorState(lead: Lead): GeneratorState {
  return {
    format: 'landing',
    style: 'professional-gsap',
    features: ['links', 'contact-form'],
    contact: contactFromLead(lead),
    extra: '',
    analysis: null,
    concepts: [],
    conceptId: null,
    done: [],
  }
}

export function loadGeneratorState(lead: Lead): GeneratorState {
  const base = emptyGeneratorState(lead)
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${lead.id}`)
    if (raw) {
      const saved = JSON.parse(raw) as Partial<GeneratorState>
      return { ...base, ...saved, contact: { ...base.contact, ...saved.contact } }
    }
  } catch {
    /* ignore */
  }
  return base
}

export function saveGeneratorState(leadId: string, state: GeneratorState) {
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${leadId}`, JSON.stringify(state))
  } catch {
    /* ignore */
  }
}

export function businessFromLead(lead: Lead, setup: Pick<GeneratorSetup, 'contact' | 'extra'>): BusinessInfo {
  const country = PROSPECT_COUNTRIES.find(
    (item) => item.label === lead.country || item.code === lead.country,
  )
  const value = (text: string) => text.trim() || null
  return {
    company_name: lead.company_name,
    segment: lead.segment,
    city: lead.city,
    country: lead.country,
    language: country?.language ?? 'Português',
    website_url: lead.website_url,
    phone: value(setup.contact.phone),
    email: value(setup.contact.email),
    instagram: value(setup.contact.instagram),
    address: value(setup.contact.address),
    links: value(setup.contact.links),
    notes: lead.notes,
    extra: value(setup.extra),
  }
}

async function callAi<T>(route: string, body: unknown, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`/api/ai/site/${route}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  })
  const payload = (await response.json().catch(() => null)) as (T & { error?: string }) | null
  if (!response.ok || !payload) {
    throw new Error(payload?.error ?? `Falha no gerador (${response.status}).`)
  }
  return payload
}

type BuildContext = {
  business: BusinessInfo
  format: SiteFormat
  style: SiteStyle
  features: SiteFeature[]
  analysis: BusinessAnalysis | null
  concept: SiteConcept
}

export function requestConcepts(
  input: { business: BusinessInfo; format: SiteFormat; style: SiteStyle; features: SiteFeature[] },
  signal?: AbortSignal,
) {
  return callAi<SiteConceptsResponse>('concepts', input, signal)
}

export async function requestScaffold(ctx: BuildContext, signal?: AbortSignal) {
  const { html } = await callAi<{ html: string }>('scaffold', ctx, signal)
  return html
}

export function requestSection(
  ctx: BuildContext & { section: SiteSection; html: string },
  signal?: AbortSignal,
) {
  return callAi<SiteSectionResponse>('section', ctx, signal)
}

export async function requestEdit(input: { html: string; instruction: string }, signal?: AbortSignal) {
  const { html } = await callAi<{ html: string }>('edit', input, signal)
  return html
}

function insertBefore(html: string, closingTag: RegExp, block: string) {
  // Replacer em função: o código gerado pode conter "$" e não deve ser interpretado.
  return closingTag.test(html) ? html.replace(closingTag, (tag) => `${block}\n${tag}`) : `${html}\n${block}`
}

export function insertSection(html: string, section: SiteSection, part: SiteSectionResponse) {
  const marker = `<!-- section:${section.id} -->`
  const sectionHtml = part.html.trim()

  let next = html.includes(marker)
    ? html.replace(marker, () => sectionHtml)
    : /<\/main>/i.test(html)
      ? insertBefore(html, /<\/main>/i, sectionHtml)
      : insertBefore(html, /<footer\b/i, sectionHtml)

  if (part.css.trim()) {
    next = insertBefore(
      next,
      /<\/head>/i,
      `<style id="section-${section.id}">\n${part.css.trim()}\n</style>`,
    )
  }

  if (part.js.trim()) {
    const guarded = `(function () {\n  try {\n${part.js.trim()}\n  } catch (error) {\n    console.error('[${section.id}]', error)\n  }\n})();`
    next = insertBefore(
      next,
      /<\/body>/i,
      `<script id="section-${section.id}-js">\n${guarded}\n</script>`,
    )
  }

  return next
}
