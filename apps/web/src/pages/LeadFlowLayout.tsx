import { useMemo } from 'react'
import { Navigate, Outlet, useLocation, useParams } from 'react-router-dom'
import { useAgency } from '@/data/store'
import {
  getUnlockedStep,
  isStepUnlocked,
  LEAD_FLOW_ORDER,
  leadFlowPath,
  syncUnlockFromProgress,
  type LeadFlowStep,
} from '@/lib/leadFlow'

export function LeadFlowLayout() {
  const { leadId = '' } = useParams()
  const location = useLocation()
  const { leads, projects } = useAgency()
  const lead = leads.find((item) => item.id === leadId)
  const project = projects.find((item) => item.lead_id === leadId) ?? null

  const unlocked = useMemo(() => {
    if (!lead) return 'mensagem' as LeadFlowStep
    syncUnlockFromProgress(leadId, {
      hasPreview: Boolean(project?.preview_url),
      hasSite:
        project?.status === 'in_development' ||
        project?.status === 'review' ||
        project?.status === 'delivered',
      hasGithub: Boolean(project?.github_url),
      leadStatus: lead.status,
    })
    return getUnlockedStep(leadId)
  }, [lead, leadId, project])

  if (!lead) return <Navigate to="/prospeccao" replace />

  const pathTail = location.pathname.split('/').pop() || 'mensagem'
  const currentStep = (LEAD_FLOW_ORDER.includes(pathTail as LeadFlowStep)
    ? pathTail
    : 'mensagem') as LeadFlowStep

  if (pathTail !== 'fluxo' && !isStepUnlocked(leadId, currentStep)) {
    return <Navigate to={leadFlowPath(leadId, unlocked)} replace />
  }

  return <Outlet context={{ leadId, lead }} key={location.pathname} />
}
