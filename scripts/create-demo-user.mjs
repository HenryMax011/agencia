/**
 * Cria conta demo no Supabase Auth + organização.
 * Uso: npm run db:demo-user
 */
import { readFileSync, existsSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'
import pg from 'pg'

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

const url = process.env.VITE_SUPABASE_URL
const anonKey = process.env.VITE_SUPABASE_ANON_KEY
const directUrl = process.env.DIRECT_URL

const DEMO_EMAIL = process.env.DEMO_EMAIL || 'demo@agencyos.app'
const DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'Demo123456!'
const DEMO_ORG = process.env.DEMO_ORG || 'AgencyOS Demo'
const DEMO_NAME = process.env.DEMO_NAME || 'Demo AgencyOS'

if (!url || !anonKey) {
  console.error('Defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no .env')
  process.exit(1)
}

const supabase = createClient(url, anonKey, {
  auth: { persistSession: false, autoRefreshToken: false },
})

async function confirmEmail() {
  if (!directUrl || /\[YOUR-PASSWORD\]/i.test(directUrl)) return false
  const client = new pg.Client({
    connectionString: directUrl,
    ssl: { rejectUnauthorized: false },
  })
  try {
    await client.connect()
    const result = await client.query(
      `update auth.users
       set email_confirmed_at = coalesce(email_confirmed_at, now())
       where email = $1
       returning id`,
      [DEMO_EMAIL],
    )
    if (result.rowCount) console.log('✓ E-mail confirmado no Auth')
    return result.rowCount > 0
  } catch (err) {
    console.warn('· Não foi possível confirmar e-mail via SQL:', err.message)
    return false
  } finally {
    await client.end().catch(() => {})
  }
}

async function sleep(ms) {
  await new Promise((resolve) => setTimeout(resolve, ms))
}

console.log(`→ Criando usuário ${DEMO_EMAIL}…`)
await sleep(1200)

let data = null
let { data: signUpData, error } = await supabase.auth.signUp({
  email: DEMO_EMAIL,
  password: DEMO_PASSWORD,
  options: {
    data: {
      full_name: DEMO_NAME,
      org_name: DEMO_ORG,
    },
  },
})
data = signUpData

if (error && /already|registered|exists|rate|seconds/i.test(error.message)) {
  console.log('· Signup indisponível/já existe — confirmando e fazendo login…')
  await confirmEmail()
  await sleep(500)
  const login = await supabase.auth.signInWithPassword({
    email: DEMO_EMAIL,
    password: DEMO_PASSWORD,
  })
  if (login.error) {
    console.error('✗ Login falhou:', login.error.message)
    console.error('  Se a senha for outra, apague o usuário no Auth do Supabase e rode de novo.')
    process.exit(1)
  }
  data = login.data
  error = null
}

if (error) {
  console.error('✗ Signup falhou:', error.message)
  process.exit(1)
}

await confirmEmail()

// Garante sessão
if (!data?.session) {
  await sleep(400)
  const login = await supabase.auth.signInWithPassword({
    email: DEMO_EMAIL,
    password: DEMO_PASSWORD,
  })
  if (login.error) {
    console.error('✗ Sem sessão após criar conta:', login.error.message)
    process.exit(1)
  }
  data = login.data
}

const { data: orgId, error: bootError } = await supabase.rpc('bootstrap_agency', {
  org_name: DEMO_ORG,
})

if (bootError) {
  console.error('✗ Bootstrap da organização:', bootError.message)
  process.exit(1)
}

console.log('✓ Conta demo pronta')
console.log(`  e-mail: ${DEMO_EMAIL}`)
console.log(`  senha:  ${DEMO_PASSWORD}`)
console.log(`  org:    ${DEMO_ORG}`)
console.log(`  org_id: ${orgId}`)
console.log('\nEntre em http://localhost:5173/login')
