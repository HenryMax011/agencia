import {
  CINEMA_FEATURES,
  CINEMA_GRADES,
  CINEMA_HEROES,
  CINEMA_MATERIALS,
  CINEMA_PARTICLES,
  CINEMA_PRESETS,
  SITE_FEATURES,
  SITE_FORMATS,
  SITE_STYLES,
  type Lead,
  type SiteConcept,
  type SiteFeature,
} from '@agencyos/shared'
import {
  BookOpen,
  Box,
  CalendarDays,
  Check,
  CircleDashed,
  CircleHelp,
  FileText,
  Film,
  Images,
  LayoutTemplate,
  Link2,
  Loader2,
  MapPin,
  MessageSquare,
  Newspaper,
  Quote,
  RefreshCw,
  Sparkles,
  Square,
  Tags,
  Wand2,
} from 'lucide-react'
import { useRef, useState, type ComponentType, type ReactNode } from 'react'
import { Badge, Button, Panel } from '@/components/ui'
import {
  businessFromLead,
  insertSection,
  loadGeneratorState,
  requestConcepts,
  requestScaffold,
  requestSection,
  saveGeneratorState,
  type GeneratorContact,
  type GeneratorState,
} from '@/lib/siteGenerator'

type Props = {
  lead: Lead
  /** HTML atual do projeto (usado para continuar uma geração interrompida). */
  html: string | null
  onHtml: (html: string, mode: 'professional' | 'cinematic') => void
  onComplete: (html: string) => void
}

type IconType = ComponentType<{ size?: number; className?: string }>

const FORMAT_ICONS: Record<string, IconType> = {
  landing: LayoutTemplate,
  institutional: Newspaper,
}

const STYLE_ICONS: Record<string, IconType> = {
  'professional-gsap': Sparkles,
  'professional-micro': LayoutTemplate,
  'cinematic-webgl': Box,
}

const FEATURE_ICONS: Record<SiteFeature, IconType> = {
  links: Link2,
  'contact-form': MessageSquare,
  'quote-form': FileText,
  'booking-form': CalendarDays,
  gallery: Images,
  testimonials: Quote,
  faq: CircleHelp,
  map: MapPin,
  pricing: Tags,
  catalog: BookOpen,
}

const FORM_FEATURES: SiteFeature[] = ['contact-form', 'quote-form', 'booking-form']

function StepLabel({
  step,
  title,
  hint,
  aside,
}: {
  step: number
  title: string
  hint: string
  aside?: ReactNode
}) {
  return (
    <div className="site-step">
      <span className="site-step-number">{step}</span>
      <div className="min-w-0 flex-1">
        <p className="site-step-title">{title}</p>
        <p className="site-step-hint">{hint}</p>
      </div>
      {aside ? <span className="site-step-aside">{aside}</span> : null}
    </div>
  )
}

function ContactField({
  label,
  value,
  placeholder,
  onChange,
}: {
  label: string
  value: string
  placeholder: string
  onChange: (value: string) => void
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs text-muted">{label}</span>
      <input
        className="field"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  )
}

