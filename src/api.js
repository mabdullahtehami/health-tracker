/* Monolith: API is served from the same origin as the app.
   In dev mode Vite proxies /api → backend (see vite.config.js).
   Set VITE_API_URL only when the API lives on a different host. */
const BASE = import.meta.env.VITE_API_URL || '/api'

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.detail || 'Request failed')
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
