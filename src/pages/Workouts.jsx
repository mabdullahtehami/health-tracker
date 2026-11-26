import { useEffect, useMemo, useState } from 'react'
import {
  Dumbbell,
  Timer,
  Flame,
  Trash2,
  Plus,
} from 'lucide-react'
import { api, today } from '../api.js'
import Empty from '../components/Empty.jsx'
import { useToast } from '../components/Toast.jsx'

const COLORS = {
  Cardio: 'orange',
  Strength: 'purple',
  HIIT: 'blue',
  Yoga: 'green',
  Flexibility: 'green',
}

export default function Workouts() {
  const [library, setLibrary] = useState([])
  const [logs, setLogs] = useState([])
  const [category, setCategory] = useState('All')
  const [error, setError] = useState('')
  const toast = useToast()

  function loadLogs() {
    api.get(`/workout-logs?date=${today()}`).then(setLogs).catch(() => {})
  }

  useEffect(() => {
    api
      .get('/workouts/library')
      .then(setLibrary)
      .catch((e) => setError(e.message))
    loadLogs()
  }, [])

  const categories = useMemo(
    () => ['All', ...new Set(library.map((w) => w.category))],
    [library],
  )

  const shown =
    category === 'All'
      ? library
      : library.filter((w) => w.category === category)

  async function logWorkout(w) {
    await api.post('/workout-logs', {
      date: today(),
      name: w.name,
      category: w.category,
      minutes: w.minutes,
      calories: w.calories,
    })
    loadLogs()
    toast(`${w.name} logged — ${w.calories} kcal burned 🔥`)
  }

  async function removeLog(id) {
    await api.del(`/workout-logs/${id}`)
    loadLogs()
  }

  const totalKcal = logs.reduce((a, w) => a + w.calories, 0)
  const totalMin = logs.reduce((a, w) => a + w.minutes, 0)

  if (error) return <div className="error">{error}</div>

  return (
    <div>
      {/* ---- today summary ---- */}
      <div className="hero">
        <div>
          <div className="label">Today's workout</div>
          <div className="big">{totalKcal} kcal burned</div>
          <div className="label">{totalMin} active minutes</div>
        </div>
        <div className="ring-wrap">
          <div className="mini">
            <b>{logs.length}</b>
            <span>sessions</span>
          </div>
          <div className="mini">
            <b>{library.length}</b>
            <span>exercises</span>
          </div>
          <div className="mini">
            <b>{categories.length - 1}</b>
            <span>categories</span>
          </div>
        </div>
      </div>

      {/* ---- filters ---- */}
      <div className="section-head section">
        <div>
          <h2>Workout library</h2>
          <p className="text-muted">Pick a session — tap log when done</p>
        </div>
        <div className="chips">
          {categories.map((c) => (
            <button
              key={c}
              className={'chip' + (category === c ? ' active' : '')}
              onClick={() => setCategory(c)}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* ---- library grid ---- */}
      <div className="grid grid-3">
        {shown.map((w) => (
          <div className="tile workout-card" key={w.id}>
            <div className="tile-head">
              <h3>{w.name}</h3>
              <span className={`badge ${COLORS[w.category] || ''}`}>
                {w.category}
              </span>
            </div>
            <div className="workout-meta">
              <span>
                <Timer size={15} /> {w.minutes} min
              </span>
              <span>
                <Flame size={15} /> {w.calories} kcal
              </span>
              <span>
                <Dumbbell size={15} /> {w.level}
              </span>
            </div>
            <p className="desc">{w.description}</p>
            <button className="btn small" onClick={() => logWorkout(w)}>
              <Plus size={15} /> Log workout
            </button>
          </div>
        ))}
      </div>

      {/* ---- logged today ---- */}
      <div className="section">
        <div className="section-head">
          <div>
            <h2>Logged today</h2>
            <p className="text-muted">
              {logs.length} sessions · {totalKcal} kcal
            </p>
          </div>
        </div>

        <div className="card">
          {logs.length === 0 ? (
            <Empty
              icon={Dumbbell}
              title="No sessions logged today"
              hint="Choose any workout above and press “Log workout”."
            />
          ) : (
            <div className="list">
              {logs.map((w) => (
                <div className="list-item" key={w.id}>
                  <span className="stat-icon green">
                    <Dumbbell size={18} />
                  </span>
                  <div className="grow">
                    <div className="title">{w.name}</div>
                    <div className="meta">
                      {w.category} · {w.minutes} min
                    </div>
                  </div>
                  <span className="kcal">{w.calories} kcal</span>
                  <button
                    className="btn small ghost icon-only"
                    onClick={() => removeLog(w.id)}
                    title="Remove"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
