import {
  PROSPECT_COUNTRIES,
  PROSPECT_SEGMENTS,
} from '@agencyos/shared'

export type ProspectSource = 'google' | 'osm'

export const PROSPECT_SOURCE_LABEL: Record<ProspectSource, string> = {
  google: 'Google',
  osm: 'OpenStreetMap',
}

export type ProspectHit = {
  external_id: string
  source: ProspectSource
  company_name: string
  segment: string
  country: string
  country_code: string
  city: string | null
  region: string | null
  address: string | null
  website_url: string | null
  phone: string | null
  email: string | null
  maps_url: string | null
  rating: number | null
  reviews: number | null
  score: number
  opportunity: string
  lat: number | null
  lon: number | null
}

export type ProspectResult = {
  source: ProspectSource
  hits: ProspectHit[]
}

type ProspectOptions = {
  segmentId: string
  countryCode: string
  city?: string
  customLabel?: string
  limit?: number
  signal?: AbortSignal
}

type Country = (typeof PROSPECT_COUNTRIES)[number]

type SearchContext = {
  country: Country
  segmentLabel: string
  googleQuery: string
  osmFilters: readonly string[]
  typedCity: string | null
  limit: number
  signal?: AbortSignal
}

type Signals = {
  website: string | null
  social: string | null
  phone: string | null
  email: string | null
  reviews: number | null
  rating: number | null
  hasHours: boolean
}

/** Capitais / hubs para busca rápida quando a cidade não é informada. */
const COUNTRY_HUBS: Record<string, { city: string; lat: number; lon: number }> = {
  BR: { city: 'São Paulo', lat: -23.5505, lon: -46.6333 },
  PT: { city: 'Lisboa', lat: 38.7223, lon: -9.1393 },
  US: { city: 'New York', lat: 40.7128, lon: -74.006 },
  ES: { city: 'Madrid', lat: 40.4168, lon: -3.7038 },
  MX: { city: 'Ciudad de México', lat: 19.4326, lon: -99.1332 },
  AR: { city: 'Buenos Aires', lat: -34.6037, lon: -58.3816 },
  CL: { city: 'Santiago', lat: -33.4489, lon: -70.6693 },
  CO: { city: 'Bogotá', lat: 4.711, lon: -74.0721 },
  UY: { city: 'Montevideo', lat: -34.9011, lon: -56.1645 },
  PE: { city: 'Lima', lat: -12.0464, lon: -77.0428 },
  GB: { city: 'London', lat: 51.5074, lon: -0.1278 },
  DE: { city: 'Berlin', lat: 52.52, lon: 13.405 },
  FR: { city: 'Paris', lat: 48.8566, lon: 2.3522 },
  IT: { city: 'Milano', lat: 45.4642, lon: 9.19 },
  CA: { city: 'Toronto', lat: 43.6532, lon: -79.3832 },
}

/** Domínios que indicam presença só em rede social / agregador, não um site próprio. */
const SOCIAL_HOSTS = [
  'instagram.com',
  'facebook.com',
  'fb.com',
  'linktr.ee',
  'wa.me',
  'whatsapp.com',
  'tiktok.com',
  'linkedin.com',
  'ifood.com.br',
  'business.site',
]

class ProviderUnavailableError extends Error {}

function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, '').toLowerCase()
  } catch {
    return null
  }
}

function isSocialOnly(url: string) {
  const host = hostOf(url)
  if (!host) return false
  return SOCIAL_HOSTS.some((item) => host === item || host.endsWith(`.${item}`))
}

function normalizeWebsite(raw?: string) {
  if (!raw?.trim()) return null
  const value = raw.trim()
  if (value.startsWith('http://') || value.startsWith('https://')) return value
  return `https://${value}`
}

function scoreSignals(signals: Signals): { score: number; opportunity: string } {
  let score = 50
  const reasons: string[] = []

  if (signals.website && !isSocialOnly(signals.website)) {
    score += 4
    reasons.push('possui site — avaliar qualidade visual')
  } else if (signals.website) {
    score += 22
    reasons.push(`só tem ${hostOf(signals.website)} como site`)
  } else if (signals.social) {
    score += 22
    reasons.push(`só tem ${signals.social}, sem site próprio`)
  } else {
    score += 28
    reasons.push('sem website')
  }

  if (signals.phone) {
    score += 8
    reasons.push('telefone disponível')
  }
  if (signals.email) {
    score += 6
    reasons.push('e-mail disponível')
  }
  if (!signals.phone && !signals.email) {
    score -= 10
    reasons.push('sem contato público')
  }

  if (signals.reviews != null) {
    if (signals.reviews >= 100) {
      score += 6
      reasons.push(`${signals.reviews} avaliações — negócio movimentado`)
    } else if (signals.reviews >= 20) {
      score += 4
      reasons.push(`${signals.reviews} avaliações`)
    } else if (signals.reviews < 5) {
      score -= 4
      reasons.push('pouca presença no Google')
    }
    if (signals.rating != null && signals.rating >= 4.3 && signals.reviews >= 20) {
      score += 3
      reasons.push(`nota ${signals.rating.toFixed(1)}`)
    }
  }

  if (signals.hasHours) score += 2

  return {
    score: Math.max(1, Math.min(99, score)),
    opportunity: reasons.join(' · '),
  }
}

