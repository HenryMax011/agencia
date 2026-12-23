import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '@/data/auth'
import { Button } from '@/components/ui'

export function SignupPage() {
  const { cloudEnabled, session, loading, signUp } = useAuth()
  const navigate = useNavigate()
  const [fullName, setFullName] = useState('')
  const [orgName, setOrgName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)

  if (!cloudEnabled) return <Navigate to="/" replace />
  if (!loading && session) return <Navigate to="/" replace />

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setInfo(null)
    const result = await signUp(email, password, { fullName, orgName })
    setBusy(false)
    if (result.error) {
      setError(result.error)
      return
    }
    if (result.needsConfirm) {
      setInfo('Conta criada. Confirme o e-mail e depois faça login.')
      return
    }
    navigate('/', { replace: true })
  }

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <p className="auth-kicker">AgencyOS</p>
        <h1 className="auth-title">Criar agência</h1>
        <p className="auth-sub">Primeiro acesso: conta + organização no Supabase.</p>

        <form className="auth-form" onSubmit={(e) => void onSubmit(e)}>
          <label className="space-y-1.5">
            <span className="text-xs tracking-[0.14em] text-muted uppercase">Seu nome</span>
            <input
              className="field"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Henry"
            />
          </label>
          <label className="space-y-1.5">
            <span className="text-xs tracking-[0.14em] text-muted uppercase">Nome da agência</span>
            <input
              className="field"
              required
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              placeholder="AgencyOS Studio"
            />
          </label>
          <label className="space-y-1.5">
            <span className="text-xs tracking-[0.14em] text-muted uppercase">E-mail</span>
            <input
              className="field"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className="space-y-1.5">
            <span className="text-xs tracking-[0.14em] text-muted uppercase">Senha</span>
            <input
              className="field"
              type="password"
              autoComplete="new-password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>

          {error ? <p className="auth-error">{error}</p> : null}
          {info ? <p className="auth-info">{info}</p> : null}

          <Button variant="primary" type="submit" disabled={busy || loading}>
            {busy ? 'Criando…' : 'Criar conta'}
          </Button>
        </form>

        <p className="auth-footer">
          Já tem conta? <Link to="/login">Entrar</Link>
        </p>
      </div>
    </div>
  )
}
