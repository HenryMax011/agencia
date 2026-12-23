import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/AppShell'
import { ProspectFlowShell } from '@/components/ProspectFlowShell'
import { RequireAuth } from '@/components/RequireAuth'
import { AuthProvider } from '@/data/auth'
import { AgencyProvider } from '@/data/store'
import { BriefingsPage } from '@/pages/BriefingsPage'
import { ClientsPage } from '@/pages/ClientsPage'
import { CrmPage } from '@/pages/CrmPage'
import { DashboardPage } from '@/pages/DashboardPage'
import { LeadFlowLayout } from '@/pages/LeadFlowLayout'
import {
  LeadFlowEntryRedirect,
  LeadFlowGithubStep,
  LeadFlowMessageStep,
  LeadFlowPreviewStep,
  LeadFlowSiteStep,
} from '@/pages/LeadFlowPage'
import { LoginPage } from '@/pages/LoginPage'
import { ProjectsPage } from '@/pages/ProjectsPage'
import { ProspectionPage } from '@/pages/ProspectionPage'
import { ProspectionRunPage } from '@/pages/ProspectionRunPage'
import { ProspectionSetupPage } from '@/pages/ProspectionSetupPage'
import { SignupPage } from '@/pages/SignupPage'

export default function App() {
  return (
    <AuthProvider>
      <AgencyProvider>
        <BrowserRouter>
          <Routes>
            <Route path="login" element={<LoginPage />} />
            <Route path="cadastro" element={<SignupPage />} />

            <Route element={<RequireAuth />}>
              <Route element={<AppShell />}>
                <Route index element={<DashboardPage />} />
                <Route path="prospeccao" element={<ProspectionPage />} />
                <Route path="crm" element={<CrmPage />} />
                <Route path="clientes" element={<ClientsPage />} />
                <Route path="briefings" element={<BriefingsPage />} />
                <Route path="projetos" element={<ProjectsPage />} />
              </Route>

              <Route element={<ProspectFlowShell />}>
                <Route path="prospeccao/nova" element={<ProspectionSetupPage />} />
                <Route path="prospeccao/buscar" element={<ProspectionRunPage />} />
                <Route path="leads/:leadId/fluxo" element={<LeadFlowLayout />}>
                  <Route index element={<LeadFlowEntryRedirect />} />
                  <Route path="mensagem" element={<LeadFlowMessageStep />} />
                  <Route path="previa" element={<LeadFlowPreviewStep />} />
                  <Route path="site" element={<LeadFlowSiteStep />} />
                  <Route path="github" element={<LeadFlowGithubStep />} />
                </Route>
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AgencyProvider>
    </AuthProvider>
  )
}