async function postJson<T>(url: string, body: unknown, signal?: AbortSignal) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  })
  const payload = (await response.json().catch(() => null)) as (T & { error?: string }) | null
  return { response, payload }
}

function rank(hits: ProspectHit[], limit: number) {
  return hits.sort((a, b) => b.score - a.score).slice(0, limit)
}

// —— Google Places (pago; só roda com GOOGLE_PLACES_API_KEY) ——

type GooglePlace = {
  id: string
  displayName?: { text?: string }
  formattedAddress?: string
  addressComponents?: { longText?: string; shortText?: string; types?: string[] }[]
  location?: { latitude: number; longitude: number }
  businessStatus?: string
  websiteUri?: string
  nationalPhoneNumber?: string
  internationalPhoneNumber?: string
  rating?: number
  userRatingCount?: number
  regularOpeningHours?: unknown
  googleMapsUri?: string
}

type GooglePage = { places?: GooglePlace[]; nextPageToken?: string }

/** A Places API devolve no máximo 20 por página e 60 por busca. */
const GOOGLE_MAX_PAGES = 3

function googleAddressPart(place: GooglePlace, types: string[]) {
  for (const type of types) {
    const match = place.addressComponents?.find((item) => item.types?.includes(type))
    if (match) return match
  }
  return undefined
}

async function searchGoogle(ctx: SearchContext): Promise<ProspectHit[]> {
  const city = ctx.typedCity || COUNTRY_HUBS[ctx.country.code]?.city || ''
  const textQuery = city
    ? `${ctx.googleQuery} em ${city}, ${ctx.country.label}`
    : `${ctx.googleQuery} em ${ctx.country.label}`

  const places: GooglePlace[] = []
  let pageToken: string | undefined

  for (let page = 0; page < GOOGLE_MAX_PAGES; page += 1) {
    const { response, payload } = await postJson<GooglePage>(
      '/api/google-places/search',
      { textQuery, regionCode: ctx.country.code, pageToken },
      ctx.signal,
    )
    if (response.status === 503) throw new ProviderUnavailableError()
    if (!response.ok) {
      throw new Error(payload?.error ?? `Falha na busca do Google (${response.status}).`)
    }
    places.push(...(payload?.places ?? []))
    pageToken = payload?.nextPageToken
    if (!pageToken || places.length >= ctx.limit * 2) break
  }

  const hits: ProspectHit[] = []
  const seen = new Set<string>()

  for (const place of places) {
    const name = place.displayName?.text?.trim()
    if (!name || seen.has(place.id)) continue
    if (place.businessStatus && place.businessStatus !== 'OPERATIONAL') continue
    seen.add(place.id)

    const phone = place.nationalPhoneNumber ?? place.internationalPhoneNumber ?? null
    const { score, opportunity } = scoreSignals({
      website: place.websiteUri ?? null,
      social: null,
      phone,
      email: null,
      reviews: place.userRatingCount ?? 0,
      rating: place.rating ?? null,
      hasHours: Boolean(place.regularOpeningHours),
    })

    hits.push({
      external_id: `google/${place.id}`,
      source: 'google',
      company_name: name,
      segment: ctx.segmentLabel,
      country: ctx.country.label,
      country_code: ctx.country.code,
      city:
        googleAddressPart(place, ['locality', 'administrative_area_level_2', 'postal_town'])
          ?.longText ?? (city || null),
      region: googleAddressPart(place, ['administrative_area_level_1'])?.shortText ?? null,
      address: place.formattedAddress ?? null,
      website_url: place.websiteUri ?? null,
      phone,
      email: null,
      maps_url: place.googleMapsUri ?? null,
      rating: place.rating ?? null,
      reviews: place.userRatingCount ?? 0,
      score,
      opportunity,
      lat: place.location?.latitude ?? null,
      lon: place.location?.longitude ?? null,
    })
  }

  return rank(hits, ctx.limit)
}

// —— OpenStreetMap (gratuito) ——

type OverpassElement = {
  type: string
  id: number
  lat?: number
  lon?: number
  center?: { lat: number; lon: number }
  tags?: Record<string, string>
}

const OSM_RADIUS_METERS = 25_000

function buildOverpassQuery(filters: readonly string[], lat: number, lon: number, limit: number) {
  const selectors = filters
    .map(
      (filter) => `
  node${filter}(around:${OSM_RADIUS_METERS},${lat},${lon});
  way${filter}(around:${OSM_RADIUS_METERS},${lat},${lon});`,
    )
    .join('\n')

  return `
[out:json][timeout:45];
(
${selectors}
);
out center tags ${Math.min(Math.max(limit * 3, 60), 150)};
`.trim()
}