function ConceptCard({
  concept,
  active,
  onPick,
}: {
  concept: SiteConcept
  active: boolean
  onPick: () => void
}) {
  const swatches = [
    concept.palette.background,
    concept.palette.surface,
    concept.palette.text,
    concept.palette.muted,
    concept.palette.accent,
  ]
  return (
    <div className={`site-concept ${active ? 'is-active' : ''}`}>
      <div className="site-concept-swatches" aria-hidden>
        {swatches.map((color, index) => (
          <span key={`${color}-${index}`} style={{ background: color }} />
        ))}
      </div>
      <h4>{concept.name}</h4>
      <p>{concept.summary}</p>
      <dl>
        <dt>Tipografia</dt>
        <dd>
          {concept.typography.display} / {concept.typography.body}
        </dd>
        <dt>Tom</dt>
        <dd>{concept.tone}</dd>
        <dt>Movimento</dt>
        <dd>{concept.motion}</dd>
        <dt>Seções</dt>
        <dd className="site-concept-sections">
          {concept.sections.map((item) => (
            <span key={item.id} className={item.feature ? 'is-feature' : undefined}>
              {item.title}
            </span>
          ))}
        </dd>
        {concept.scene ? (
          <>
            <dt>Cena 3D</dt>
            <dd>
              {[
                CINEMA_PRESETS[concept.scene.preset],
                CINEMA_HEROES[concept.scene.hero],
                CINEMA_MATERIALS[concept.scene.material],
                CINEMA_PARTICLES[concept.scene.particles],
                CINEMA_GRADES[concept.scene.grade],
                `sol a ${Math.round(concept.scene.sun_elevation)}°`,
              ].join(' · ')}
              {concept.scene.mood ? (
                <span className="mt-1 block text-muted">{concept.scene.mood}</span>
              ) : null}
            </dd>
          </>
        ) : null}
      </dl>
      <Button variant={active ? 'primary' : 'secondary'} onClick={onPick}>
        {active ? <Check size={14} /> : <Wand2 size={14} />}
        {active ? 'Conceito escolhido' : 'Usar este conceito'}
      </Button>
    </div>
  )
}

