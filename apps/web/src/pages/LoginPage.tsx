import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '@/data/auth'
import { Button } from '@/components/ui'

export function LoginPage() {
  const { cloudEnabled, session, loading, signIn } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!cloudEnabled) return <Navigate to="/" replace />
  if (!loading && session) return <Navigate to="/" replace />

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const result = await signIn(email, password)
    setBusy(false)
    if (result.error) {
      setError(result.error)
      return
    }
    navigate('/', { replace: true })
  }

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <p className="auth-kicker">AgencyOS</p>
        <h1 className="auth-title">Entrar</h1>
        <p className="auth-sub">Acesse a operação com a conta da agência.</p>

        <form className="auth-form" onSubmit={(e) => void onSubmit(e)}>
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
              autoComplete="current-password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>

          {error ? <p className="auth-error">{error}</p> : null}

          <Button variant="primary" type="submit" disabled={busy || loading}>
            {busy ? 'Entrando…' : 'Entrar'}
          </Button>
        </form>

        <p className="auth-footer">
          Ainda não tem conta? <Link to="/cadastro">Criar agência</Link>
        </p>
      </div>
    </div>
  )
}
