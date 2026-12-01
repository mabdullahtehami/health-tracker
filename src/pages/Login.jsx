import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, HeartPulse, LogIn, UserPlus } from 'lucide-react'
import { api, getAccount, getToken, setAccount, setToken } from '../api.js'

/* Login / Register — one page, two modes.
   Purely optional: the app works without it, this just upgrades a guest
   session to a real account (bringing its data along). */
export default function Login() {
  const location = useLocation()
  const navigate = useNavigate()
  const from = location.state?.from?.pathname || '/'
  const expired = new URLSearchParams(location.search).get('expired') === '1'
  const [mode, setMode] = useState(
    new URLSearchParams(location.search).get('mode') === 'register' ? 'register' : 'login',
  )
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(expired ? 'Your session expired — please log in again.' : '')
  const [busy, setBusy] = useState(false)

  // already signed in → nothing to do here
  if (getAccount() === 'user' && getToken()) return <Navigate to="/" replace />

  async function submit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const body = { email, password }
      // registering from a guest session → carry the logged data over
      if (mode === 'register' && getAccount() === 'guest') body.migrate_token = getToken()
      const data = await api.post(`/auth/${mode}`, body)
      setToken(data.token)
      setAccount('user', data.user?.email || email)
      navigate(from, { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const isLogin = mode === 'login'

  return (
    <div className="auth-page">
      <div className="auth-card card">
        <div className="auth-brand">
          <span className="brand-icon">
            <HeartPulse size={24} />
          </span>
          <div>
            <strong>FitPulse</strong>
            <span className="auth-tag">Health Tracker</span>
          </div>
        </div>

        <h1>{isLogin ? 'Welcome back' : 'Create your account'}</h1>
        <p className="auth-sub">
          {isLogin
            ? 'Log in to open your personal health dashboard.'
            : 'Register to keep your data safe across devices — your entries come along.'}
        </p>

        <form onSubmit={submit} className="auth-form">
          <div className="field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isLogin ? 'Your password' : 'At least 6 characters'}
              autoComplete={isLogin ? 'current-password' : 'new-password'}
              minLength={6}
              required
            />
          </div>

          {error && <div className="auth-error">{error}</div>}

          <button className="btn auth-submit" type="submit" disabled={busy}>
            {isLogin ? <LogIn size={17} /> : <UserPlus size={17} />}
            {busy
              ? 'Please wait…'
              : isLogin
                ? 'Log in'
                : 'Create account'}
          </button>
        </form>

        <button
          type="button"
          className="auth-switch"
          onClick={() => {
            setMode(isLogin ? 'register' : 'login')
            setError('')
          }}
        >
          {isLogin
            ? "Don't have an account? Register"
            : 'Already have an account? Log in'}
        </button>

        <button type="button" className="auth-back" onClick={() => navigate('/')}>
          <ArrowLeft size={15} />
          Continue without an account
        </button>
      </div>
    </div>
  )
}
