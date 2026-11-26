import { useEffect, useState } from 'react'
import {
  Calculator,
  Scale,
  TrendingUp,
  Plus,
  Trash2,
  User,
} from 'lucide-react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from 'recharts'
import { api, today } from '../api.js'
import StatCard from '../components/StatCard.jsx'
import Empty from '../components/Empty.jsx'
import { useToast } from '../components/Toast.jsx'

const ACTIVITIES = [
  ['sedentary', 'Sedentary (little exercise)'],
  ['light', 'Light (1–3 days/week)'],
  ['moderate', 'Moderate (3–5 days/week)'],
  ['active', 'Active (6–7 days/week)'],
  ['athlete', 'Athlete (2x daily)'],
]

export default function Progress() {
  const [form, setForm] = useState({
    gender: 'male',
    age: '',
    height_cm: '',
    weight_kg: '',
    activity: 'moderate',
    goal: 'maintain',
  })
  const [result, setResult] = useState(null)
  const [weights, setWeights] = useState([])
  const [newWeight, setNewWeight] = useState('')
  const [newDate, setNewDate] = useState(today())
  const [error, setError] = useState('')
  const toast = useToast()

  function loadWeights() {
    api.get('/weight').then(setWeights).catch(() => {})
  }

  useEffect(() => {
    loadWeights()
    api
      .get('/profile')
      .then((p) =>
        setForm((f) => ({
          ...f,
          gender: p.gender,
          age: String(p.age),
          height_cm: String(p.height_cm),
          weight_kg: String(p.weight_kg),
          activity: p.activity,
          goal: p.goal,
        })),
      )
      .catch(() => {})
  }, [])

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  async function calculate() {
    setError('')
    try {
      setResult(await api.post('/calculator', form))
    } catch (e) {
      setError(e.message)
    }
  }

  async function saveProfile() {
    try {
      await api.post('/profile', { ...form, calorie_target: result.target })
      setError('')
      toast('Profile saved — dashboard targets updated!')
    } catch (e) {
      setError(e.message)
    }
  }

  async function addWeight() {
    if (!newWeight) return
    await api.post('/weight', { date: newDate, weight: Number(newWeight) })
    setNewWeight('')
    loadWeights()
    toast('Weight logged ⚖️')
  }

  async function removeWeight(id) {
    await api.del(`/weight/${id}`)
    loadWeights()
  }

  const latest = weights.length ? weights[weights.length - 1] : null
  const first = weights.length ? weights[0] : null
  const delta =
    latest && first && latest.weight !== first.weight
      ? (latest.weight - first.weight).toFixed(1)
      : null

  return (
    <div>
      {error && <div className="error">{error}</div>}

      {/* ---- stats ---- */}
      <div className="grid grid-3">
        <StatCard
          icon={Scale}
          accent="purple"
          label="Current weight"
          value={latest ? `${latest.weight} kg` : '—'}
          sub={latest ? `since ${latest.date}` : 'no entries yet'}
        />
        <StatCard
          icon={TrendingUp}
          accent={delta && Number(delta) > 0 ? 'orange' : 'green'}
          label="Change"
          value={delta ? `${Number(delta) > 0 ? '+' : ''}${delta} kg` : '—'}
          sub="first entry → latest"
        />
        <StatCard
          icon={User}
          accent="blue"
          label="Daily target"
          value={`${result?.target ?? '—'} kcal`}
          sub="from calculator below"
        />
      </div>

      {/* ---- calculator ---- */}
      <div className="section">
        <div className="section-head">
          <div>
            <h2>Body calculator</h2>
            <p className="text-muted">
              BMI, BMR, TDEE and your daily calorie target
            </p>
          </div>
        </div>

        <div className="card">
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
              <input
                type="number"
                value={form.age}
                onChange={set('age')}
                placeholder="25"
              />
            </div>
            <div className="field">
              <label>Height (cm)</label>
              <input
                type="number"
                value={form.height_cm}
                onChange={set('height_cm')}
                placeholder="175"
              />
            </div>
            <div className="field">
              <label>Weight (kg)</label>
              <input
                type="number"
                value={form.weight_kg}
                onChange={set('weight_kg')}
                placeholder="70"
              />
            </div>
            <div className="field">
              <label>Activity</label>
              <select value={form.activity} onChange={set('activity')}>
                {ACTIVITIES.map(([v, label]) => (
                  <option key={v} value={v}>
                    {label}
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

          <div className="water-row" style={{ marginTop: 16 }}>
            <button className="btn" onClick={calculate}>
              <Calculator size={16} /> Calculate
            </button>
            {result && (
              <button className="btn secondary" onClick={saveProfile}>
                Save as my profile
              </button>
            )}
          </div>

          {result && (
            <div className="grid grid-4 mt-16">
              <div className="tile">
                <span className="stat-label">BMI</span>
                <strong style={{ fontSize: 22 }}>{result.bmi}</strong>
                <span className={`badge ${result.bmi_color}`}>
                  {result.bmi_category}
                </span>
              </div>
              <div className="tile">
                <span className="stat-label">BMR (baseline burn)</span>
                <strong style={{ fontSize: 22 }}>{result.bmr}</strong>
                <span className="text-muted">kcal/day at rest</span>
              </div>
              <div className="tile">
                <span className="stat-label">TDEE (total burn)</span>
                <strong style={{ fontSize: 22 }}>{result.tdee}</strong>
                <span className="text-muted">kcal/day with activity</span>
              </div>
              <div className="tile">
                <span className="stat-label">Daily target</span>
                <strong style={{ fontSize: 22 }}>{result.target}</strong>
                <span className="badge green">
                  P {result.protein_g} · C {result.carbs_g} · F{' '}
                  {result.fat_g} g
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ---- weight chart ---- */}
      <div className="section grid grid-2">
        <div className="card">
          <div className="card-title">Weight trend</div>
          <div className="card-sub">Every entry you log</div>
          {weights.length < 2 ? (
            <Empty
              icon={TrendingUp}
              title="Need at least 2 entries"
              hint="Log your weight regularly to see the trend line."
            />
          ) : (
            <div style={{ height: 240 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weights}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#eef1f8" />
                  <XAxis dataKey="date" fontSize={12} />
                  <YAxis
                    fontSize={12}
                    domain={['dataMin - 2', 'dataMax + 2']}
                    unit=" kg"
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 10,
                      border: '1px solid #e7eaf3',
                      fontSize: 13,
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="weight"
                    name="Weight"
                    stroke="#7c3aed"
                    strokeWidth={2.5}
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-title">Log weight</div>
          <div className="card-sub">Consistency beats perfection</div>

          <div className="form-grid">
            <div className="field">
              <label>Date</label>
              <input
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
              />
            </div>
            <div className="field">
              <label>Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                value={newWeight}
                onChange={(e) => setNewWeight(e.target.value)}
                placeholder="72.5"
              />
            </div>
          </div>
          <button
            className="btn mt-16"
            onClick={addWeight}
            disabled={!newWeight}
          >
            <Plus size={16} /> Add entry
          </button>

          <div className="list mt-16">
            {[...weights]
              .reverse()
              .slice(0, 6)
              .map((w) => (
                <div className="list-item" key={w.id}>
                  <span className="stat-icon purple">
                    <Scale size={18} />
                  </span>
                  <div className="grow">
                    <div className="title">{w.weight} kg</div>
                    <div className="meta">{w.date}</div>
                  </div>
                  <button
                    className="btn small ghost icon-only"
                    onClick={() => removeWeight(w.id)}
                    title="Remove"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  )
}
