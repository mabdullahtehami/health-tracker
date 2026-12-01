/* Monolith: API is served from the same origin as the app.
   In dev mode Vite proxies /api → backend (see vite.config.js).
   Set VITE_API_URL only when the API lives on a different host. */
const BASE = import.meta.env.VITE_API_URL || '/api'

export const TOKEN_KEY = 'fitpulse_token'
/* 'user' = signed-in account, 'guest' = anonymous session (the default) */
export const ACCOUNT_KEY = 'fitpulse_account'
export const EMAIL_KEY = 'fitpulse_email'

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

export function getAccount() {
  return localStorage.getItem(ACCOUNT_KEY) || 'guest'
}

export function setAccount(kind, email = '') {
  localStorage.setItem(ACCOUNT_KEY, kind)
  if (email) localStorage.setItem(EMAIL_KEY, email)
  else localStorage.removeItem(EMAIL_KEY)
}

export function getEmail() {
  return localStorage.getItem(EMAIL_KEY) || ''
}

export function logout() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(ACCOUNT_KEY)
  localStorage.removeItem(EMAIL_KEY)
  // full reload so every page sheds its cached data — the app recreates a
  // fresh guest session on the way back in
  window.location.href = '/'
}

async function request(path, options = {}) {
  const headers = { 'Content-Type': 'application/json' }
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`

  const res = await fetch(`${BASE}${path}`, { headers, ...options })
  if (res.status === 401 && !path.startsWith('/auth/')) {
    // token expired or invalid → drop it and start over
    const wasSignedIn = getAccount() === 'user'
    setToken(null)
    setAccount('guest')
    window.location.href = wasSignedIn ? '/login?expired=1' : '/'
    throw new Error('Session expired — please log in again')
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    const detail = Array.isArray(body.detail)
      ? body.detail.map((d) => d.msg).join(', ')
      : body.detail
    throw new Error(detail || 'Request failed')
  }
  return res.json()
}

export const api = {
  get: (path) => request(path),
  post: (path, body) =>
    request(path, { method: 'POST', body: JSON.stringify(body) }),
  del: (path) => request(path, { method: 'DELETE' }),
}

/* ---------- small date helpers used across pages ---------- */

export function today() {
  return new Date().toISOString().slice(0, 10)
}

export function shortDay(iso) {
  const d = new Date(iso + 'T00:00:00')
  return d.toLocaleDateString('en-US', { weekday: 'short' })
}
