export const PHASE_1_TABLES = [
  'organizations',
  'profiles',
  'leads',
  'lead_contacts',
  'sales_deals',
  'clients',
  'briefings',
  'briefing_answers',
  'projects',
] as const

/** Project ref do Supabase (pooler / dashboard). */
export const SUPABASE_PROJECT_REF = 'wpynoyxwznypylaxecux'

export const SUPABASE_PROJECT_URL = `https://${SUPABASE_PROJECT_REF}.supabase.co`

export function isDatabaseUrlConfigured(url: string | undefined | null) {
  if (!url?.trim()) return false
  return !/\[YOUR-PASSWORD\]|YOUR-PASSWORD|your-password/i.test(url)
}
