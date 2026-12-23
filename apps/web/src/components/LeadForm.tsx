import {
  LEAD_PIPELINE,
  PROSPECT_COUNTRIES,
  type Lead,
  type LeadStatus,
} from '@agencyos/shared'
import { useState, type ReactNode } from 'react'
import { Button } from '@/components/ui'

export type LeadFormValues = {
  company_name: string
  segment: string
  country: string
  city: string
  region: string
  website_url: string
  score: string
  status: LeadStatus
  notes: string
}

type LeadFormProps = {
  initial?: Lead | null
  submitLabel: string
  onSubmit: (values: LeadFormValues) => void
  onCancel: () => void
}

const empty: LeadFormValues = {
  company_name: '',
  segment: '',
  country: 'Brasil',
  city: '',
  region: '',
  website_url: '',
  score: '',
  status: 'identified',
  notes: '',
}

export function LeadForm({ initial, submitLabel, onSubmit, onCancel }: LeadFormProps) {
  const [values, setValues] = useState<LeadFormValues>(
    initial
      ? {
          company_name: initial.company_name,
          segment: initial.segment ?? '',
          country: initial.country ?? 'Brasil',
          city: initial.city ?? '',
          region: initial.region ?? '',
          website_url: initial.website_url ?? '',
          score: initial.score?.toString() ?? '',
          status: initial.status,
          notes: initial.notes ?? '',
        }
      : empty,
  )

  return (
    <form
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault()
        if (!values.company_name.trim()) return
        onSubmit(values)
      }}
    >
      <Field label="Empresa *">
        <input
          required
          value={values.company_name}
          onChange={(e) => setValues((v) => ({ ...v, company_name: e.target.value }))}
          className="field"
          placeholder="Nome da empresa"
        />
      </Field>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Segmento">
          <input
            value={values.segment}
            onChange={(e) => setValues((v) => ({ ...v, segment: e.target.value }))}
            className="field"
            placeholder="Arquitetura, saúde..."
          />
        </Field>
        <Field label="País">
          <select
            value={values.country}
            onChange={(e) => setValues((v) => ({ ...v, country: e.target.value }))}
            className="field"
          >
            {PROSPECT_COUNTRIES.map((country) => (
              <option key={country.code} value={country.label}>
                {country.label}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Cidade">
          <input
            value={values.city}
            onChange={(e) => setValues((v) => ({ ...v, city: e.target.value }))}
            className="field"
          />
        </Field>
        <Field label="UF / Região">
          <input
            value={values.region}
            onChange={(e) => setValues((v) => ({ ...v, region: e.target.value }))}
            className="field"
            placeholder="SP / CA"
          />
        </Field>
        <Field label="Score">
          <input
            type="number"
            min={0}
            max={100}
            value={values.score}
            onChange={(e) => setValues((v) => ({ ...v, score: e.target.value }))}
            className="field"
            placeholder="0-100"
          />
        </Field>
      </div>

      <Field label="Status">
        <select
          value={values.status}
          onChange={(e) =>
            setValues((v) => ({ ...v, status: e.target.value as LeadStatus }))
          }
          className="field"
        >
          {LEAD_PIPELINE.map((stage) => (
            <option key={stage.status} value={stage.status}>
              {stage.label}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Website">
        <input
          value={values.website_url}
          onChange={(e) => setValues((v) => ({ ...v, website_url: e.target.value }))}
          className="field"
          placeholder="https://"
        />
      </Field>

      <Field label="Notas">
        <textarea
          value={values.notes}
          onChange={(e) => setValues((v) => ({ ...v, notes: e.target.value }))}
          className="field min-h-24 resize-y"
          placeholder="Oportunidade, contato, observações..."
        />
      </Field>

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
        <Button variant="primary" type="submit">
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs uppercase tracking-[0.14em] text-muted">{label}</span>
      {children}
    </label>
  )
}
