import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ApiError, UNAUTHORIZED_EVENT, api } from '@/lib/api'
import type { CurrentUser } from '@/lib/types'

interface AuthState {
  user: CurrentUser | null
  status: 'loading' | 'authenticated' | 'anonymous'
  needsBootstrap: boolean
  signIn: (username: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  bootstrap: (username: string, password: string) => Promise<void>
  refresh: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null)
  const [status, setStatus] = useState<AuthState['status']>('loading')
  const [needsBootstrap, setNeedsBootstrap] = useState(false)
  const queryClient = useQueryClient()

  const refresh = useCallback(async () => {
    try {
      const me = await api.get<CurrentUser>('/auth/me')
      setUser(me)
      setStatus('authenticated')
    } catch (error) {
      setUser(null)
      setStatus('anonymous')
      if (error instanceof ApiError && error.isAuthError) {
        try {
          const { needs_bootstrap } = await api.get<{ needs_bootstrap: boolean }>(
            '/auth/bootstrap-status',
          )
          setNeedsBootstrap(needs_bootstrap)
        } catch {
          setNeedsBootstrap(false)
        }
      }
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  // Any 401 anywhere in the app drops straight back to the sign-in screen.
  useEffect(() => {
    const handler = () => {
      setUser(null)
      setStatus('anonymous')
      queryClient.clear()
    }
    window.addEventListener(UNAUTHORIZED_EVENT, handler)
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, handler)
  }, [queryClient])

  const signIn = useCallback(
    async (username: string, password: string) => {
      await api.post('/auth/login', { username, password })
      await refresh()
    },
    [refresh],
  )

  const bootstrap = useCallback(
    async (username: string, password: string) => {
      await api.post('/auth/bootstrap', { username, password })
      setNeedsBootstrap(false)
      await api.post('/auth/login', { username, password })
      await refresh()
    },
    [refresh],
  )

  const signOut = useCallback(async () => {
    try {
      await api.post('/auth/logout')
    } finally {
      setUser(null)
      setStatus('anonymous')
      queryClient.clear()
    }
  }, [queryClient])

  const value = useMemo(
    () => ({ user, status, needsBootstrap, signIn, signOut, bootstrap, refresh }),
    [user, status, needsBootstrap, signIn, signOut, bootstrap, refresh],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// The provider and its companion hook belong together: splitting them would
// let a component import the hook without the provider in scope. Fast refresh
// falls back to a full reload for this file, which is an acceptable trade.
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
