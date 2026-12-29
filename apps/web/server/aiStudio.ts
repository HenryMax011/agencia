import { readFile } from 'node:fs/promises'
import path from 'node:path'
import type { Connect, Plugin } from 'vite'
import {
  SITE_FEATURES,
  SITE_FORMATS,
  SITE_STYLES,
  type BusinessAnalysis,
  type BusinessInfo,
  type SiteConcept,
  type SiteFeature,
  type SiteSection,
  type SiteStyle,
} from '../../../packages/shared/src/siteGeneration.ts'
import {
  CINEMA_EDIT_RULES,
  CINEMA_LAYOUT_RULES,
  CINEMA_SCENE_PROMPT,
  cinemaInitScript,
  compactCinema,
  hasCinema,
  installCinema,
  loadCinemaKit,
  restoreCinema,
  sanitizeScene,
} from './cinema.ts'
import { readBody, sendJson } from './http.ts'

const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models'
const DEFAULT_MODEL = 'gemini-flash-lite-latest'
const FALLBACK_MODEL = 'gemini-flash-latest'
const OVERLOADED = new Set([500, 502, 503, 504])
const RECITATION_STATUS = 424
const GEMINI_TIMEOUT_MS = 240_000
const MAX_SKILL_CHARS = 16_000
const MAX_HTML_CHARS = 120_000
const MAX_REQUEST_BYTES = 1_000_000

const LIBRARIES = {
  gsap: 'https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js',
  scrollTrigger: 'https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/ScrollTrigger.min.js',
}

const STYLE_SKILLS: Record<SiteStyle, string[]> = {
  'professional-gsap': [
    'web-design__build-awwwards-quality-sites',
    'web-design__landing-page',
    'web-design__gsap',
  ],
  'professional-micro': ['web-design__landing-page', 'ui__design-first-ui-prompting'],
  'cinematic-webgl': ['web-design__cinematic-scroll-storytelling', 'web-design__gsap'],
}

class HttpError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

type AiConfig = {
  apiKey: string | undefined
  model: string
  skillsDir: string
  cinemaKitPath: string
}

// —— Gemini ——

type GeminiPayload = {
  candidates?: {
    finishReason?: string
    content?: { parts?: { text?: string; thought?: boolean }[] }
  }[]
  promptFeedback?: { blockReason?: string }
  error?: { message?: string; status?: string }
}

type GeminiOptions = { system: string; prompt: string; json: boolean; temperature: number }

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Sobrecarga é comum no plano gratuito: tenta de novo e, se persistir, usa o modelo reserva. */
async function callGemini(config: AiConfig, options: GeminiOptions) {
  if (!config.apiKey) {
    throw new HttpError(
      503,
      'Gerador não configurado. Defina GEMINI_API_KEY no .env da raiz e reinicie o npm run dev.',
    )
  }

  const models = [...new Set([config.model, FALLBACK_MODEL])]
  let lastError: HttpError | null = null
  for (const model of models) {
    let temperature = options.temperature
    for (const delay of [0, 2_000, 6_000]) {
      if (delay) await sleep(delay)
      try {
        return await requestGemini(config, model, { ...options, temperature })
      } catch (err) {
        if (!(err instanceof HttpError)) throw err
        if (err.status === RECITATION_STATUS) {
          // Bloqueio por "recitação" de código conhecido: variar a amostragem costuma resolver.
          temperature = Math.min(1.3, temperature + 0.25)
        } else if (!OVERLOADED.has(err.status)) {
          throw err
        }
        lastError = err
      }
    }
  }
  throw new HttpError(
    lastError?.status === RECITATION_STATUS ? 422 : 503,
    lastError?.status === RECITATION_STATUS
      ? 'O Gemini bloqueou a resposta várias vezes (recitação). Tente de novo.'
      : `O Gemini está sobrecarregado agora. Tente de novo em instantes. (${lastError?.message ?? ''})`,
  )
}

