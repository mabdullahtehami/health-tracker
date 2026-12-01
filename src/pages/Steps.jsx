import { useEffect, useState } from 'react'
import {
  Footprints,
  Flame,
  Target,
  Route,
  Plus,
} from 'lucide-react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from 'recharts'
import { api, shortDay, today } from '../api.js'
import StatCard from '../components/StatCard.jsx'
import ProgressBar from '../components/ProgressBar.jsx'
import { useToast } from '../components/Toast.jsx'
import SensorTracker from '../components/SensorTracker.jsx'

const QUICK = [500, 1000, 2000]

export default function Steps() {
  const [week, setWeek] = useState([])
  const [profile, setProfile] = useState(null)
  const [custom, setCustom] = useState('')
  const [goalInput, setGoalInput] = useState('')
  const [error, setError] = useState('')
  const toast = useToast()

  function load() {
    api.get('/steps?days=7').then(setWeek).catch((e) => setError(e.message))
    api
      .get('/profile')
      .then((p) => {
        setProfile(p)
        setGoalInput(String(p.step_goal))
      })
      .catch(() => {})
  }

  useEffect(() => {
    load()
  }, [])

  const t = week.find((d) => d.date === today()) || {
    steps: 0,
    distance_km: 0,
    calories: 0,
  }
  const goal = profile?.step_goal || 10000
  const weekSteps = week.reduce((a, d) => a + d.steps, 0)

  async function setSteps(steps) {
    await api.post('/steps', { date: today(), steps: Math.max(0, steps) })
    load()
    toast('Steps updated 👟', 'info')
  }

  async function saveGoal() {
    if (!profile) return
    await api.post('/profile', { ...profile, step_goal: Number(goalInput) || 10000 })
    load()
    toast('Daily step goal saved')
  }

  if (error) return <div className="error">{error}</div>

  return (
    <div>
      {/* ---- hero ---- */}
      <div className="hero">
        <div>
          <div className="label">Steps walked today</div>
          <div className="big">{t.steps.toLocaleString()}</div>
          <div className="label">
            {t.distance_km} km · {t.calories} kcal burned
          </div>
        </div>
        <div className="ring-wrap">
          <div className="mini">
            <b>{Math.min(100, Math.round((t.steps / goal) * 100))}%</b>
            <span>of daily goal</span>
          </div>
          <div className="mini">
            <b>{weekSteps.toLocaleString()}</b>
            <span>steps this week</span>
          </div>
        </div>
      </div>

      {/* ---- sensor vs manual breakdown ---- */}
      {t.sensor_steps > 0 && (
        <div className="section">
          <div className="notice">
            👟 <b>{t.sensor_steps.toLocaleString()} steps</b> counted
            automatically by your phone's motion sensor
            {t.steps - t.sensor_steps > 0
              ? `, plus ${(
                  t.steps - t.sensor_steps
                ).toLocaleString()} entered manually`
              : ''}
            .
          </div>
        </div>
      )}

      {/* ---- automatic sensor tracking ---- */}
      <div className="section card">
        <div className="card-title">Automatic tracking (motion sensor)</div>
        <div className="card-sub">
          Your phone counts steps by itself — walk with the app open
        </div>
        <SensorTracker onChanged={load} />
      </div>

      {/* ---- goal progress ---- */}
      <div className="section card">
        <div className="macro-row">
          <span>Daily goal</span>
          <b>
            {t.steps.toLocaleString()} / {goal.toLocaleString()} steps
          </b>
        </div>
        <ProgressBar value={t.steps} max={goal} color="var(--blue)" />

        <div className="water-row" style={{ marginTop: 16 }}>
          {QUICK.map((n) => (
            <button
              key={n}
              className="btn small secondary"
              onClick={() => setSteps(t.steps + n)}
            >
              <Plus size={15} /> {n}
            </button>
          ))}
          <input
            className="input"
            style={{ width: 130 }}
            type="number"
            placeholder="Set steps"
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
          />
          <button
            className="btn small"
            onClick={() => {
              setSteps(Number(custom) || 0)
              setCustom('')
            }}
          >
            Set today
          </button>
        </div>
      </div>

      {/* ---- stats ---- */}
      <div className="grid grid-3 section">
        <StatCard
          icon={Footprints}
          accent="blue"
          label="Today"
          value={`${t.steps.toLocaleString()} steps`}
          sub={`Goal ${goal.toLocaleString()}`}
        />
        <StatCard
          icon={Route}
          accent="green"
          label="Distance"
          value={`${t.distance_km} km`}
          sub="Based on average stride"
        />
        <StatCard
          icon={Flame}
          accent="orange"
          label="Calories from walking"
          value={`${t.calories} kcal`}
          sub="Adjusted to your body weight"
        />
      </div>

      {/* ---- weekly chart ---- */}
      <div className="section card">
        <div className="card-title">This week</div>
        <div className="card-sub">Daily steps vs goal</div>
        <div style={{ height: 260 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={week}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eef1f8" />
              <XAxis dataKey="date" tickFormatter={shortDay} fontSize={12} />
              <YAxis fontSize={12} />
              <Tooltip
                contentStyle={{
                  borderRadius: 10,
                  border: '1px solid #e7eaf3',
                  fontSize: 13,
                }}
              />
              <Bar
                dataKey="steps"
                name="Steps"
                fill="#2563eb"
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* ---- goal setting ---- */}
      <div className="section card">
        <div className="card-title">Goal settings</div>
        <div className="card-sub">Aim high, stay consistent</div>
        <div className="form-grid">
          <div className="field">
            <label>Daily step goal</label>
            <input
              type="number"
              value={goalInput}
              onChange={(e) => setGoalInput(e.target.value)}
            />
          </div>
          <div className="field" style={{ justifyContent: 'end' }}>
            <button className="btn" onClick={saveGoal}>
              <Target size={16} /> Save goal
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
