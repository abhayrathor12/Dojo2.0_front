import axios from 'axios'

const ACCESS = 'etp_access'
const REFRESH = 'etp_refresh'
// Admin's own tokens, kept aside while the admin is signed in as an employee ("Open as > Employee").
const ADMIN_ACCESS = 'etp_admin_access'
const ADMIN_REFRESH = 'etp_admin_refresh'

export const tokens = {
  get access() { return localStorage.getItem(ACCESS) },
  get refresh() { return localStorage.getItem(REFRESH) },
  set({ access, refresh }) {
    if (access) localStorage.setItem(ACCESS, access)
    if (refresh) localStorage.setItem(REFRESH, refresh)
  },
  clear() {
    for (const k of [ACCESS, REFRESH, ADMIN_ACCESS, ADMIN_REFRESH]) localStorage.removeItem(k)
  },
  /** Is an admin session parked while viewing as an employee? */
  get hasAdmin() { return Boolean(localStorage.getItem(ADMIN_REFRESH)) },
  /** Park the current (admin) tokens and switch to another user's tokens. */
  switchTo(next) {
    localStorage.setItem(ADMIN_ACCESS, localStorage.getItem(ACCESS) ?? '')
    localStorage.setItem(ADMIN_REFRESH, localStorage.getItem(REFRESH) ?? '')
    localStorage.setItem(ACCESS, next.access)
    localStorage.setItem(REFRESH, next.refresh)
  },
  /** Go back to the parked admin tokens. */
  restoreAdmin() {
    localStorage.setItem(ACCESS, localStorage.getItem(ADMIN_ACCESS) ?? '')
    localStorage.setItem(REFRESH, localStorage.getItem(ADMIN_REFRESH) ?? '')
    localStorage.removeItem(ADMIN_ACCESS)
    localStorage.removeItem(ADMIN_REFRESH)
  },
}

// Backend address. Empty in local dev (Vite proxies /api); on Vercel set
// VITE_API_URL=https://dojotraining.pythonanywhere.com (see .env.production).
export const API_ROOT = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '')

const api = axios.create({ baseURL: `${API_ROOT}/api` })

api.interceptors.request.use((config) => {
  const access = tokens.access
  if (access) config.headers.Authorization = `Bearer ${access}`
  return config
})

// Refresh the access token once on 401, sharing one in-flight refresh call.
let refreshing = null
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config
    const status = error.response?.status
    const isAuthCall = original?.url?.startsWith('/auth/login') || original?.url?.startsWith('/auth/refresh')
    if (status !== 401 || original._retried || isAuthCall || !tokens.refresh) {
      return Promise.reject(error)
    }
    original._retried = true
    try {
      refreshing ??= axios
        .post(`${API_ROOT}/api/auth/refresh/`, { refresh: tokens.refresh })
        .then((r) => tokens.set(r.data))
        .finally(() => { refreshing = null })
      await refreshing
      return api(original)
    } catch (e) {
      tokens.clear()
      window.dispatchEvent(new Event('auth:logout'))
      return Promise.reject(e)
    }
  },
)

/** Turn a DRF error response into { message, fields }. */
export function parseApiError(error, fallback = 'Something went wrong. Please try again.') {
  const data = error?.response?.data
  if (!error?.response) return { message: 'Cannot reach the server. Check your connection.', fields: {} }
  if (!data || typeof data !== 'object') return { message: fallback, fields: {} }
  const fields = {}
  let message = data.detail || ''
  for (const [key, value] of Object.entries(data)) {
    if (key === 'detail') continue
    const text = Array.isArray(value) ? value.join(' ') : String(value)
    if (key === 'non_field_errors') message = text
    else fields[key] = text
  }
  if (!message) message = Object.keys(fields).length ? 'Please correct the highlighted fields.' : fallback
  return { message, fields }
}

export default api