async function requestGemini(config: AiConfig, model: string, options: GeminiOptions) {
  const response = await fetch(`${GEMINI_URL}/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': config.apiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: options.system }] },
      contents: [{ role: 'user', parts: [{ text: options.prompt }] }],
      generationConfig: {
        temperature: options.temperature,
        maxOutputTokens: 60_000,
        ...(options.json ? { responseMimeType: 'application/json' } : {}),
      },
    }),
    signal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
  })

  const payload = (await response.json().catch(() => null)) as GeminiPayload | null

  if (!response.ok) {
    if (response.status === 429) {
      throw new HttpError(
        429,
        'Limite gratuito do Gemini atingido. Aguarde um minuto e clique em continuar.',
      )
    }
    throw new HttpError(
      response.status,
      `Gemini: ${payload?.error?.message ?? `erro ${response.status}`}`,
    )
  }

  const candidate = payload?.candidates?.[0]
  const text = (candidate?.content?.parts ?? [])
    .filter((part) => !part.thought)
    .map((part) => part.text ?? '')
    .join('')
    .trim()

  if (candidate?.finishReason === 'MAX_TOKENS') {
    throw new HttpError(422, 'A resposta do Gemini foi cortada por tamanho. Tente de novo.')
  }
  if (candidate?.finishReason === 'RECITATION') {
    throw new HttpError(RECITATION_STATUS, 'O Gemini bloqueou a resposta (recitação).')
  }
  if (!text) {
    const reason = candidate?.finishReason ?? payload?.promptFeedback?.blockReason ?? 'vazia'
    throw new HttpError(422, `O Gemini não devolveu conteúdo (${reason}). Tente de novo.`)
  }
  return text
}

function stripFences(text: string) {
  return text
    .replace(/^\s*```[a-z]*\s*\n?/i, '')
    .replace(/\n?```\s*$/i, '')
    .trim()
}

function parseJson<T>(text: string): T {
  const clean = stripFences(text)
  try {
    return JSON.parse(clean) as T
  } catch {
    const start = clean.indexOf('{')
    const end = clean.lastIndexOf('}')
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(clean.slice(start, end + 1)) as T
      } catch {
        /* cai no erro abaixo */
      }
    }
    throw new HttpError(502, 'O Gemini devolveu um formato inválido. Tente de novo.')
  }
}

function parseHtmlDocument(text: string) {
  const clean = stripFences(text)
  const start = clean.search(/<!DOCTYPE html|<html/i)
  const end = clean.toLowerCase().lastIndexOf('</html>')
  if (start < 0 || end < 0) {
    throw new HttpError(502, 'O Gemini não devolveu um documento HTML completo. Tente de novo.')
  }
  return clean.slice(start, end + '</html>'.length)
}

// —— Skills e contexto ——

const skillCache = new Map<string, string>()

async function loadSkill(skillsDir: string, name: string) {
  const cached = skillCache.get(name)
  if (cached !== undefined) return cached
  let content = ''
  try {
    const raw = await readFile(path.join(skillsDir, name, 'SKILL.md'), 'utf8')
    content = raw.replace(/^---[\s\S]*?---\s*/, '').slice(0, MAX_SKILL_CHARS)
  } catch {
    content = ''
  }
  skillCache.set(name, content)
  return content
}

async function skillsBlock(skillsDir: string, names: string[]) {
  const parts = await Promise.all(
    names.map(async (name) => {
      const content = await loadSkill(skillsDir, name)
      return content ? `### Skill: ${name}\n${content}` : ''
    }),
  )
  const body = parts.filter(Boolean).join('\n\n')
  return body ? `\n\n## Playbooks (siga estas skills)\n\n${body}` : ''
}

const SOCIAL_HOSTS = /(instagram|facebook|fb|linktr|wa\.me|whatsapp|tiktok|linkedin|ifood)\./i

