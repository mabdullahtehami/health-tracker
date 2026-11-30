import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { HeartPulse, LogIn, UserPlus } from 'lucide-react'
import { api, setToken } from '../api.js'

/* Login / Register — one page, two modes. */
export default function Login() {
  const [mode, setMode] = useState('login') // 'login' | 'register'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from?.pathname || '/'

  async function submit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const data = await api.post(`/auth/${mode}`, { email, password })
      setToken(data.token)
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
            ? 'Log in to see your personal health dashboard.'
            : 'Register to start tracking your health — your data stays private to you.'}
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
      </div>
    </div>
  )
}
