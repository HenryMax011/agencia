/**
 * Testa conexão com o Postgres do Supabase (DATABASE_URL / DIRECT_URL).
 * Uso: npm run db:ping
 */
import { readFileSync, existsSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

function loadEnvFile(filePath) {
  if (!existsSync(filePath)) return
  const text = readFileSync(filePath, 'utf8')
  for (const line of text.split(/\r?\n/)) {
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

const databaseUrl = process.env.DATABASE_URL
const directUrl = process.env.DIRECT_URL

function looksLikePlaceholder(url) {
  return !url || /\[YOUR-PASSWORD\]|YOUR-PASSWORD|your-password/i.test(url)
}

async function ping(label, connectionString) {
  if (looksLikePlaceholder(connectionString)) {
    console.error(`✗ ${label}: senha ainda é placeholder. Edite o arquivo .env na raiz.`)
    return false
  }

  const client = new pg.Client({
    connectionString,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 12_000,
  })

  try {
    await client.connect()
    const { rows } = await client.query(
      `select current_database() as db, current_user as role, now() as ts`,
    )
    const tables = await client.query(
      `select count(*)::int as n
       from information_schema.tables
       where table_schema = 'public' and table_type = 'BASE TABLE'`,
    )
    console.log(`✓ ${label}`)
    console.log(`  db=${rows[0].db} role=${rows[0].role} tables=${tables.rows[0].n}`)
    console.log(`  ts=${rows[0].ts.toISOString?.() ?? rows[0].ts}`)
    return true
  } catch (error) {
    console.error(`✗ ${label}: ${error.message}`)
    return false
  } finally {
    await client.end().catch(() => {})
  }
}

const results = []
results.push(await ping('DATABASE_URL (transaction pooler :6543)', databaseUrl))
results.push(await ping('DIRECT_URL (session pooler :5432)', directUrl))

if (!results.every(Boolean)) {
  console.error('\nPreencha a senha em .env e rode de novo: npm run db:ping')
  process.exit(1)
}

console.log('\nConexão OK. Próximo passo: npm run db:migrate')