async function fetchSiteText(url: string | null) {
  if (!url || !/^https?:\/\//i.test(url) || SOCIAL_HOSTS.test(url)) return ''
  try {
    const response = await fetch(url, {
      headers: { 'User-Agent': 'AgencyOS/0.1 (analise de site informado)' },
      signal: AbortSignal.timeout(8_000),
    })
    if (!response.ok) return ''
    const html = await response.text()
    return html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 3_000)
  } catch {
    return ''
  }
}

function formatOf(id: unknown) {
  const format = SITE_FORMATS.find((item) => item.id === id)
  if (!format) throw new HttpError(400, 'Formato de site inválido.')
  return format
}

function styleOf(id: unknown) {
  const style = SITE_STYLES.find((item) => item.id === id)
  if (!style) throw new HttpError(400, 'Estilo de site inválido.')
  return style
}

function featuresOf(value: unknown): SiteFeature[] {
  if (!Array.isArray(value)) return []
  return SITE_FEATURES.filter((item) => value.includes(item.id)).map((item) => item.id)
}

function featuresBlock(features: SiteFeature[]) {
  if (!features.length) return ''
  const lines = SITE_FEATURES.filter((item) => features.includes(item.id)).map(
    (item) => `- ${item.label} (${item.id}): ${item.guide}`,
  )
  return `## Recursos obrigatórios do site\n${lines.join('\n')}`
}

function businessOf(value: unknown): BusinessInfo {
  const business = value as BusinessInfo | undefined
  if (!business?.company_name?.trim()) throw new HttpError(400, 'Informe a empresa.')
  return business
}

function businessBlock(business: BusinessInfo) {
  return [
    `Empresa: ${business.company_name}`,
    business.segment ? `Ramo: ${business.segment}` : null,
    business.city ? `Cidade: ${business.city}` : null,
    business.country ? `País: ${business.country}` : null,
    business.language ? `Idioma do site: ${business.language}` : null,
    business.phone ? `Telefone/WhatsApp: ${business.phone}` : null,
    business.email ? `E-mail: ${business.email}` : null,
    business.instagram ? `Instagram: ${business.instagram}` : null,
    business.address ? `Endereço: ${business.address}` : null,
    business.website_url ? `Site/rede atual: ${business.website_url}` : null,
    business.links ? `Outros links:\n${business.links}` : null,
    business.notes ? `Notas da prospecção:\n${business.notes}` : null,
    business.extra ? `Informações da agência sobre o cliente:\n${business.extra}` : null,
  ]
    .filter(Boolean)
    .join('\n')
}

const BASE_SYSTEM = `Você é o AI Studio da AgencyOS: diretor de arte, copywriter de conversão e desenvolvedor front-end sênior. Cria sites para pequenas e médias empresas locais com qualidade de agência premiada.

Princípios:
- Trabalhe a partir dos dados reais do negócio. Nunca invente prêmios, números, certificações, anos de mercado ou nomes de clientes.
- Depoimentos e fotos que dependem do cliente entram como conteúdo provisório marcado com data-placeholder="true" (ex.: depoimento genérico de "Cliente de <bairro>").
- Escreva no idioma indicado (padrão: português do Brasil), com copy específica para o ramo e a cidade — nada genérico.
- Se houver telefone, a ação principal é WhatsApp (link https://wa.me/ só com dígitos e código do país) ou ligação (tel:).`

