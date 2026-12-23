/**
 * Aplica migrations SQL em supabase/migrations via DIRECT_URL (session mode).
 * Uso: npm run db:migrate
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { resolve, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const migrationsDir = resolve(root, 'supabase/migrations')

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

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL

if (!connectionString || /\[YOUR-PASSWORD\]|YOUR-PASSWORD/i.test(connectionString)) {
  console.error('Defina DIRECT_URL (ou DATABASE_URL) com a senha real em .env')
  process.exit(1)
}

const files = readdirSync(migrationsDir)
  .filter((name) => name.endsWith('.sql'))
  .sort()

if (!files.length) {
  console.error('Nenhuma migration em supabase/migrations')
  process.exit(1)
}

const client = new pg.Client({
  connectionString,
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 15_000,
})

await client.connect()

await client.query(`
  create table if not exists public.schema_migrations (
    id text primary key,
    applied_at timestamptz not null default now()
  )
`)

for (const file of files) {
  const id = file
  const { rows } = await client.query(
    `select 1 from public.schema_migrations where id = $1`,
    [id],
  )
  if (rows.length) {
    console.log(`· skip ${id}`)
    continue
  }

  const sql = readFileSync(join(migrationsDir, file), 'utf8')
  console.log(`→ apply ${id}`)
  try {
    await client.query('begin')
    await client.query(sql)
    await client.query(`insert into public.schema_migrations (id) values ($1)`, [id])
    await client.query('commit')
    console.log(`✓ ${id}`)
  } catch (error) {
    await client.query('rollback')
    console.error(`✗ ${id}: ${error.message}`)
    await client.end()
    process.exit(1)
  }
}

await client.end()
console.log('\nMigrations aplicadas.')
