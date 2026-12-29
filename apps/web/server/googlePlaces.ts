import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Connect, Plugin } from 'vite'
import { readBody, sendJson } from './http.ts'

const ROUTE = '/api/google-places/search'
const SEARCH_URL = 'https://places.googleapis.com/v1/places:searchText'

const FIELD_MASK = [
  'places.id',
  'places.displayName',
  'places.formattedAddress',
  'places.addressComponents',
  'places.location',
  'places.businessStatus',
  'places.websiteUri',
  'places.nationalPhoneNumber',
  'places.internationalPhoneNumber',
  'places.rating',
  'places.userRatingCount',
  'places.regularOpeningHours',
  'places.googleMapsUri',
  'nextPageToken',
].join(',')

type SearchRequest = {
  textQuery?: string
  regionCode?: string
  languageCode?: string
  pageToken?: string
}

async function handleSearch(apiKey: string | undefined, req: IncomingMessage, res: ServerResponse) {
  if (!apiKey) {
    sendJson(res, 503, {
      error:
        'Busca do Google não configurada. Defina GOOGLE_PLACES_API_KEY no .env da raiz e reinicie o npm run dev.',
    })
    return
  }

  let input: SearchRequest
  try {
    input = JSON.parse(await readBody(req)) as SearchRequest
  } catch {
    sendJson(res, 400, { error: 'Requisição inválida.' })
    return
  }

  const textQuery = input.textQuery?.trim()
  if (!textQuery) {
    sendJson(res, 400, { error: 'Informe o que buscar.' })
    return
  }

  const response = await fetch(SEARCH_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': FIELD_MASK,
    },
    body: JSON.stringify({
      textQuery,
      languageCode: input.languageCode || 'pt-BR',
      regionCode: input.regionCode || undefined,
      pageSize: 20,
      pageToken: input.pageToken || undefined,
    }),
  })

  const payload = (await response.json().catch(() => null)) as {
    error?: { message?: string }
  } | null

  if (!response.ok) {
    const detail = payload?.error?.message ?? `status ${response.status}`
    sendJson(res, response.status, { error: `Google Places: ${detail}` })
    return
  }

  sendJson(res, 200, payload ?? {})
}

/** Endpoint local que consulta a Places API (New) sem expor a chave no navegador. */
export function googlePlaces(apiKey: string | undefined): Plugin {
  const handler: Connect.NextHandleFunction = (req, res) => {
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'Use POST.' })
      return
    }
    handleSearch(apiKey?.trim() || undefined, req, res).catch((err: Error) => {
      sendJson(res, 502, { error: `Falha ao consultar o Google: ${err.message}` })
    })
  }

  return {
    name: 'agencyos-google-places',
    configureServer(server) {
      server.middlewares.use(ROUTE, handler)
    },
    configurePreviewServer(server) {
      server.middlewares.use(ROUTE, handler)
    },
  }
}
