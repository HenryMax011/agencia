import { readFileSync, existsSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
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

const client = new pg.Client({
  connectionString: process.env.DIRECT_URL,
  ssl: { rejectUnauthorized: false },
})
await client.connect()

const tables = await client.query(`
  select table_name
  from information_schema.tables
  where table_schema = 'public' and table_type = 'BASE TABLE'
  order by 1
`)
const rls = await client.query(`
  select tablename, rowsecurity
  from pg_tables
  where schemaname = 'public'
  order by 1
`)
const policies = await client.query(`
  select tablename, policyname, cmd
  from pg_policies
  where schemaname = 'public'
  order by 1, 2
`)
const migrations = await client.query(`
  select id, applied_at from public.schema_migrations order by id
`)

console.log(JSON.stringify({
  tables: tables.rows.map((r) => r.table_name),
  rls: rls.rows,
  policies: policies.rows,
  migrations: migrations.rows,
  hasUrl: Boolean(process.env.VITE_SUPABASE_URL),
  hasAnon: Boolean(process.env.VITE_SUPABASE_ANON_KEY?.trim()),
}, null, 2))

await client.end()
