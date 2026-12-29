import type { Connect, Plugin } from 'vite'
import { readBody, sendJson } from './http.ts'

/** Overpass e Nominatim recusam requisições sem User-Agent identificável. */
const USER_AGENT = 'AgencyOS/0.1 (ferramenta interna de prospeccao)'

const OVERPASS_MIRRORS = [
  'https://overpass-api.de/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
]
const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search'
const MIRROR_TIMEOUT_MS = 30_000

async function queryOverpass(query: string) {
  const failures: string[] = []

  for (const mirror of OVERPASS_MIRRORS) {
    const host = new URL(mirror).hostname
    try {
      const response = await fetch(mirror, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
          Accept: 'application/json',
          'User-Agent': USER_AGENT,
        },
        body: new URLSearchParams({ data: query }).toString(),
        signal: AbortSignal.timeout(MIRROR_TIMEOUT_MS),
      })
      if (response.ok) return (await response.json()) as unknown
      failures.push(`${host} ${response.status}`)
    } catch (err) {
      failures.push(`${host} ${(err as Error).name === 'TimeoutError' ? 'timeout' : (err as Error).message}`)
    }
  }

  throw new Error(`Nenhum servidor do OpenStreetMap respondeu (${failures.join(', ')}).`)
}

async function geocodeCity(city: string, countryCode: string) {
  const url = new URL(NOMINATIM_URL)
  url.search = new URLSearchParams({
    q: city,
    countrycodes: countryCode.toLowerCase(),
    format: 'json',
    limit: '1',
  }).toString()

  const response = await fetch(url, {
    headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(15_000),
  })
  if (!response.ok) throw new Error(`Geocodificação falhou (${response.status}).`)

  const data = (await response.json()) as Array<{ lat: string; lon: string }>
  return data[0] ? { lat: Number(data[0].lat), lon: Number(data[0].lon) } : null
}

function postRoute(
  handle: (body: Record<string, unknown>) => Promise<unknown>,
): Connect.NextHandleFunction {
  return (req, res) => {
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'Use POST.' })
      return
    }
    readBody(req)
      .then((raw) => handle(JSON.parse(raw) as Record<string, unknown>))
      .then((payload) => sendJson(res, 200, payload))
      .catch((err: Error) => sendJson(res, 502, { error: err.message }))
  }
}

const searchRoute = postRoute(async (body) => {
  const query = typeof body.query === 'string' ? body.query.trim() : ''
  if (!query) throw new Error('Consulta vazia.')
  return queryOverpass(query)
})

const geocodeRoute = postRoute(async (body) => {
  const city = typeof body.city === 'string' ? body.city.trim() : ''
  const countryCode = typeof body.countryCode === 'string' ? body.countryCode : ''
  if (!city) throw new Error('Informe a cidade.')
  return { result: await geocodeCity(city, countryCode) }
})

/** Busca gratuita no OpenStreetMap, com fallback entre servidores Overpass. */
export function openStreetMap(): Plugin {
  const register = (middlewares: Connect.Server) => {
    middlewares.use('/api/osm/search', searchRoute)
    middlewares.use('/api/osm/geocode', geocodeRoute)
  }

  return {
    name: 'agencyos-openstreetmap',
    configureServer(server) {
      register(server.middlewares)
    },
    configurePreviewServer(server) {
      register(server.middlewares)
    },
  }
}