export function SiteGenerator({ lead, html, onHtml, onComplete }: Props) {
  const [state, setState] = useState<GeneratorState>(() => loadGeneratorState(lead))
  const [busy, setBusy] = useState<'concepts' | 'build' | null>(null)
  const [current, setCurrent] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [liveHtml, setLiveHtml] = useState<string | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  const update = (patch: Partial<GeneratorState>) => {
    setState((prev) => {
      const next = { ...prev, ...patch }
      saveGeneratorState(lead.id, next)
      return next
    })
  }

  const updateContact = (patch: Partial<GeneratorContact>) => {
    setState((prev) => {
      const next = { ...prev, contact: { ...prev.contact, ...patch } }
      saveGeneratorState(lead.id, next)
      return next
    })
  }

  const toggleFeature = (id: SiteFeature) => {
    setState((prev) => {
      const features = prev.features.includes(id)
        ? prev.features.filter((item) => item !== id)
        : [...prev.features, id]
      const next = { ...prev, features }
      saveGeneratorState(lead.id, next)
      return next
    })
  }

  const hasForms = state.features.some((id) => FORM_FEATURES.includes(id))
  const style = SITE_STYLES.find((item) => item.id === state.style) ?? SITE_STYLES[0]
  const concept = state.concepts.find((item) => item.id === state.conceptId) ?? null
  const steps = concept
    ? [{ id: 'scaffold', title: 'Estrutura base (menu, cores, rodapé)' }, ...concept.sections]
    : []
  const finished = Boolean(concept) && steps.every((step) => state.done.includes(step.id))
  const started = state.done.length > 0

  const stop = () => {
    abortRef.current?.abort()
    abortRef.current = null
  }

  const runConcepts = async () => {
    stop()
    const controller = new AbortController()
    abortRef.current = controller
    setBusy('concepts')
    setError(null)
    try {
      const result = await requestConcepts(
        {
          business: businessFromLead(lead, state),
          format: state.format,
          style: state.style,
          features: state.features,
        },
        controller.signal,
      )
      setLiveHtml(null)
      update({ analysis: result.analysis, concepts: result.concepts, conceptId: null, done: [] })
    } catch (err) {
      if ((err as Error).name !== 'AbortError') setError((err as Error).message)
    } finally {
      setBusy(null)
    }
  }

  const runBuild = async (fresh: boolean) => {
    if (!concept) return
    stop()
    const controller = new AbortController()
    abortRef.current = controller
    setBusy('build')
    setError(null)

    const ctx = {
      business: businessFromLead(lead, state),
      format: state.format,
      style: state.style,
      features: state.features,
      analysis: state.analysis,
      concept,
    }
    let doc = !fresh && state.done.includes('scaffold') ? (liveHtml ?? html ?? '') : ''
    let done = doc ? [...state.done] : []

    try {
      if (!done.includes('scaffold')) {
        setCurrent('scaffold')
        doc = await requestScaffold(ctx, controller.signal)
        done = ['scaffold']
        setLiveHtml(doc)
        onHtml(doc, style.mode)
        update({ done })
      }

      for (const section of concept.sections) {
        if (done.includes(section.id)) continue
        setCurrent(section.id)
        const part = await requestSection({ ...ctx, section, html: doc }, controller.signal)
        doc = insertSection(doc, section, part)
        done = [...done, section.id]
        setLiveHtml(doc)
        onHtml(doc, style.mode)
        update({ done })
      }

      onComplete(doc)
    } catch (err) {
      if ((err as Error).name !== 'AbortError') setError((err as Error).message)
    } finally {
      setBusy(null)
      setCurrent(null)
    }
  }

  const restart = () => {
    stop()
    setLiveHtml(null)
    setError(null)
    update({ analysis: null, concepts: [], conceptId: null, done: [] })
  }

  return (
    <Panel className="p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.18em] text-accent uppercase">
            AI Studio · Gemini
          </p>
          <h2 className="font-display text-2xl font-bold text-bone">Gerar site com IA</h2>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            A IA entende o negócio de {lead.company_name}, propõe 3 conceitos e constrói o site
            seção a seção.
          </p>
        </div>
        {state.concepts.length > 0 && !busy ? (
          <Button variant="ghost" onClick={restart}>
            <RefreshCw size={14} />
            Recomeçar
          </Button>
        ) : null}
      </div>

      {error ? (
        <div className="mb-4 rounded-xl border border-danger/40 bg-danger/5 px-4 py-3 text-sm text-danger">
          {error}
        </div>
      ) : null}

      {state.concepts.length === 0 ? (
        <div className="space-y-6">
          <div>
            <StepLabel step={1} title="Formato" hint="Uma página de conversão ou a apresentação completa da empresa." />
            <div className="grid gap-3 sm:grid-cols-2">
              {SITE_FORMATS.map((item) => {
                const Icon = FORMAT_ICONS[item.id] ?? LayoutTemplate
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`prospect-card ${state.format === item.id ? 'is-active' : ''}`}
                    onClick={() => update({ format: item.id })}
                  >
                    <span className="prospect-card-icon">
                      <Icon size={18} />
                    </span>
                    <span className="prospect-card-copy">
                      <strong>{item.label}</strong>
                      <span>{item.blurb}</span>
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <StepLabel step={2} title="Estilo visual" hint="A cara do site. Os recursos abaixo funcionam em qualquer estilo." />
            <div className="grid gap-3 md:grid-cols-3">
              {SITE_STYLES.map((item) => {
                const Icon = STYLE_ICONS[item.id] ?? Sparkles
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`prospect-card ${state.style === item.id ? 'is-active' : ''}`}
                    onClick={() => update({ style: item.id })}
                  >
                    <span className="prospect-card-icon">
                      <Icon size={18} />
                    </span>
                    <span className="prospect-card-copy">
                      <strong>{item.label}</strong>
                      <span>{item.blurb}</span>
                    </span>
                  </button>
                )
              })}
            </div>
            {state.style === 'cinematic-webgl' ? (
              <div className="mt-3 rounded-xl border border-line bg-black/20 px-3 py-2.5">
                <p className="mb-2 text-xs text-muted">Recursos de realismo incluídos na cena 3D:</p>
                <div className="flex flex-wrap gap-1.5">
                  {CINEMA_FEATURES.map((feature) => (
                    <Badge key={feature} tone="accent">
                      {feature}
                    </Badge>
                  ))}
                </div>
              </div>
            ) : null}
            <p className="mt-2 flex items-center gap-1.5 text-xs text-muted">
              <Film size={12} />
              Vídeo no scroll e sequência de frames chegam quando houver upload de mídia do cliente.
            </p>
          </div>

          <div>
            <StepLabel
              step={3}
              title="Recursos do site"
              hint="Marque quantos quiser — cada um vira uma seção do site."
              aside={`${state.features.length} selecionado${state.features.length === 1 ? '' : 's'}`}
            />
            <div className="site-features">
              {SITE_FEATURES.map((item) => {
                const Icon = FEATURE_ICONS[item.id] ?? Sparkles
                const active = state.features.includes(item.id)
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="checkbox"
                    aria-checked={active}
                    className={`site-feature ${active ? 'is-active' : ''}`}
                    onClick={() => toggleFeature(item.id)}
                  >
                    <span className="site-feature-check" aria-hidden>
                      {active ? <Check size={12} /> : null}
                    </span>
                    <Icon size={16} className="site-feature-icon" />
                    <span className="min-w-0">
                      <strong>{item.label}</strong>
                      <span>{item.blurb}</span>
                    </span>
                  </button>
                )
              })}
            </div>
            {hasForms ? (
              <p className="mt-2 text-xs text-muted">
                Formulários enviam pelo WhatsApp ou e-mail do cliente, sem servidor.
                {!state.contact.phone.trim() && !state.contact.email.trim() ? (
                  <strong className="text-danger"> Informe WhatsApp ou e-mail abaixo para eles funcionarem.</strong>
                ) : null}
              </p>
            ) : null}
          </div>

          <div>
            <StepLabel
              step={4}
              title="Contatos do cliente"
              hint="Viram botões, links e o destino dos formulários. Preenchidos a partir do lead."
            />
            <div className="grid gap-3 md:grid-cols-2">
              <ContactField
                label="WhatsApp / telefone"
                value={state.contact.phone}
                placeholder="(19) 99999-0000"
                onChange={(phone) => updateContact({ phone })}
              />
              <ContactField
                label="E-mail"
                value={state.contact.email}
                placeholder="contato@empresa.com.br"
                onChange={(email) => updateContact({ email })}
              />
              <ContactField
                label="Instagram"
                value={state.contact.instagram}
                placeholder="@empresa"
                onChange={(instagram) => updateContact({ instagram })}
              />
              <ContactField
                label="Endereço"
                value={state.contact.address}
                placeholder="Rua, número, bairro, cidade"
                onChange={(address) => updateContact({ address })}
              />
              <label className="block space-y-1.5 md:col-span-2">
                <span className="text-xs text-muted">Outros links (um por linha)</span>
                <textarea
                  className="field min-h-[72px]"
                  value={state.contact.links}
                  onChange={(e) => updateContact({ links: e.target.value })}
                  placeholder={'https://linkedin.com/company/empresa\nhttps://g.page/empresa'}
                />
              </label>
            </div>
          </div>

          <label className="block">
            <StepLabel
              step={5}
              title="Sobre o negócio"
              hint="Serviços, diferenciais, público, ofertas, horários — quanto mais real, melhor o site."
              aside={`${state.extra.length} caracteres`}
            />
            <textarea
              className="field min-h-[180px] leading-relaxed"
              value={state.extra}
              onChange={(e) => update({ extra: e.target.value })}
              placeholder={
                'Ex.: Escritório de contabilidade desde 2012 em Campinas.\nServiços: abertura de CNPJ, troca de contador, enquadramento tributário, folha de pagamento.\nPúblico: MEIs e pequenas empresas.\nDiferencial: atendimento pelo WhatsApp e reuniões online.'
              }
            />
          </label>

          <div className="site-setup-summary">
            <div className="flex min-w-0 flex-wrap gap-1.5">
              <Badge tone="accent">
                {SITE_FORMATS.find((item) => item.id === state.format)?.label}
              </Badge>
              <Badge tone="accent">{style.label}</Badge>
              {SITE_FEATURES.filter((item) => state.features.includes(item.id)).map((item) => (
                <Badge key={item.id}>{item.label}</Badge>
              ))}
            </div>
            <Button variant="primary" onClick={runConcepts} disabled={busy === 'concepts'}>
              {busy === 'concepts' ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <Sparkles size={15} />
              )}
              {busy === 'concepts' ? 'Analisando o negócio…' : 'Analisar e propor 3 conceitos'}
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {state.analysis ? (
            <div className="rounded-xl border border-line bg-black/20 px-4 py-3 text-sm">
              <p className="text-text">{state.analysis.summary}</p>
              <p className="mt-2 text-xs text-muted">
                <strong className="text-text">Público:</strong> {state.analysis.audience} ·{' '}
                <strong className="text-text">Ação principal:</strong>{' '}
                {state.analysis.primary_action}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Badge tone="accent">
                  {SITE_FORMATS.find((item) => item.id === state.format)?.label}
                </Badge>
                <Badge tone="accent">{style.label}</Badge>
                {SITE_FEATURES.filter((item) => state.features.includes(item.id)).map((item) => (
                  <Badge key={item.id} tone="accent">
                    {item.label}
                  </Badge>
                ))}
                {state.analysis.differentials.map((item) => (
                  <Badge key={item}>{item}</Badge>
                ))}
              </div>
            </div>
          ) : null}

          {!started ? (
            <>
              <div className="grid gap-3 lg:grid-cols-3">
                {state.concepts.map((item) => (
                  <ConceptCard
                    key={item.id}
                    concept={item}
                    active={item.id === state.conceptId}
                    onPick={() => update({ conceptId: item.id, done: [] })}
                  />
                ))}
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <Button variant="ghost" onClick={runConcepts} disabled={Boolean(busy)}>
                  {busy === 'concepts' ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <RefreshCw size={14} />
                  )}
                  Gerar outros conceitos
                </Button>
                <Button
                  variant="primary"
                  onClick={() => runBuild(true)}
                  disabled={!concept || Boolean(busy)}
                >
                  <Wand2 size={15} />
                  Gerar site com este conceito
                </Button>
              </div>
            </>
          ) : null}

          {concept && (started || busy === 'build') ? (
            <div className="site-build">
              <div>
                <p className="mb-2 text-xs tracking-[0.14em] text-muted uppercase">
                  {concept.name} · a prévia abaixo atualiza a cada seção
                </p>
                <ol className="site-build-steps">
                  {steps.map((step) => {
                    const isDone = state.done.includes(step.id)
                    const isRunning = current === step.id
                    return (
                      <li
                        key={step.id}
                        className={isDone ? 'is-done' : isRunning ? 'is-running' : ''}
                      >
                        {isDone ? (
                          <Check size={14} />
                        ) : isRunning ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          <CircleDashed size={14} />
                        )}
                        {step.title}
                      </li>
                    )
                  })}
                </ol>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                  {busy === 'build' ? (
                    <Button variant="secondary" onClick={stop}>
                      <Square size={13} />
                      Parar
                    </Button>
                  ) : finished ? (
                    <>
                      <p className="text-sm text-success">Site gerado e salvo no projeto.</p>
                      <Button variant="ghost" onClick={() => runBuild(true)}>
                        <RefreshCw size={14} />
                        Gerar de novo
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button variant="primary" onClick={() => runBuild(false)}>
                        <Wand2 size={14} />
                        Continuar de onde parou
                      </Button>
                      <Button variant="ghost" onClick={() => runBuild(true)}>
                        Começar do zero
                      </Button>
                    </>
                  )}
                  {!busy ? (
                    <Button variant="ghost" onClick={() => update({ done: [], conceptId: null })}>
                      Trocar conceito
                    </Button>
                  ) : null}
              </div>
            </div>
          ) : null}
        </div>
      )}
    </Panel>
  )
}
