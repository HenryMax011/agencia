export const PROSPECT_SETUP_KEY = 'agencyos.prospect.setup'

export type ProspectSetup = {
  countryCode: string
  city: string
}

export function loadProspectSetup(): ProspectSetup {
  try {
    const raw = localStorage.getItem(PROSPECT_SETUP_KEY)
    if (raw) return JSON.parse(raw) as ProspectSetup
  } catch {
    /* ignore */
  }
  return { countryCode: 'BR', city: '' }
}

export function saveProspectSetup(setup: ProspectSetup) {
  localStorage.setItem(PROSPECT_SETUP_KEY, JSON.stringify(setup))
}
