import type { Lead } from '@agencyos/shared'
import {
  Check,
  Code2,
  Copy,
  ExternalLink,
  Github,
  Loader2,
  MessageSquare,
  MonitorPlay,
  RefreshCw,
  Sparkles,
  Wand2,
} from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { Navigate, useNavigate, useOutletContext, useParams, useSearchParams } from 'react-router-dom'
import { LeadFlowPageChrome } from '@/components/LeadFlowPageChrome'
import { SiteGenerator } from '@/components/SiteGenerator'
import { Badge, Button, Panel } from '@/components/ui'
import { SiteCodeEditor } from '@/components/SiteCodeEditor'
import { VisualSiteEditor } from '@/components/VisualSiteEditor'
import { useAgency } from '@/data/store'
import { defaultSiteHtml, leadFlowPath, unlockThrough } from '@/lib/leadFlow'
import { requestEdit } from '@/lib/siteGenerator'
import {
  fillTemplateForLang,
  getMessageBody,
  languageFromCountry,
  MESSAGE_LANGS,
  MESSAGE_TEMPLATES,
  slugify,
} from '@/lib/messageTemplates'

type FlowContext = { leadId: string; lead: Lead }

function useFlow() {
  return useOutletContext<FlowContext>()
}

/** Redirect `/leads/:id/fluxo` → `/leads/:id/fluxo/mensagem` */
export function LeadFlowEntryRedirect() {
  const { leadId = '' } = useParams()
  return <Navigate to={leadFlowPath(leadId, 'mensagem')} replace />
}

