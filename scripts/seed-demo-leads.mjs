/**
 * Insere leads + deals demo na organização do usuário demo.
 * Uso: npm run db:seed-leads
 */
import { readFileSync, existsSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'
import pg from 'pg'
import { randomUUID } from 'node:crypto'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

function loadEnvFile(filePath) {
  if (!existsSync(filePath)) return
  for (const line of readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eq = trimmed.indexOf('=')
    if (eq < 0) continue
    const key = trimmed.slice(0, eq).trim()
    let value = trimmed.slice(eq + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    if (!(key in process.env)) process.env[key] = value
  }
}

loadEnvFile(resolve(root, '.env'))

const DEMO_EMAIL = process.env.DEMO_EMAIL || 'demo@agencyos.app'
const DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'Demo123456!'
const url = process.env.VITE_SUPABASE_URL
const anonKey = process.env.VITE_SUPABASE_ANON_KEY
const directUrl = process.env.DIRECT_URL

if (!url || !anonKey) {
  console.error('Falta VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY')
  process.exit(1)
}

const supabase = createClient(url, anonKey, {
  auth: { persistSession: false, autoRefreshToken: false },
})

// Garante e-mail confirmado
if (directUrl && !/\[YOUR-PASSWORD\]/i.test(directUrl)) {
  const client = new pg.Client({
    connectionString: directUrl,
    ssl: { rejectUnauthorized: false },
  })
  await client.connect()
  await client.query(
    `update auth.users set email_confirmed_at = coalesce(email_confirmed_at, now()) where email = $1`,
    [DEMO_EMAIL],
  )
  await client.end()
}

const { data: authData, error: loginError } = await supabase.auth.signInWithPassword({
  email: DEMO_EMAIL,
  password: DEMO_PASSWORD,
})
if (loginError) {
  console.error('✗ Login demo falhou:', loginError.message)
  console.error('  Rode antes: npm run db:demo-user')
  process.exit(1)
}

const { data: orgId, error: bootError } = await supabase.rpc('bootstrap_agency', {
  org_name: 'AgencyOS Demo',
})
if (bootError) {
  console.error('✗ Bootstrap:', bootError.message)
  process.exit(1)
}

const stamp = new Date().toISOString()

const seeds = [
  {
    company_name: 'Atelier Norte Arquitetura',
    segment: 'Arquitetura',
    country: 'Brasil',
    city: 'São Paulo',
    region: 'SP',
    website_url: 'https://exemplo-atelier.com',
    score: 92,
    status: 'preview_shown',
    notes: 'Site atual lento e sem CTA.',
    deal_title: 'Proposta — Atelier Norte',
    deal_value: 18000,
    priority: 'high',
    probability: 70,
  },
  {
    company_name: 'Clínica Aurora',
    segment: 'Saúde / Estética',
    country: 'Brasil',
    city: 'Curitiba',
    region: 'PR',
    website_url: null,
    score: 84,
    status: 'qualified',
    notes: 'Sem site. Forte demanda local.',
    deal_title: 'Proposta — Clínica Aurora',
    deal_value: 12000,
    priority: 'medium',
    probability: 45,
  },
  {
    company_name: 'Verde Campo Construtora',
    segment: 'Construção',
    country: 'Brasil',
    city: 'Belo Horizonte',
    region: 'MG',
    website_url: 'https://exemplo-verde.com',
    score: 71,
    status: 'contacted',
    notes: 'Interessados em landing de lançamento.',
    deal_title: 'Proposta — Verde Campo',
    deal_value: 22000,
    priority: 'medium',
    probability: 35,
  },
  {
    company_name: 'Studio Lumen',
    segment: 'Design de interiores',
    country: 'Brasil',
    city: 'Rio de Janeiro',
    region: 'RJ',
    website_url: 'https://exemplo-lumen.com',
    score: 88,
    status: 'negotiating',
    notes: 'Quer experiência cinematográfica.',
    deal_title: 'Proposta — Studio Lumen',
    deal_value: 28000,
    priority: 'high',
    probability: 60,
  },
  {
    company_name: 'Casa Boreal Café',
    segment: 'Restaurante',
    country: 'Brasil',
    city: 'Florianópolis',
    region: 'SC',
    website_url: null,
    score: 79,
    status: 'identified',
    notes: 'Cardápio só no Instagram.',
    deal_title: 'Proposta — Casa Boreal',
    deal_value: 9000,
    priority: 'low',
    probability: 25,
  },
  {
    company_name: 'Horizon Fitness',
    segment: 'Academia',
    country: 'Portugal',
    city: 'Lisboa',
    region: null,
    website_url: 'https://exemplo-horizon.pt',
    score: 81,
    status: 'qualified',
    notes: 'Quer agendamento online.',
    deal_title: 'Proposta — Horizon Fitness',
    deal_value: 15000,
    priority: 'medium',
    probability: 40,
  },
]

let created = 0
let skipped = 0

for (const seed of seeds) {
  const { data: existing } = await supabase
    .from('leads')
    .select('id')
    .eq('organization_id', orgId)
    .eq('company_name', seed.company_name)
    .maybeSingle()

  if (existing) {
    skipped += 1
    continue
  }

  const leadId = randomUUID()
  const dealId = randomUUID()

  const leadRow = {
    id: leadId,
    organization_id: orgId,
    company_name: seed.company_name,
    segment: seed.segment,
    country: seed.country,
    city: seed.city,
    region: seed.region,
    website_url: seed.website_url,
    score: seed.score,
    status: seed.status,
    notes: seed.notes,
    created_at: stamp,
    updated_at: stamp,
  }

  const dealRow = {
    id: dealId,
    organization_id: orgId,
    lead_id: leadId,
    title: seed.deal_title,
    value: seed.deal_value,
    stage: seed.status,
    priority: seed.priority,
    probability: seed.probability,
    expected_close_date: null,
    owner: 'Demo',
    source: 'Prospecção',
    product: 'Site institucional',
    next_step: 'Enviar prévia',
    notes: seed.notes,
    created_at: stamp,
    updated_at: stamp,
  }

  const leadIns = await supabase.from('leads').insert(leadRow)
  if (leadIns.error) {
    console.error(`✗ Lead ${seed.company_name}:`, leadIns.error.message)
    continue
  }
  const dealIns = await supabase.from('sales_deals').insert(dealRow)
  if (dealIns.error) {
    console.error(`✗ Deal ${seed.company_name}:`, dealIns.error.message)
    continue
  }
  created += 1
  console.log(`✓ ${seed.company_name}`)
}

await supabase.auth.signOut()

console.log(`\nPronto: ${created} criados, ${skipped} já existiam.`)
console.log(`Org: ${orgId}`)
console.log(`Login: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`)
console.log('Abra http://localhost:5173/login')

// silence unused auth session warning
void authData
