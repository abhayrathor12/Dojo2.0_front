import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import api, { tokens } from '../api/client'

const AuthContext = createContext(null)

export const ROLE_HOME = {
  ADMIN: '/admin',
  SUPERVISOR: '/supervisor',
  EMPLOYEE: '/dashboard',
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(Boolean(tokens.access))
  // True while an admin is signed in as an employee via "Open as > Employee".
  const [viewingAsEmployee, setViewingAsEmployee] = useState(tokens.hasAdmin)

  const logout = useCallback(() => {
    tokens.clear()
    setViewingAsEmployee(false)
    setUser(null)
  }, [])

  const refreshUser = useCallback(async () => {
    const { data } = await api.get('/auth/me/')
    setUser(data)
    return data
  }, [])

  useEffect(() => {
    if (!tokens.access) return
    refreshUser().catch(logout).finally(() => setLoading(false))
  }, [refreshUser, logout])

  useEffect(() => {
    const onForcedLogout = () => { setViewingAsEmployee(false); setUser(null) }
    window.addEventListener('auth:logout', onForcedLogout)
    return () => window.removeEventListener('auth:logout', onForcedLogout)
  }, [])

  const login = useCallback(async (email, password) => {
    const { data } = await api.post('/auth/login/', { email, password })
    tokens.set(data)
    setUser(data.user)
    return data.user
  }, [])

  /** Admin only: sign in as the configured employee and keep the admin session aside. */
  const openAsEmployee = useCallback(async () => {
    const { data } = await api.post('/admin/open-as-employee/')
    tokens.switchTo(data)
    setViewingAsEmployee(true)
    setUser(data.user)
    return data.user
  }, [])

  /** Leave the employee session and return to the admin's own session. */
  const backToAdmin = useCallback(async () => {
    tokens.restoreAdmin()
    setViewingAsEmployee(false)
    return refreshUser()
  }, [refreshUser])

  const value = useMemo(
    () => ({ user, loading, login, logout, refreshUser, viewingAsEmployee, openAsEmployee, backToAdmin }),
    [user, loading, login, logout, refreshUser, viewingAsEmployee, openAsEmployee, backToAdmin],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