export function LeadFlowMessageStep() {
  const { leadId, lead } = useFlow()
  const navigate = useNavigate()
  const [search] = useSearchParams()
  const { projects, setLeadStatus } = useAgency()
  const project = projects.find((item) => item.lead_id === leadId) ?? null

  const lang = languageFromCountry(lead.country)
  const initialTemplate =
    MESSAGE_TEMPLATES.find((item) => item.id === search.get('template'))?.id ??
    MESSAGE_TEMPLATES[0].id

  const [templateId, setTemplateId] = useState(initialTemplate)
  const [variation, setVariation] = useState(0)
  const [draft, setDraft] = useState('')
  const [copied, setCopied] = useState(false)
  const [channelFilter, setChannelFilter] = useState<'all' | 'whatsapp' | 'email'>('all')
  const [generating, setGenerating] = useState(false)

  const vars = useMemo(
    () => ({
      empresa: lead.company_name,
      cidade: lead.city,
      segmento: lead.segment,
      preview: project?.preview_url,
    }),
    [lead, project?.preview_url],
  )

  const generated = useMemo(
    () => getMessageBody(templateId, lang, variation),
    [templateId, lang, variation],
  )

  const filled = useMemo(() => {
    if (draft) return draft
    return fillTemplateForLang(generated.body, lang, vars)
  }, [draft, generated.body, lang, vars])

  const visibleTemplates = MESSAGE_TEMPLATES.filter(
    (item) => channelFilter === 'all' || item.channel === channelFilter,
  )

  const applyGenerated = (nextTemplateId: string, nextVariation: number) => {
    const result = getMessageBody(nextTemplateId, lang, nextVariation)
    setTemplateId(nextTemplateId)
    setVariation(result.index)
    setDraft(fillTemplateForLang(result.body, lang, vars))
  }

  const selectTemplate = (id: string) => {
    applyGenerated(id, 0)
  }

  const generateAnother = () => {
    setGenerating(true)
    const nextIndex = variation + 1
    window.setTimeout(() => {
      applyGenerated(templateId, nextIndex)
      setGenerating(false)
    }, 220)
  }

  const copyMessage = async () => {
    await navigator.clipboard.writeText(filled)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1400)
  }

  const openWhatsApp = () => {
    const url = `https://wa.me/?text=${encodeURIComponent(filled)}`
    window.open(url, '_blank', 'noopener,noreferrer')
    if (lead.status === 'identified' || lead.status === 'qualified') {
      setLeadStatus(lead.id, 'contacted')
    }
  }

  const langMeta = MESSAGE_LANGS.find((item) => item.id === lang) ?? MESSAGE_LANGS[0]
  const charCount = filled.length

  return (
    <LeadFlowPageChrome
      step="mensagem"
      lead={lead}
      subtitle="Idioma definido pelo país do cliente — gere outra opção se não curtir o texto"
    >
      <div className="msg-stage">
        <div className="msg-stage-rail">
          <div className="msg-toolbar">
            <div className="msg-channel-tabs" role="tablist" aria-label="Canal">
              {(
                [
                  ['all', 'Todos'],
                  ['whatsapp', 'WhatsApp'],
                  ['email', 'E-mail'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={channelFilter === id}
                  className={`msg-channel-tab ${channelFilter === id ? 'is-active' : ''}`}
                  onClick={() => setChannelFilter(id)}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="msg-lang-lock" title={`Idioma automático: ${langMeta.label}`}>
              <span className="msg-lang-lock-code">{langMeta.short}</span>
              <span>
                {langMeta.label}
                <em>via {lead.country || 'país do lead'}</em>
              </span>
            </div>
          </div>

          <div className="msg-template-row">
            {visibleTemplates.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`msg-template-chip ${templateId === item.id ? 'is-active' : ''} is-${item.channel}`}
                onClick={() => selectTemplate(item.id)}
              >
                <span className="msg-template-chip-channel">
                  {item.channel === 'whatsapp' ? 'WA' : 'Mail'}
                </span>
                <span className="msg-template-chip-label">{item.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="msg-composer">
          <div className="msg-composer-top">
            <div>
              <p className="msg-composer-label">
                Opção {generated.index + 1} de {generated.total} · {langMeta.label}
              </p>
              <p className="msg-composer-template">{generated.template.label}</p>
            </div>
            <div className="msg-composer-stats">
              <Badge tone={generated.template.channel === 'whatsapp' ? 'success' : 'accent'}>
                {generated.template.channel === 'whatsapp' ? 'WhatsApp' : 'E-mail'}
              </Badge>
              <span>{charCount} caracteres</span>
            </div>
          </div>

          <textarea
            className={`msg-composer-field ${generating ? 'is-generating' : ''}`}
            value={filled}
            onChange={(e) => setDraft(e.target.value)}
            aria-label="Texto da mensagem"
            spellCheck
          />

          <div className="msg-composer-regen">
            <Button variant="secondary" onClick={generateAnother} disabled={generating}>
              <RefreshCw size={14} className={generating ? 'msg-spin' : undefined} />
              {generating ? 'Gerando…' : 'Gerar outra opção'}
            </Button>
            <span className="msg-composer-regen-hint">
              Textos feitos pra instigar resposta e fechar a prévia/projeto.
            </span>
          </div>
        </div>

        <footer className="msg-actions">
          <p className="msg-actions-hint">
            Abrir WhatsApp marca o lead como “Contato realizado” se ainda estiver no início do
            funil.
          </p>
          <div className="msg-actions-buttons">
            <Button variant="secondary" onClick={() => void copyMessage()}>
              <Copy size={14} />
              {copied ? 'Copiado' : 'Copiar'}
            </Button>
            <Button variant="secondary" onClick={openWhatsApp}>
              <MessageSquare size={14} />
              Abrir WhatsApp
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                unlockThrough(leadId, 'previa')
                navigate(leadFlowPath(leadId, 'previa'))
              }}
            >
              Próxima página · Prévia
            </Button>
          </div>
        </footer>
      </div>
    </LeadFlowPageChrome>
  )
}

export function LeadFlowPreviewStep() {
  const { leadId, lead } = useFlow()
  const navigate = useNavigate()
  const {
    projects,
    setLeadStatus,
    ensureProjectForLead,
    updateProject,
    createClientFromLead,
  } = useAgency()
  const project = projects.find((item) => item.lead_id === leadId) ?? null
  // Fixo entre renders: o gerador chama os callbacks várias vezes de dentro de um loop assíncrono.
  const projectIdRef = useRef<string | null>(null)

  const resolveProjectId = () => {
    projectIdRef.current ??= (project ?? ensureProjectForLead(lead.id)).id
    return projectIdRef.current
  }

  const previewUrl = () => `https://preview.agencyos.local/${slugify(lead.company_name) || 'preview'}`

  const generatePreview = () => {
    updateProject(resolveProjectId(), {
      preview_url: previewUrl(),
      status: 'preview',
      site_html: project?.site_html || defaultSiteHtml(lead.company_name),
    })
    setLeadStatus(lead.id, 'preview_shown')
  }

  const applyGeneratedHtml = (html: string, mode: 'professional' | 'cinematic') => {
    updateProject(resolveProjectId(), { site_html: html, mode })
  }

  const completeGeneration = (html: string) => {
    updateProject(resolveProjectId(), {
      site_html: html,
      preview_url: previewUrl(),
      status: 'preview',
    })
    setLeadStatus(lead.id, 'preview_shown')
  }

  const generateSiteAndGo = () => {
    createClientFromLead(lead.id)
    const proj = project ?? ensureProjectForLead(lead.id)
    updateProject(proj.id, {
      status: 'in_development',
      site_html: proj.site_html || defaultSiteHtml(lead.company_name),
      preview_url:
        proj.preview_url || `https://preview.agencyos.local/${slugify(lead.company_name)}`,
    })
    setLeadStatus(lead.id, 'won')
    unlockThrough(leadId, 'site')
    navigate(leadFlowPath(leadId, 'site'))
  }

  const previewHtml = project?.site_html || defaultSiteHtml(lead.company_name)
  const hasPreview = Boolean(project?.preview_url)
  const showFrame = hasPreview || Boolean(project?.site_html)

  return (
    <LeadFlowPageChrome
      step="previa"
      lead={lead}
      subtitle="Gere o site com IA, confira a visualização e envie o link ao cliente"
    >
      <div className="preview-stage">
        <SiteGenerator
          lead={lead}
          html={project?.site_html ?? null}
          onHtml={applyGeneratedHtml}
          onComplete={completeGeneration}
        />
        <Panel className="p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0 max-w-xl">
              <h2 className="font-display text-2xl font-bold text-bone">Link para o cliente</h2>
              <p className="mt-2 text-sm text-muted">
                Gere a prévia, revise a visualização abaixo e envie o link na mensagem.
              </p>
              {hasPreview ? (
                <a
                  href={project!.preview_url!}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-flex max-w-full items-center gap-2 truncate text-sm font-semibold text-accent hover:underline"
                >
                  <span className="truncate">{project!.preview_url}</span>
                  <ExternalLink size={14} className="shrink-0" />
                </a>
              ) : (
                <p className="mt-4 text-sm text-muted">Nenhuma prévia gerada ainda.</p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="primary" onClick={generatePreview}>
                <MonitorPlay size={15} />
                {hasPreview ? 'Atualizar prévia' : 'Gerar prévia'}
              </Button>
              <Button
                variant="secondary"
                onClick={() => navigate(`${leadFlowPath(leadId, 'mensagem')}?template=wa-preview`)}
                disabled={!hasPreview}
              >
                Usar template de prévia
              </Button>
            </div>
          </div>
        </Panel>

        <div className={`preview-viewport ${hasPreview ? 'is-ready' : ''}`}>
          <div className="preview-viewport-bar">
            <span className="preview-viewport-dot" />
            <span className="preview-viewport-dot" />
            <span className="preview-viewport-dot" />
            <span className="preview-viewport-url">
              {hasPreview ? project!.preview_url : 'preview.agencyos.local/…'}
            </span>
          </div>
          {showFrame ? (
            <iframe
              title={`Prévia · ${lead.company_name}`}
              className="preview-viewport-frame"
              srcDoc={previewHtml}
              sandbox="allow-scripts"
            />
          ) : (
            <div className="preview-viewport-empty">
              <MonitorPlay size={28} />
              <p>A visualização da prévia aparece aqui depois de gerar.</p>
              <Button variant="primary" onClick={generatePreview}>
                Gerar prévia agora
              </Button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap justify-between gap-2">
          <Button variant="ghost" onClick={() => navigate(leadFlowPath(leadId, 'mensagem'))}>
            Página anterior
          </Button>
          <Button variant="primary" onClick={generateSiteAndGo} disabled={!hasPreview}>
            Próxima página · Site + Editor
          </Button>
        </div>
      </div>
    </LeadFlowPageChrome>
  )
}

export function LeadFlowSiteStep() {
  const { leadId, lead } = useFlow()
  const navigate = useNavigate()
  const { projects, ensureProjectForLead, updateProject } = useAgency()
  const project = projects.find((item) => item.lead_id === leadId) ?? null
  const [editorTab, setEditorTab] = useState<'visual' | 'ai' | 'code'>('visual')
  const [aiPrompt, setAiPrompt] = useState('')
  const [aiBusy, setAiBusy] = useState(false)
  const [aiError, setAiError] = useState<string | null>(null)
  const [aiUndo, setAiUndo] = useState<string | null>(null)

  const siteHtml = project?.site_html || defaultSiteHtml(lead.company_name)

  const persistHtml = (nextHtml: string) => {
    const proj = project ?? ensureProjectForLead(lead.id)
    updateProject(proj.id, { site_html: nextHtml, status: 'review' })
  }

  const applyAiSuggestion = async () => {
    const instruction = aiPrompt.trim()
    if (!instruction || aiBusy) return
    const before = siteHtml
    setAiBusy(true)
    setAiError(null)
    try {
      const html = await requestEdit({ html: before, instruction })
      persistHtml(html)
      setAiUndo(before)
      setAiPrompt('')
    } catch (err) {
      setAiError((err as Error).message)
    } finally {
      setAiBusy(false)
    }
  }

  return (
    <LeadFlowPageChrome step="site" lead={lead}>
      <div className="space-y-4">
        <Panel className="p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted">
              Visual para editar elementos, Código dividido por arquivo (HTML/CSS/JS), IA para
              ajustes rápidos.
            </p>
            <div className="flex gap-2">
              {(
                [
                  ['visual', MonitorPlay, 'Visual'],
                  ['ai', Wand2, 'IA'],
                  ['code', Code2, 'Código'],
                ] as const
              ).map(([id, Icon, label]) => (
                <button
                  key={id}
                  type="button"
                  className={`lead-editor-tab ${editorTab === id ? 'is-active' : ''}`}
                  onClick={() => setEditorTab(id)}
                >
                  <Icon size={14} />
                  {label}
                </button>
              ))}
            </div>
          </div>
        </Panel>

        {editorTab === 'visual' ? (
          <VisualSiteEditor html={siteHtml} onChange={persistHtml} title="Edição visual · WordPress-like" />
        ) : null}

        {editorTab === 'ai' ? (
          <div className="space-y-4">
            <Panel className="p-4">
              <p className="mb-3 text-sm text-muted">
                Descreva o ajuste. O Gemini reescreve o site mantendo o resto igual; a prévia abaixo
                mostra o resultado.
              </p>
              <textarea
                className="field min-h-[120px]"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="Ex.: Deixar o hero mais escuro e reforçar o CTA de WhatsApp"
                disabled={aiBusy}
              />
              {aiError ? <p className="mt-2 text-sm text-danger">{aiError}</p> : null}
              <div className="mt-3 flex flex-wrap justify-end gap-2">
                {aiUndo && !aiBusy ? (
                  <Button
                    variant="ghost"
                    onClick={() => {
                      persistHtml(aiUndo)
                      setAiUndo(null)
                    }}
                  >
                    Desfazer última edição
                  </Button>
                ) : null}
                <Button
                  variant="primary"
                  onClick={applyAiSuggestion}
                  disabled={!aiPrompt.trim() || aiBusy}
                >
                  {aiBusy ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                  {aiBusy ? 'Aplicando…' : 'Aplicar com IA'}
                </Button>
              </div>
            </Panel>
            <iframe
              title={`Site · ${lead.company_name}`}
              className="preview-viewport-frame rounded-2xl border border-line"
              srcDoc={siteHtml}
              sandbox="allow-scripts"
            />
          </div>
        ) : null}

        {editorTab === 'code' ? (
          <SiteCodeEditor html={siteHtml} onChange={persistHtml} />
        ) : null}

        <div className="flex flex-wrap justify-between gap-2">
          <Button variant="ghost" onClick={() => navigate(leadFlowPath(leadId, 'previa'))}>
            Página anterior
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              unlockThrough(leadId, 'github')
              navigate(leadFlowPath(leadId, 'github'))
            }}
          >
            Próxima página · GitHub
          </Button>
        </div>
      </div>
    </LeadFlowPageChrome>
  )
}

export function LeadFlowGithubStep() {
  const { leadId, lead } = useFlow()
  const navigate = useNavigate()
  const { projects, setLeadStatus, ensureProjectForLead, updateProject } = useAgency()
  const project = projects.find((item) => item.lead_id === leadId) ?? null
  const [repoName, setRepoName] = useState('')

  const pushGithub = () => {
    if (!project?.agency_approved || !project?.client_approved) return
    const slug = repoName.trim() || slugify(lead.company_name) || 'site'
    updateProject(project.id, {
      github_url: `https://github.com/agencyos/${slug}`,
      status: 'delivered',
    })
    setLeadStatus(lead.id, 'delivered')
  }

  return (
    <LeadFlowPageChrome step="github" lead={lead}>
      <Panel className="p-5">
        <p className="max-w-2xl text-sm text-muted">
          Quando você e o cliente aprovarem o site, libere o envio para o repositório.
        </p>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <label className="lead-check">
            <input
              type="checkbox"
              checked={Boolean(project?.agency_approved)}
              onChange={(e) => {
                const proj = project ?? ensureProjectForLead(lead.id)
                updateProject(proj.id, { agency_approved: e.target.checked })
              }}
            />
            Aprovado pela agência
          </label>
          <label className="lead-check">
            <input
              type="checkbox"
              checked={Boolean(project?.client_approved)}
              onChange={(e) => {
                const proj = project ?? ensureProjectForLead(lead.id)
                updateProject(proj.id, { client_approved: e.target.checked })
              }}
            />
            Aprovado pelo cliente
          </label>
        </div>

        <label className="mt-4 block space-y-1.5">
          <span className="text-xs tracking-[0.14em] text-muted uppercase">Nome do repositório</span>
          <input
            className="field max-w-md"
            value={repoName}
            onChange={(e) => setRepoName(e.target.value)}
            placeholder={slugify(lead.company_name) || 'site-cliente'}
          />
        </label>

        {project?.github_url ? (
          <a
            href={project.github_url}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-accent hover:underline"
          >
            <Check size={14} />
            {project.github_url}
            <ExternalLink size={14} />
          </a>
        ) : null}

        <div className="mt-6 flex flex-wrap justify-between gap-2 border-t border-line pt-4">
          <Button variant="ghost" onClick={() => navigate(leadFlowPath(leadId, 'site'))}>
            Página anterior
          </Button>
          <Button
            variant="primary"
            onClick={pushGithub}
            disabled={!project?.agency_approved || !project?.client_approved}
          >
            <Github size={15} />
            Subir para o GitHub
          </Button>
        </div>
      </Panel>
    </LeadFlowPageChrome>
  )
}
