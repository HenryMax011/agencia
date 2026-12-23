import {
  PROSPECT_COUNTRIES,
  PROSPECT_SEGMENTS,
} from '@agencyos/shared'

export type ProspectHit = {
  external_id: string
  company_name: string
  segment: string
  country: string
  country_code: string
  city: string | null
  region: string | null
  website_url: string | null
  phone: string | null
  email: string | null
  score: number
  opportunity: string
  lat: number | null
  lon: number | null
}

type OverpassElement = {
  type: string
  id: number
  lat?: number
  lon?: number
  center?: { lat: number; lon: number }
  tags?: Record<string, string>
}

type ProspectOptions = {
  segmentId: string
  countryCode: string
  city?: string
  customLabel?: string
  limit?: number
  signal?: AbortSignal
}

const OVERPASS_ENDPOINTS = ['/api/overpass', '/api/overpass-alt']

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

function normalizeWebsite(raw?: string) {
  if (!raw?.trim()) return null
  const value = raw.trim()
  if (value.startsWith('http://') || value.startsWith('https://')) return value
  return `https://${value}`
}

function scoreCompany(tags: Record<string, string>): { score: number; opportunity: string } {
  const website = normalizeWebsite(tags.website || tags['contact:website'])
  const phone = tags.phone || tags['contact:phone'] || null
  const email = tags.email || tags['contact:email'] || null
  const hasHours = Boolean(tags.opening_hours)

  let score = 55
  const reasons: string[] = []

  if (!website) {
    score += 28
    reasons.push('sem website público')
  } else {
    score += 6
    reasons.push('possui site — avaliar qualidade visual')
  }

  if (phone) {
    score += 8
    reasons.push('telefone disponível')
  }
  if (email) {
    score += 6
    reasons.push('e-mail disponível')
  }
  if (hasHours) score += 2
  if (tags.description || tags['addr:street']) score += 2

  return {
    score: Math.min(99, score),
    opportunity: reasons.join(' · ') || 'Empresa mapeada com potencial comercial',
  }
}

async function geocodeCity(city: string, countryCode: string, signal?: AbortSignal) {
  const url = `/api/nominatim?q=${encodeURIComponent(`${city}, ${countryCode}`)}&format=json&limit=1`
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal,
  })
  if (!response.ok) return null
  const data = (await response.json()) as Array<{ lat: string; lon: string; display_name?: string }>
  if (!data[0]) return null
  return { lat: Number(data[0].lat), lon: Number(data[0].lon), label: data[0].display_name ?? city }
}

function buildAroundQuery(
  segmentFilters: readonly string[],
  lat: number,
  lon: number,
  radiusMeters: number,
  limit: number,
) {
  const selectors = segmentFilters
    .map(
      (filter) => `
  node${filter}(around:${radiusMeters},${lat},${lon});
  way${filter}(around:${radiusMeters},${lat},${lon});`,
    )
    .join('\n')

  return `
[out:json][timeout:45];
(
${selectors}
);
out center tags ${Math.min(Math.max(limit * 2, 30), 80)};
`.trim()
}

async function postOverpass(query: string, signal?: AbortSignal) {
  let lastError: Error | null = null

  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        body: `data=${encodeURIComponent(query)}`,
        signal,
      })
      if (!response.ok) {
        lastError = new Error(`Falha na busca pública (${response.status}).`)
        continue
      }
      return (await response.json()) as { elements?: OverpassElement[] }
    } catch (err) {
      if ((err as Error).name === 'AbortError') throw err
      lastError = err as Error
    }
  }

  throw lastError ?? new Error('Não foi possível consultar as bases públicas.')
}

function escapeOverpassRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export async function runProspection(options: ProspectOptions): Promise<ProspectHit[]> {
  const country = PROSPECT_COUNTRIES.find((item) => item.code === options.countryCode)
  if (!country) throw new Error('País inválido.')

  const segment = PROSPECT_SEGMENTS.find((item) => item.id === options.segmentId)
  const customLabel = options.customLabel?.trim()
  const isCustom = options.segmentId === 'custom' || (!segment && Boolean(customLabel))

  if (!segment && !isCustom) {
    throw new Error('Tipo de negócio inválido.')
  }

  const segmentLabel = segment?.label ?? customLabel ?? 'Personalizado'
  const osmFilters =
    segment?.osmFilters ??
    ([
      `["name"~"${escapeOverpassRegex(customLabel ?? '')}",i]["shop"]`,
      `["name"~"${escapeOverpassRegex(customLabel ?? '')}",i]["amenity"]`,
      `["name"~"${escapeOverpassRegex(customLabel ?? '')}",i]["office"]`,
      `["name"~"${escapeOverpassRegex(customLabel ?? '')}",i]["craft"]`,
    ] as const)

  const limit = options.limit ?? 25
  const hub = COUNTRY_HUBS[country.code]
  let lat = hub?.lat ?? -23.55
  let lon = hub?.lon ?? -46.63
  let searchLabel = options.city?.trim() || hub?.city || country.label

  if (options.city?.trim()) {
    const geo = await geocodeCity(options.city.trim(), country.code, options.signal)
    if (geo) {
      lat = geo.lat
      lon = geo.lon
      searchLabel = options.city.trim()
    }
  }

  const query = buildAroundQuery(osmFilters, lat, lon, 25000, limit)
  const payload = await postOverpass(query, options.signal)
  const elements = payload.elements ?? []

  const hits: ProspectHit[] = []
  const seen = new Set<string>()

  for (const element of elements) {
    const tags = element.tags ?? {}
    const name = tags.name || tags.brand || tags.operator
    if (!name) continue

    const city =
      tags['addr:city'] ||
      tags['addr:municipality'] ||
      tags['addr:suburb'] ||
      searchLabel ||
      null
    const region = tags['addr:state'] || tags['addr:province'] || null

    const key = `${name.toLowerCase()}|${city ?? ''}|${tags.website ?? ''}`
    if (seen.has(key)) continue
    seen.add(key)

    const { score, opportunity } = scoreCompany(tags)
    const website = normalizeWebsite(tags.website || tags['contact:website'])

    hits.push({
      external_id: `${element.type}/${element.id}`,
      company_name: name,
      segment: segmentLabel,
      country: country.label,
      country_code: country.code,
      city,
      region,
      website_url: website,
      phone: tags.phone || tags['contact:phone'] || null,
      email: tags.email || tags['contact:email'] || null,
      score,
      opportunity,
      lat: element.lat ?? element.center?.lat ?? null,
      lon: element.lon ?? element.center?.lon ?? null,
    })
  }

  return hits
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
}
