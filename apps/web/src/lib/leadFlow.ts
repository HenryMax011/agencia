export type LeadFlowStep = 'mensagem' | 'previa' | 'site' | 'github'

export const LEAD_FLOW_STEPS: {
  id: LeadFlowStep
  label: string
  hint: string
}[] = [
  { id: 'mensagem', label: 'Mensagem', hint: 'Contato com templates' },
  { id: 'previa', label: 'Prévia', hint: 'Link para o cliente' },
  { id: 'site', label: 'Site + Editor', hint: 'Gerar e ajustar' },
  { id: 'github', label: 'GitHub', hint: 'Entrega final' },
]

export const LEAD_FLOW_ORDER: LeadFlowStep[] = LEAD_FLOW_STEPS.map((step) => step.id)

export function leadFlowPath(leadId: string, step: LeadFlowStep = 'mensagem') {
  return `/leads/${leadId}/fluxo/${step}`
}

export function stepIndex(step: LeadFlowStep) {
  return LEAD_FLOW_ORDER.indexOf(step)
}

function unlockKey(leadId: string) {
  return `agencyos:lead-flow-unlock:${leadId}`
}

export function getUnlockedStep(leadId: string): LeadFlowStep {
  try {
    const raw = sessionStorage.getItem(unlockKey(leadId))
    if (raw && LEAD_FLOW_ORDER.includes(raw as LeadFlowStep)) {
      return raw as LeadFlowStep
    }
  } catch {
    /* ignore */
  }
  return 'mensagem'
}

export function unlockThrough(leadId: string, step: LeadFlowStep) {
  const current = getUnlockedStep(leadId)
  if (stepIndex(step) <= stepIndex(current)) return current
  try {
    sessionStorage.setItem(unlockKey(leadId), step)
  } catch {
    /* ignore */
  }
  return step
}

export function isStepUnlocked(leadId: string, step: LeadFlowStep) {
  return stepIndex(step) <= stepIndex(getUnlockedStep(leadId))
}

/** Desbloqueia etapas já concluídas com base no estado do lead/projeto. */
export function syncUnlockFromProgress(
  leadId: string,
  progress: {
    hasPreview?: boolean
    hasSite?: boolean
    hasGithub?: boolean
    leadStatus?: string
  },
) {
  let furthest: LeadFlowStep = 'mensagem'
  if (
    progress.hasPreview ||
    progress.leadStatus === 'preview_shown' ||
    progress.leadStatus === 'negotiation' ||
    progress.leadStatus === 'won' ||
    progress.leadStatus === 'delivered'
  ) {
    furthest = 'previa'
  }
  if (
    progress.hasSite ||
    progress.leadStatus === 'won' ||
    progress.leadStatus === 'delivered'
  ) {
    furthest = 'site'
  }
  if (progress.hasGithub || progress.leadStatus === 'delivered') {
    furthest = 'github'
  }
  return unlockThrough(leadId, furthest)
}

export function defaultSiteHtml(company: string) {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${company}</title>
  <style>
    :root { color-scheme: dark; font-family: Syne, Sora, sans-serif; }
    body { margin:0; background:#050505; color:#f4f5f7; }
    .hero { min-height:100vh; display:grid; place-items:center; text-align:center;
      background: radial-gradient(ellipse at 20% 0%, rgba(200,245,49,.16), transparent 50%), #050505; }
    h1 { font-size: clamp(2.5rem, 8vw, 5rem); margin:0; letter-spacing:-.04em; }
    p { color:#8d93a3; max-width:32rem; margin:1rem auto 0; }
    a { display:inline-block; margin-top:1.5rem; padding:.85rem 1.2rem; background:#c8f531; color:#081000;
      text-decoration:none; font-weight:800; border-radius:.75rem; }
  </style>
</head>
<body>
  <section class="hero">
    <div>
      <h1>${company}</h1>
      <p>Prévia gerada pela AgencyOS. Ajuste no editor visual, com IA ou no código.</p>
      <a href="#contato">Falar conosco</a>
    </div>
  </section>
</body>
</html>`
}
