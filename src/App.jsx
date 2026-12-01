import { useEffect, useState } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { HeartPulse, RefreshCw, LogIn } from 'lucide-react'
import Layout from './components/Layout.jsx'
import Login from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Diet from './pages/Diet.jsx'
import Workouts from './pages/Workouts.jsx'
import Steps from './pages/Steps.jsx'
import Sleep from './pages/Sleep.jsx'
import Routine from './pages/Routine.jsx'
import Vitals from './pages/Vitals.jsx'
import Progress from './pages/Progress.jsx'
import Profile from './pages/Profile.jsx'
import { ACCOUNT_KEY, api, getToken, setAccount, setToken } from './api.js'

/* The app opens straight on the dashboard — no login wall.
   Visitors without a token get a throwaway "guest" account so their data
   still saves, and a corner button lets them sign in whenever they like. */
function useSession() {
  const [status, setStatus] = useState(() => (getToken() ? 'ready' : 'starting'))

  useEffect(() => {
    if (getToken()) {
      // a token saved before guest mode existed belongs to a real account
      if (!localStorage.getItem(ACCOUNT_KEY)) setAccount('user')
      setStatus('ready')
      return
    }
    let alive = true
    api
      .post('/auth/guest')
      .then((data) => {
        if (!alive) return
        setToken(data.token)
        setAccount('guest')
        setStatus('ready')
      })
      .catch(() => alive && setStatus('failed'))
    return () => {
      alive = false
    }
  }, [])

  return status
}

function BootScreen({ failed, onRetry }) {
  return (
    <div className="boot">
      <span className="brand-icon">
        <HeartPulse size={26} />
      </span>
      {failed ? (
        <>
          <h1>Can't reach the server</h1>
          <p className="boot-sub">
            The app is up but the database didn't answer. Check the server's
            DATABASE_URL setting, then try again.
          </p>
          <div className="boot-actions">
            <button className="btn" type="button" onClick={onRetry}>
              <RefreshCw size={16} /> Try again
            </button>
            <a className="btn ghost" href="/login">
              <LogIn size={16} /> Go to log in
            </a>
          </div>
        </>
      ) : (
        <>
          <h1>FitPulse</h1>
          <p className="boot-sub">Loading your dashboard…</p>
        </>
      )}
    </div>
  )
}

export default function App() {
  const status = useSession()

  if (status !== 'ready') {
    return <BootScreen failed={status === 'failed'} onRetry={() => window.location.reload()} />
  }

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/diet" element={<Diet />} />
        <Route path="/workouts" element={<Workouts />} />
        <Route path="/steps" element={<Steps />} />
        <Route path="/sleep" element={<Sleep />} />
        <Route path="/routine" element={<Routine />} />
        <Route path="/vitals" element={<Vitals />} />
        <Route path="/progress" element={<Progress />} />
        <Route path="/profile" element={<Profile />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