const TECH_RULES = `Regras técnicas obrigatórias:
- Documento HTML único e autocontido: CSS em <style>, JS em <script> clássico. Nunca use type="module", import ou export.
- Bibliotecas permitidas, somente por estes CDNs e versões: GSAP ${LIBRARIES.gsap} e ScrollTrigger ${LIBRARIES.scrollTrigger}. Nenhuma outra biblioteca (cenas 3D só pelo AgencyOS Cinema Kit, injetado pelo sistema).
- Fontes pelo Google Fonts (<link>). Sem imagens externas: use gradientes, SVG inline e blocos com data-placeholder="true" onde entrariam fotos do cliente.
- O conteúdo precisa ficar visível sem JavaScript: nunca esconda elementos no CSS para animar depois (nada de opacity:0 ou visibility:hidden iniciais). Anime só com gsap.from()/gsap.fromTo() no JS.
- Respeite prefers-reduced-motion (window.matchMedia('(prefers-reduced-motion: reduce)')): se ativo, não anime.
- JS defensivo: confira window.gsap / window.ScrollTrigger antes de usar e registre ScrollTrigger com gsap.registerPlugin.
- Mobile first, responsivo até 1440px, sem rolagem horizontal. HTML semântico, contraste AA, foco visível, aria-label em ícones.
- Use as variáveis CSS --color-bg, --color-surface, --color-text, --color-muted, --color-accent, --font-display e --font-body.
- Cada seção é <section id="ID" data-section="ID"> e todo CSS/JS da seção fica escopado por #ID.
- Não use a biblioteca AOS nem atributos data-aos.`

function conceptBlock(concept: SiteConcept) {
  return `Conceito escolhido: ${concept.name}
${concept.summary}
Paleta: fundo ${concept.palette.background}, superfície ${concept.palette.surface}, texto ${concept.palette.text}, texto secundário ${concept.palette.muted}, destaque ${concept.palette.accent}
Tipografia: títulos "${concept.typography.display}", texto "${concept.typography.body}"
Tom de voz: ${concept.tone}
Movimento: ${concept.motion}
Seções na ordem: ${concept.sections.map((item) => `${item.id} (${item.title})`).join(', ')}`
}

function analysisBlock(analysis: BusinessAnalysis | undefined) {
  if (!analysis) return ''
  return `Análise do negócio: ${analysis.summary}
Público: ${analysis.audience}
Ação principal: ${analysis.primary_action}
Diferenciais: ${analysis.differentials.join('; ')}`
}

function systemFor(style: SiteStyle) {
  return style === 'cinematic-webgl'
    ? `${BASE_SYSTEM}\n\n${TECH_RULES}\n\n${CINEMA_LAYOUT_RULES}`
    : `${BASE_SYSTEM}\n\n${TECH_RULES}`
}

