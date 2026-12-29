import type { Profile } from '@agencyos/shared'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'

type AuthState = {
  loading: boolean
  session: Session | null
  user: User | null
  profile: Profile | null
  organizationId: string | null
  cloudEnabled: boolean
  error: string | null
  signIn: (email: string, password: string) => Promise<{ error?: string }>
  signUp: (
    email: string,
    password: string,
    opts?: { fullName?: string; orgName?: string },
  ) => Promise<{ error?: string; needsConfirm?: boolean }>
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

function authMessage(message: string) {
  if (/failed to fetch|networkerror|load failed/i.test(message)) {
    return 'Não foi possível conectar ao Supabase. Verifique se o projeto não está pausado no painel do Supabase.'
  }
  return message
}

async function loadProfile(userId: string): Promise<Profile | null> {
  if (!supabase) return null
  const { data, error } = await supabase
    .from('profiles')
    .select('id, organization_id, full_name, email, role, created_at')
    .eq('id', userId)
    .maybeSingle()
  if (error) {
    console.error('profile load', error.message)
    return null
  }
  return data as Profile | null
}

async function ensureBootstrap(orgName?: string) {
  if (!supabase) return null
  const { data, error } = await supabase.rpc('bootstrap_agency', {
    org_name: orgName?.trim() || 'Minha Agência',
  })
  if (error) throw error
  return data as string
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const cloudEnabled = isSupabaseConfigured && Boolean(supabase)
  const [loading, setLoading] = useState(cloudEnabled)
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [error, setError] = useState<string | null>(null)

  const hydrate = useCallback(async (next: Session | null) => {
    setSession(next)
    if (!next?.user || !supabase) {
      setProfile(null)
      return
    }
    let nextProfile = await loadProfile(next.user.id)
    if (!nextProfile) {
      try {
        await ensureBootstrap(
          (next.user.user_metadata?.org_name as string | undefined) || 'Minha Agência',
        )
        nextProfile = await loadProfile(next.user.id)
      } catch (err) {
        console.error(err)
        setError(err instanceof Error ? err.message : 'Falha ao criar organização')
      }
    }
    setProfile(nextProfile)
  }, [])

  useEffect(() => {
    if (!cloudEnabled || !supabase) {
      setLoading(false)
      return
    }

    let mounted = true
    void supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return
      void hydrate(data.session).finally(() => {
        if (mounted) setLoading(false)
      })
    })

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      void hydrate(nextSession)
    })

    return () => {
      mounted = false
      sub.subscription.unsubscribe()
    }
  }, [cloudEnabled, hydrate])

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) return { error: 'Supabase não configurado' }
    setError(null)
    const { error: authError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    if (authError) {
      const message = authMessage(authError.message)
      setError(message)
      return { error: message }
    }
    return {}
  }, [])

  const signUp = useCallback(
    async (
      email: string,
      password: string,
      opts?: { fullName?: string; orgName?: string },
    ) => {
      if (!supabase) return { error: 'Supabase não configurado' }
      setError(null)
      const { data, error: authError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: opts?.fullName?.trim() || null,
            org_name: opts?.orgName?.trim() || 'Minha Agência',
          },
        },
      })
      if (authError) {
        const message = authMessage(authError.message)
        setError(message)
        return { error: message }
      }
      if (data.session) {
        try {
          await ensureBootstrap(opts?.orgName)
          await hydrate(data.session)
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Falha no bootstrap'
          setError(message)
          return { error: message }
        }
        return {}
      }
      return { needsConfirm: true }
    },
    [hydrate],
  )

  const signOut = useCallback(async () => {
    if (!supabase) return
    await supabase.auth.signOut()
    setProfile(null)
    setSession(null)
  }, [])

  const refreshProfile = useCallback(async () => {
    if (!session?.user) return
    setProfile(await loadProfile(session.user.id))
  }, [session])

  const value = useMemo<AuthState>(
    () => ({
      loading,
      session,
      user: session?.user ?? null,
      profile,
      organizationId: profile?.organization_id ?? null,
      cloudEnabled,
      error,
      signIn,
      signUp,
      signOut,
      refreshProfile,
    }),
    [
      loading,
      session,
      profile,
      cloudEnabled,
      error,
      signIn,
      signUp,
      signOut,
      refreshProfile,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