function osmSignals(tags: Record<string, string>): Signals {
  const social =
    tags['contact:instagram'] || tags.instagram
      ? 'Instagram'
      : tags['contact:facebook'] || tags.facebook
        ? 'Facebook'
        : null

  return {
    website: normalizeWebsite(tags.website || tags['contact:website'] || tags.url),
    social,
    phone:
      tags.phone || tags['contact:phone'] || tags['contact:mobile'] || tags['contact:whatsapp'] || null,
    email: tags.email || tags['contact:email'] || null,
    reviews: null,
    rating: null,
    hasHours: Boolean(tags.opening_hours),
  }
}

async function osmCenter(ctx: SearchContext) {
  if (ctx.typedCity) {
    const { response, payload } = await postJson<{ result: { lat: number; lon: number } | null }>(
      '/api/osm/geocode',
      { city: ctx.typedCity, countryCode: ctx.country.code },
      ctx.signal,
    )
    if (!response.ok) {
      throw new Error(payload?.error ?? `Falha ao localizar a cidade (${response.status}).`)
    }
    if (!payload?.result) {
      throw new Error(`Cidade "${ctx.typedCity}" não encontrada no mapa de ${ctx.country.label}.`)
    }
    return { ...payload.result, city: ctx.typedCity }
  }

  const hub = COUNTRY_HUBS[ctx.country.code]
  return hub ?? { city: ctx.country.label, lat: -23.5505, lon: -46.6333 }
}

async function searchOpenStreetMap(ctx: SearchContext): Promise<ProspectHit[]> {
  const center = await osmCenter(ctx)
  const { response, payload } = await postJson<{ elements?: OverpassElement[] }>(
    '/api/osm/search',
    { query: buildOverpassQuery(ctx.osmFilters, center.lat, center.lon, ctx.limit) },
    ctx.signal,
  )
  if (!response.ok) {
    throw new Error(payload?.error ?? `Falha na busca do OpenStreetMap (${response.status}).`)
  }

  const hits: ProspectHit[] = []
  const seen = new Set<string>()

  for (const element of payload?.elements ?? []) {
    const tags = element.tags ?? {}
    const name = tags.name || tags.brand || tags.operator
    if (!name) continue

    const city =
      tags['addr:city'] || tags['addr:municipality'] || tags['addr:suburb'] || center.city || null
    const signals = osmSignals(tags)

    const key = `${name.toLowerCase()}|${city ?? ''}|${signals.website ?? ''}`
    if (seen.has(key)) continue
    seen.add(key)

    const { score, opportunity } = scoreSignals(signals)
    const lat = element.lat ?? element.center?.lat ?? null
    const lon = element.lon ?? element.center?.lon ?? null
    const street = [tags['addr:street'], tags['addr:housenumber']].filter(Boolean).join(', ')

    hits.push({
      external_id: `osm/${element.type}/${element.id}`,
      source: 'osm',
      company_name: name,
      segment: ctx.segmentLabel,
      country: ctx.country.label,
      country_code: ctx.country.code,
      city,
      region: tags['addr:state'] || tags['addr:province'] || null,
      address: [street, tags['addr:suburb'], city].filter(Boolean).join(' · ') || null,
      website_url: signals.website,
      phone: signals.phone,
      email: signals.email,
      maps_url:
        lat != null && lon != null
          ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${lat},${lon}`)}`
          : null,
      rating: null,
      reviews: null,
      score,
      opportunity,
      lat,
      lon,
    })
  }

  return rank(hits, ctx.limit)
}

function escapeOverpassRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\"]/g, '\\$&')
}

/** Usa o Google quando há chave configurada; caso contrário, o OpenStreetMap (gratuito). */
export async function runProspection(options: ProspectOptions): Promise<ProspectResult> {
  const country = PROSPECT_COUNTRIES.find((item) => item.code === options.countryCode)
  if (!country) throw new Error('País inválido.')

  const segment = PROSPECT_SEGMENTS.find((item) => item.id === options.segmentId)
  const customLabel = options.customLabel?.trim()
  const isCustom = options.segmentId === 'custom' || (!segment && Boolean(customLabel))

  if (!segment && !isCustom) {
    throw new Error('Tipo de negócio inválido.')
  }

  const customPattern = escapeOverpassRegex(customLabel ?? '')
  const ctx: SearchContext = {
    country,
    segmentLabel: segment?.label ?? customLabel ?? 'Personalizado',
    googleQuery: segment?.googleQuery ?? customLabel ?? 'empresa',
    osmFilters: segment?.osmFilters ?? [
      `["name"~"${customPattern}",i]["shop"]`,
      `["name"~"${customPattern}",i]["amenity"]`,
      `["name"~"${customPattern}",i]["office"]`,
      `["name"~"${customPattern}",i]["craft"]`,
    ],
    typedCity: options.city?.trim() || null,
    limit: options.limit ?? 25,
    signal: options.signal,
  }

  try {
    return { source: 'google', hits: await searchGoogle(ctx) }
  } catch (err) {
    if (!(err instanceof ProviderUnavailableError)) throw err
  }

  return { source: 'osm', hits: await searchOpenStreetMap(ctx) }
}
