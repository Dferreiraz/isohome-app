import { useCallback, useEffect, useRef, useState } from 'react'
import { getMe, loginUser, registerUser } from '../services/api'
import {
  clearAuthSession,
  getAuthSession,
  saveAuthSession,
  subscribeAuth,
  updateStoredUser,
} from '../services/authStorage'

function normalizeUser(payload) {
  if (!payload || typeof payload !== 'object') return null

  const user = {
    id: payload.id ?? null,
    name: payload.name ?? null,
    email: payload.email ?? null,
  }

  if (!user.id && !user.name && !user.email) return null
  return user
}

function extractSession(payload) {
  const root = payload?.data ?? payload ?? {}
  const token = root.token ?? root.accessToken ?? root.access_token ?? null
  const userSource = root.user ?? root.profile ?? (root.email ? root : null)

  return {
    token,
    user: normalizeUser(userSource),
  }
}

export function useAuth() {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true

    const unsubscribe = subscribeAuth((session) => {
      if (!mountedRef.current) return
      setUser(session.user ?? null)
      setToken(session.token ?? null)
    })

    async function bootstrap() {
      try {
        const session = await getAuthSession()
        if (!mountedRef.current) return

        setUser(session.user ?? null)
        setToken(session.token ?? null)

        if (session.token) {
          try {
            const payload = await getMe()
            const freshUser = normalizeUser(
              payload?.user ?? payload?.data?.user ?? payload?.data ?? payload
            )
            if (freshUser) {
              await updateStoredUser(freshUser)
              if (mountedRef.current) setUser(freshUser)
            }
          } catch (meError) {
            if (meError?.status !== 401) {
              console.warn('Falha ao validar sessão na API', meError)
            }
          }
        }
      } catch (bootstrapError) {
        console.warn('Falha ao restaurar sessão', bootstrapError)
      } finally {
        if (mountedRef.current) setLoading(false)
      }
    }

    bootstrap()

    return () => {
      mountedRef.current = false
      unsubscribe()
    }
  }, [])

  const login = useCallback(async ({ email, password }) => {
    setError(null)
    setSubmitting(true)

    try {
      const cleanEmail = String(email ?? '').trim()
      const payload = await loginUser({ email: cleanEmail, password })
      const session = extractSession(payload)

      if (!session.token) {
        throw new Error('A API não retornou um token de acesso.')
      }

      const nextUser = session.user ?? { email: cleanEmail, name: null }
      if (!nextUser.email) nextUser.email = cleanEmail

      await saveAuthSession({ token: session.token, user: nextUser })

      if (mountedRef.current) {
        setUser(nextUser)
        setToken(session.token)
        setError(null)
      }

      return nextUser
    } catch (loginError) {
      const message =
        loginError?.message || 'Não foi possível entrar. Tente novamente.'
      if (mountedRef.current) setError(message)
      throw loginError instanceof Error ? loginError : new Error(message)
    } finally {
      if (mountedRef.current) setSubmitting(false)
    }
  }, [])

  const register = useCallback(async ({ name, email, password }) => {
    setError(null)
    setSubmitting(true)

    try {
      const cleanName = String(name ?? '').trim()
      const cleanEmail = String(email ?? '').trim()
      let payload = await registerUser({
        name: cleanName || undefined,
        email: cleanEmail,
        password,
      })
      let session = extractSession(payload)

      if (!session.token) {
        payload = await loginUser({ email: cleanEmail, password })
        session = extractSession(payload)
      }

      if (!session.token) {
        throw new Error(
          'Conta criada, mas não foi possível obter o token de acesso. Entre novamente.'
        )
      }

      const nextUser = session.user ?? {
        email: cleanEmail,
        name: cleanName || null,
      }
      if (!nextUser.email) nextUser.email = cleanEmail
      if (!nextUser.name && cleanName) nextUser.name = cleanName

      await saveAuthSession({ token: session.token, user: nextUser })

      if (mountedRef.current) {
        setUser(nextUser)
        setToken(session.token)
        setError(null)
      }

      return nextUser
    } catch (registerError) {
      const message =
        registerError?.message ||
        'Não foi possível criar sua conta. Tente novamente.'
      if (mountedRef.current) setError(message)
      throw registerError instanceof Error ? registerError : new Error(message)
    } finally {
      if (mountedRef.current) setSubmitting(false)
    }
  }, [])

  const logout = useCallback(async () => {
    setError(null)

    try {
      await clearAuthSession()
      if (mountedRef.current) {
        setUser(null)
        setToken(null)
      }
    } catch (logoutError) {
      console.warn('Falha ao sair da conta', logoutError)
    }
  }, [])

  const clearError = useCallback(() => setError(null), [])

  return {
    user,
    token,
    isAuthenticated: Boolean(token),
    loading,
    submitting,
    error,
    login,
    register,
    logout,
    clearError,
  }
}
