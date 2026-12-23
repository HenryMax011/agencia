import { PROSPECT_COUNTRIES, PROSPECT_SEGMENTS } from '@agencyos/shared'
import {
  Briefcase,
  Building2,
  Car,
  Dumbbell,
  Landmark,
  MapPin,
  PawPrint,
  Pizza,
  Plus,
  Radar,
  Scissors,
  Shirt,
  Sparkles,
  Stethoscope,
  Store,
  UtensilsCrossed,
  Wrench,
  Zap,
} from 'lucide-react'
import { useMemo, useState, type ComponentType } from 'react'
import { useNavigate } from 'react-router-dom'
import { CountryFlag } from '@/components/CountryFlag'
import { Modal } from '@/components/Modal'
import { Button } from '@/components/ui'
import { loadProspectSetup, saveProspectSetup } from '@/lib/prospectSetup'

const SEGMENT_ICONS: Record<string, ComponentType<{ size?: number; className?: string }>> = {
  pizzaria: Pizza,
  restaurante: UtensilsCrossed,
  contabilidade: Landmark,
  barbearia: Scissors,
  salao: Sparkles,
  odontologia: Stethoscope,
  academia: Dumbbell,
  oficina: Wrench,
  petshop: PawPrint,
  padaria: Store,
  advocacia: Briefcase,
  autoescola: Car,
  estetica: Sparkles,
  roupas: Shirt,
  marcenaria: Building2,
  eletricista: Zap,
  arquitetura: Building2,
  imobiliaria: Building2,
  hoteis: Building2,
  clinica: Stethoscope,
}

export function ProspectionSetupPage() {
  const navigate = useNavigate()
  const initial = useMemo(() => loadProspectSetup(), [])
  const [countryCode, setCountryCode] = useState(initial.countryCode)
  const [city, setCity] = useState(initial.city)
  const [countryOpen, setCountryOpen] = useState(false)
  const [segmentId, setSegmentId] = useState<string | null>(null)
  const [customType, setCustomType] = useState('')

  const country =
    PROSPECT_COUNTRIES.find((item) => item.code === countryCode) ?? PROSPECT_COUNTRIES[0]

  const canStart =
    Boolean(segmentId && segmentId !== 'custom') ||
    (segmentId === 'custom' && customType.trim().length > 1)

  const startProspection = () => {
    if (!canStart || !segmentId) return

    const setup = { countryCode, city: city.trim() }
    saveProspectSetup(setup)

    const params = new URLSearchParams({
      segment: segmentId,
      country: countryCode,
    })
    if (setup.city) params.set('city', setup.city)
    if (segmentId === 'custom') params.set('label', customType.trim())

    navigate(`/prospeccao/buscar?${params.toString()}`)
  }

  return (
    <div className="prospect-setup">
      <button type="button" className="prospect-country" onClick={() => setCountryOpen(true)}>
        <span className="prospect-country-flag">
          <CountryFlag code={country.code} label={country.label} size={32} />
        </span>
        <span className="prospect-country-copy">
          <strong>Vender para empresas de {country.label}</strong>
          <span>
            recebe em {country.currency} · mensagens em {country.language}
          </span>
        </span>
        <em>Trocar</em>
      </button>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="block min-w-0 flex-1 space-y-1.5">
          <span className="text-xs tracking-[0.14em] text-muted uppercase">
            Cidade (recomendado)
          </span>
          <div className="relative">
            <MapPin
              size={15}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
            />
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="field field-with-icon"
              placeholder={`Ex.: ${country.code === 'BR' ? 'São Paulo' : country.code === 'ES' ? 'Madrid' : 'Lisboa'}`}
            />
          </div>
        </label>
      </div>

      <div className="mb-5 flex items-start gap-3">
        <span className="prospect-step">1</span>
        <div>
          <h2 className="font-display text-2xl font-extrabold tracking-tight text-bone sm:text-3xl">
            Tipo de negócio
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-muted">
            Escolha um. Depois clique em Começar prospecção para ir à página de busca.
          </p>
        </div>
      </div>

      <div className="prospect-grid">
        {PROSPECT_SEGMENTS.map((segment) => {
          const Icon = SEGMENT_ICONS[segment.id] ?? Store
          const active = segmentId === segment.id
          return (
            <button
              key={segment.id}
              type="button"
              className={`prospect-card ${active ? 'is-active' : ''}`}
              onClick={() => {
                setSegmentId(segment.id)
                setCustomType('')
              }}
            >
              <span className="prospect-card-icon">
                <Icon size={18} />
              </span>
              <span className="prospect-card-copy">
                <strong>{segment.label}</strong>
                <span>{segment.blurb}</span>
              </span>
            </button>
          )
        })}
      </div>

      <div className="prospect-custom">
        <label className="block space-y-1.5">
          <span className="text-xs tracking-[0.14em] text-muted uppercase">
            Outro tipo (ex.: floricultura)
          </span>
          <div className="relative">
            <Plus
              size={15}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
            />
            <input
              value={customType}
              onChange={(e) => {
                setCustomType(e.target.value)
                setSegmentId('custom')
              }}
              onFocus={() => setSegmentId('custom')}
              className="field field-with-icon"
              placeholder="Digite o ramo"
            />
          </div>
        </label>
      </div>

      <div className="prospect-start-bar">
        <p className="text-sm text-muted">
          {canStart
            ? 'Pronto. A busca abre em outra página.'
            : 'Selecione um tipo de negócio para continuar.'}
        </p>
        <Button variant="primary" disabled={!canStart} onClick={startProspection}>
          <Radar size={16} />
          Começar prospecção
        </Button>
      </div>

      <Modal open={countryOpen} title="Escolher país" onClose={() => setCountryOpen(false)}>
        <div className="grid max-h-[60vh] gap-2 overflow-y-auto pr-1">
          {PROSPECT_COUNTRIES.map((item) => (
            <button
              key={item.code}
              type="button"
              className={`flex items-center gap-3 rounded-xl border px-3 py-3 text-left transition ${
                item.code === countryCode
                  ? 'border-accent bg-accent/10 text-text'
                  : 'border-line bg-black/20 text-muted hover:border-accent/30 hover:text-text'
              }`}
              onClick={() => {
                setCountryCode(item.code)
                setCountryOpen(false)
              }}
            >
              <CountryFlag code={item.code} label={item.label} size={28} />
              <span className="min-w-0 flex-1">
                <strong className="block text-sm text-text">{item.label}</strong>
                <span className="text-xs">
                  {item.currency} · {item.language}
                </span>
              </span>
            </button>
          ))}
        </div>
        <div className="mt-4 flex justify-end">
          <Button variant="ghost" onClick={() => setCountryOpen(false)}>
            Fechar
          </Button>
        </div>
      </Modal>
    </div>
  )
}
