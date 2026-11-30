import { useEffect, useState } from 'react'
import {
  User,
  Save,
  Download,
  RotateCcw,
  Info,
  LogOut,
  ShieldCheck,
} from 'lucide-react'
import { api, logout } from '../api.js'
import { useToast } from '../components/Toast.jsx'

const ACTIVITIES = [
  ['sedentary', 'Sedentary (little exercise)'],
  ['light', 'Light (1–3 days/week)'],
  ['moderate', 'Moderate (3–5 days/week)'],
  ['active', 'Active (6–7 days/week)'],
  ['athlete', 'Athlete (2× daily)'],
]

export default function Profile() {
  const [form, setForm] = useState(null)
  const [account, setAccount] = useState(null)
  const [error, setError] = useState('')
  const toast = useToast()

  useEffect(() => {
    api.get('/profile').then(setForm).catch((e) => setError(e.message))
    api.get('/auth/me').then(setAccount).catch(() => {})
  }, [])

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  async function save() {
    try {
      await api.post('/profile', form)
      toast('Profile saved — targets updated!')
    } catch (e) {
      setError(e.message)
    }
  }

  async function exportData() {
    const data = await api.get('/export')
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `fitpulse-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    toast('Backup downloaded 📁')
  }

  async function resetAll() {
    if (
      !window.confirm(
        'Delete ALL your data (meals, workouts, weight, sleep, vitals)? This cannot be undone.',
      )
    )
      return
    await api.del('/reset')
    toast('All data cleared', 'info')
    setTimeout(() => window.location.reload(), 600)
  }

  if (error) return <div className="error">{error}</div>
  if (!form) return <div className="spinner">Loading profile…</div>

  return (
    <div>
      <div className="page-head">
        <h2>Profile & settings</h2>
        <p>Your body data powers every target in the app.</p>
      </div>

      {/* ---- account ---- */}
      <div className="card mb-16">
        <div className="card-title">Account</div>
        <div className="card-sub">
          Your data is private to your account — only you can see it.
        </div>
        <div className="list-item">
          <span className="stat-icon green">
            <ShieldCheck size={18} />
          </span>
          <div className="grow">
            <div className="title">{account?.email || 'Signed in'}</div>
            <div className="meta">Logged in · session valid for 7 days</div>
          </div>
          <button className="btn secondary small" onClick={logout}>
            <LogOut size={15} /> Log out
          </button>
        </div>
      </div>

      {/* ---- profile form ---- */}
      <div className="card">
        <div className="card-title">My profile</div>
        <div className="card-sub">Used for BMI, calorie and macro targets</div>

        <div className="form-grid">
          <div className="field">
            <label>Gender</label>
            <select value={form.gender} onChange={set('gender')}>
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>
          </div>
          <div className="field">
            <label>Age</label>
            <input type="number" value={form.age} onChange={set('age')} />
          </div>
          <div className="field">
            <label>Height (cm)</label>
            <input
              type="number"
              value={form.height_cm}
              onChange={set('height_cm')}
            />
          </div>
          <div className="field">
            <label>Weight (kg)</label>
            <input
              type="number"
              value={form.weight_kg}
              onChange={set('weight_kg')}
            />
          </div>
          <div className="field">
            <label>Activity level</label>
            <select value={form.activity} onChange={set('activity')}>
              {ACTIVITIES.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Goal</label>
            <select value={form.goal} onChange={set('goal')}>
              <option value="lose">Lose weight</option>
              <option value="maintain">Maintain</option>
              <option value="gain">Gain muscle</option>
            </select>
          </div>
        </div>

        <div className="section-head" style={{ marginTop: 22 }}>
          <div>
            <h2 style={{ fontSize: 15 }}>Daily targets</h2>
            <p className="text-muted">Fine-tune your goals</p>
          </div>
        </div>

        <div className="form-grid">
          <div className="field">
            <label>Calories (kcal)</label>
            <input
              type="number"
              value={form.calorie_target}
              onChange={set('calorie_target')}
            />
          </div>
          <div className="field">
            <label>Steps</label>
            <input
              type="number"
              value={form.step_goal}
              onChange={set('step_goal')}
            />
          </div>
          <div className="field">
            <label>Water (ml)</label>
            <input
              type="number"
              value={form.water_goal_ml}
              onChange={set('water_goal_ml')}
            />
          </div>
        </div>

        <button className="btn mt-16" onClick={save}>
          <Save size={16} /> Save profile
        </button>
      </div>

      {/* ---- data ---- */}
      <div className="section grid grid-2">
        <div className="card">
          <div className="card-title">Your data</div>
          <div className="card-sub">
            Stored in your private account — export a JSON backup anytime.
          </div>
          <div className="water-row">
            <button className="btn secondary" onClick={exportData}>
              <Download size={16} /> Export backup (JSON)
            </button>
            <button className="btn danger" onClick={resetAll}>
              <RotateCcw size={16} /> Delete all data
            </button>
          </div>
        </div>

        <div className="card">
          <div className="card-title">About</div>
          <div className="list">
            <div className="list-item">
              <span className="stat-icon green">
                <User size={18} />
              </span>
              <div className="grow">
                <div className="title">FitPulse v1.0</div>
                <div className="meta">Health tracker & diet planner</div>
              </div>
            </div>
            <div className="list-item">
              <span className="stat-icon blue">
                <Info size={18} />
              </span>
              <div className="grow">
                <div className="title">React + FastAPI</div>
                <div className="meta">
                  Open source stack · PostgreSQL · JWT auth
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