function slugifySection(value: unknown) {
  return String(value)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

/** Garante uma seção para cada recurso escolhido, mesmo que o modelo tenha esquecido algum. */
function withFeatureSections(sections: SiteSection[], features: SiteFeature[]) {
  const result = [...sections]
  for (const id of features) {
    const feature = SITE_FEATURES.find((item) => item.id === id)
    if (!feature) continue
    const existing = result.find(
      (section) => section.feature === id || section.id === feature.section.id,
    )
    if (existing) {
      existing.feature = id
      continue
    }
    result.push({ ...feature.section, goal: feature.guide, feature: id })
  }
  return result
}

function sanitizeConcepts(
  raw: { analysis?: BusinessAnalysis; concepts?: SiteConcept[] },
  style: SiteStyle,
  features: SiteFeature[],
) {
  const concepts = (raw.concepts ?? [])
    .filter((item) => item?.name && Array.isArray(item.sections) && item.sections.length > 0)
    .slice(0, 3)
    .map((item, index) => ({
      ...item,
      id: `conceito-${index + 1}`,
      sections: withFeatureSections(
        item.sections
          .filter((section) => section?.id && section.title)
          .map((section) => ({
            id: slugifySection(section.id),
            title: String(section.title),
            goal: String(section.goal ?? ''),
            feature: features.find((id) => id === section.feature),
          }))
          .filter(
            (section, idx, list) => section.id && list.findIndex((s) => s.id === section.id) === idx,
          ),
        features,
      ),
      scene: style === 'cinematic-webgl' ? sanitizeScene(item.scene, item) : undefined,
    }))
  if (!raw.analysis || concepts.length === 0) {
    throw new HttpError(502, 'O Gemini não devolveu conceitos válidos. Tente de novo.')
  }
  return { analysis: raw.analysis, concepts }
}

// —— Passos ——

async function generateConcepts(config: AiConfig, body: Record<string, unknown>) {
  const business = businessOf(body.business)
  const format = formatOf(body.format)
  const style = styleOf(body.style)
  const features = featuresOf(body.features)
  const siteText = await fetchSiteText(business.website_url)

  const system = `${BASE_SYSTEM}${await skillsBlock(config.skillsDir, [
    'web-design__landing-page',
    'ui__design-first-ui-prompting',
  ])}`

  const prompt = `Entenda o negócio abaixo e proponha 3 conceitos de site claramente diferentes entre si (paleta, tipografia, tom e estrutura).

## Negócio
${businessBlock(business)}
${siteText ? `\nTexto do site atual (para entender o que a empresa faz):\n${siteText}` : ''}

## Formato
${format.label}: ${format.guide}

## Estilo
${style.label}: ${style.guide}

${featuresBlock(features)}

## Resposta
Responda só com JSON neste formato:
{
  "analysis": {
    "summary": "o que a empresa faz e para quem, em 2 frases",
    "audience": "público principal",
    "primary_action": "ação principal que o site deve gerar",
    "differentials": ["3 a 5 diferenciais plausíveis a partir dos dados, sem inventar números"]
  },
  "concepts": [
    {
      "id": "conceito-1",
      "name": "nome curto e memorável do conceito",
      "summary": "direção criativa em 2 frases",
      "palette": { "background": "#hex", "surface": "#hex", "text": "#hex", "muted": "#hex", "accent": "#hex" },
      "typography": { "display": "fonte do Google Fonts para títulos", "body": "fonte do Google Fonts para texto" },
      "tone": "tom de voz",
      "motion": "como o movimento se comporta neste conceito",
      "sections": [{ "id": "hero", "title": "Título da seção", "goal": "o que a seção precisa comunicar", "feature": "id do recurso que a seção entrega (omita se nenhum)" }]${
        style.id === 'cinematic-webgl'
          ? `,
      "scene": { "preset": "...", "hero": "...", "material": "...", "particles": "...", "grade": "...", "sun_elevation": 8, "sun_azimuth": 180, "sun_color": "#hex", "sky_zenith": "#hex", "sky_horizon": "#hex", "object_color": "#hex", "ground_color": "#hex", "mood": "..." }`
          : ''
      }
    }
  ]
}
Regras: a primeira seção é sempre "hero"; ids em minúsculas com hífen; não inclua cabeçalho/menu nem rodapé como seções; contraste AA entre texto e fundo.${
    features.length
      ? ' Cada recurso obrigatório precisa de uma seção com "feature" igual ao id do recurso, posicionada onde faz sentido na narrativa (ex.: formulários perto do fim, links rápidos logo após o hero ou no fim).'
      : ''
  }${style.id === 'cinematic-webgl' ? `\n\n${CINEMA_SCENE_PROMPT}` : ''}`

  const text = await callGemini(config, { system, prompt, json: true, temperature: 0.9 })
  return sanitizeConcepts(parseJson(text), style.id, features)
}

async function generateScaffold(config: AiConfig, body: Record<string, unknown>) {
  const business = businessOf(body.business)
  const format = formatOf(body.format)
  const style = styleOf(body.style)
  const concept = body.concept as SiteConcept | undefined
  if (!concept?.sections?.length) throw new HttpError(400, 'Escolha um conceito.')

  const system = `${systemFor(style.id)}${await skillsBlock(config.skillsDir, STYLE_SKILLS[style.id])}`
  const cinematic = style.id === 'cinematic-webgl'

  const markers = concept.sections.map((item) => `<!-- section:${item.id} -->`).join('\n')

  const prompt = `Crie a ESTRUTURA BASE (scaffold) do site. As seções serão geradas depois, uma a uma.

## Negócio
${businessBlock(business)}

${analysisBlock(body.analysis as BusinessAnalysis | undefined)}

## Formato
${format.label}: ${format.guide}

## Estilo
${style.label}: ${style.guide}

## ${conceptBlock(concept)}

${featuresBlock(featuresOf(body.features))}

## O scaffold deve conter
- <head>: meta charset/viewport, <title> e meta description com a empresa e a cidade, Google Fonts das duas fontes, e <style id="site-base"> com :root (as variáveis CSS do conceito), reset, tipografia, container, botões, cabeçalho/menu e rodapé.
- ${cinematic ? '<canvas id="aos-cinema" aria-hidden="true"></canvas> como primeiro filho do <body>. ' : ''}<header> fixo com a marca (monograma/wordmark em texto ou SVG), links de âncora para as seções e o CTA principal; menu mobile acessível.
- <main> contendo EXATAMENTE estes marcadores, nesta ordem, e nada mais:
${markers}
- <footer> com os contatos reais informados (telefone/WhatsApp, e-mail, Instagram, endereço, cidade) e o CTA principal.
- Antes de </body>, estes scripts nesta ordem: <script src="${LIBRARIES.gsap}"></script> <script src="${LIBRARIES.scrollTrigger}"></script> e depois <script id="site-base-js"> com o menu mobile, rolagem suave das âncoras e cabeçalho que muda ao rolar.${
    cinematic
      ? `\n- Cena 3D do conceito (já configurada pelo sistema): ${concept.scene?.mood || 'cena procedural ligada ao negócio'}. Não escreva código de cena.`
      : ''
  }

Devolva só o documento HTML completo, começando em <!DOCTYPE html>.`

  const text = await callGemini(config, { system, prompt, json: false, temperature: 0.6 })
  // O modelo às vezes cria seções provisórias ao lado dos marcadores; o <main> fica só com eles.
  const html = parseHtmlDocument(text).replace(
    /<main\b([^>]*)>[\s\S]*?<\/main>/i,
    (_full, attrs: string) => `<main${attrs}>\n${markers}\n</main>`,
  )
  if (!cinematic) return { html }

  const scene = sanitizeScene(concept.scene, concept)
  const kit = await loadCinemaKit(config.cinemaKitPath)
  return { html: installCinema(html, kit, cinemaInitScript(scene, concept, business)) }
}

async function generateSection(config: AiConfig, body: Record<string, unknown>) {
  const business = businessOf(body.business)
  const format = formatOf(body.format)
  const style = styleOf(body.style)
  const concept = body.concept as SiteConcept | undefined
  const section = body.section as SiteSection | undefined
  const html = typeof body.html === 'string' ? body.html : ''
  if (!concept || !section?.id) throw new HttpError(400, 'Seção inválida.')

  const system = `${systemFor(style.id)}${await skillsBlock(config.skillsDir, STYLE_SKILLS[style.id])}`

  const feature = SITE_FEATURES.find((item) => item.id === section.feature)
  const prompt = `Gere a seção "${section.title}" (id "${section.id}") do site abaixo.
Objetivo da seção: ${section.goal}${
    feature ? `\nEsta seção entrega o recurso "${feature.label}": ${feature.guide}` : ''
  }

## Negócio
${businessBlock(business)}

${analysisBlock(body.analysis as BusinessAnalysis | undefined)}

## Formato
${format.label}: ${format.guide}

## Estilo
${style.label}: ${style.guide}

## ${conceptBlock(concept)}

## Site atual (estrutura base e seções já prontas)
${compactCinema(html).slice(0, MAX_HTML_CHARS)}

## Resposta
Responda só com JSON: { "html": "...", "css": "...", "js": "..." }
- "html": somente <section id="${section.id}" data-section="${section.id}">…</section>, coerente com o que já existe (mesmas classes utilitárias e variáveis) e sem repetir conteúdo de outras seções.
- "css": somente regras escopadas por #${section.id} (inclua as media queries da seção).
- "js": código da seção (sem <script>), escopado por #${section.id}, usando GSAP/ScrollTrigger quando o estilo pedir. Pode ser "" se não houver interação.`

  const text = await callGemini(config, { system, prompt, json: true, temperature: 0.6 })
  const part = parseJson<{ html?: string; css?: string; js?: string }>(text)
  if (!part.html || !/<section\b/i.test(part.html)) {
    throw new HttpError(502, `O Gemini não devolveu a seção "${section.title}". Tente de novo.`)
  }
  return { html: part.html, css: part.css ?? '', js: part.js ?? '' }
}

async function editSite(config: AiConfig, body: Record<string, unknown>) {
  const original = typeof body.html === 'string' ? body.html : ''
  const instruction = typeof body.instruction === 'string' ? body.instruction.trim() : ''
  if (!original) throw new HttpError(400, 'Não há site para editar.')
  if (!instruction) throw new HttpError(400, 'Descreva o ajuste.')
  const cinematic = hasCinema(original)
  const html = compactCinema(original)
  if (html.length > MAX_HTML_CHARS) throw new HttpError(413, 'O site é grande demais para editar com IA.')

  const system = `${BASE_SYSTEM}\n\n${TECH_RULES}${cinematic ? `\n\n${CINEMA_EDIT_RULES}` : ''}${await skillsBlock(
    config.skillsDir,
    ['codex__html-to-interaction-prompts'],
  )}`

  const prompt = `Aplique o ajuste pedido no site abaixo.

## Ajuste pedido
${instruction}

## Regras da edição
- Mude só o necessário para atender o pedido; preserve todo o resto (textos, seções, ids, scripts, estilos e marcações data-placeholder).
- Mantenha as regras técnicas.

## Site atual
${html}

Devolva só o documento HTML completo atualizado, começando em <!DOCTYPE html>.`

  const text = await callGemini(config, { system, prompt, json: false, temperature: 0.4 })
  const edited = parseHtmlDocument(text)
  if (!cinematic) return { html: edited }
  return { html: restoreCinema(edited, await loadCinemaKit(config.cinemaKitPath)) }
}

// —— Rotas ——

type Step = (config: AiConfig, body: Record<string, unknown>) => Promise<unknown>

function route(config: AiConfig, step: Step): Connect.NextHandleFunction {
  return (req, res) => {
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'Use POST.' })
      return
    }
    readBody(req, MAX_REQUEST_BYTES)
      .then((raw) => {
        let body: Record<string, unknown>
        try {
          body = JSON.parse(raw) as Record<string, unknown>
        } catch {
          throw new HttpError(400, 'Requisição inválida.')
        }
        return step(config, body)
      })
      .then((payload) => sendJson(res, 200, payload))
      .catch((err: Error) => {
        const status = err instanceof HttpError ? err.status : 502
        const message =
          err.name === 'TimeoutError'
            ? 'O Gemini demorou demais para responder. Tente de novo.'
            : err.message
        sendJson(res, status, { error: message })
      })
  }
}

/** AI Studio: gera sites com o Gemini sem expor a chave no navegador. */
export function aiStudio(options: {
  apiKey: string | undefined
  model: string | undefined
  repoRoot: string
}): Plugin {
  const config: AiConfig = {
    apiKey: options.apiKey?.trim() || undefined,
    model: options.model?.trim() || DEFAULT_MODEL,
    skillsDir: path.join(options.repoRoot, 'docs', 'references', 'skills'),
    cinemaKitPath: path.join(options.repoRoot, 'apps', 'web', 'server', 'runtime', 'cinema-kit.js'),
  }

  const register = (middlewares: Connect.Server) => {
    middlewares.use('/api/ai/site/concepts', route(config, generateConcepts))
    middlewares.use('/api/ai/site/scaffold', route(config, generateScaffold))
    middlewares.use('/api/ai/site/section', route(config, generateSection))
    middlewares.use('/api/ai/site/edit', route(config, editSite))
  }

  return {
    name: 'agencyos-ai-studio',
    configureServer(server) {
      register(server.middlewares)
    },
    configurePreviewServer(server) {
      register(server.middlewares)
    },
  }
}
