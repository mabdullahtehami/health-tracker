import { useEffect, useState } from 'react'
import {
  Flame,
  Footprints,
  Droplets,
  Scale,
  Plus,
  Minus,
  RotateCcw,
  Dumbbell,
} from 'lucide-react'
import {
  AreaChart,
  Area,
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
import Ring from '../components/Ring.jsx'
import CountUp from '../components/CountUp.jsx'
import WatchWidget from '../components/WatchWidget.jsx'
import Empty from '../components/Empty.jsx'
import SensorTracker from '../components/SensorTracker.jsx'

const chartTip = {
  contentStyle: {
    borderRadius: 10,
    border: '1px solid #e7eaf3',
    fontSize: 13,
  },
}

const SCORE_COLORS = ['#16a34a', '#2563eb', '#ea8a03', '#e5484d']

function greeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

function Skeleton() {
  return (
    <div>
      <div className="skeleton-row">
        <div className="skeleton" />
        <div className="skeleton" />
        <div className="skeleton" />
        <div className="skeleton" />
      </div>
      <div className="skeleton-row section" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <div className="skeleton tall" />
        <div className="skeleton tall" />
      </div>
    </div>
  )
}

export default function Dashboard() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  function load() {
    api
      .get('/summary')
      .then(setData)
      .catch((e) => setError(e.message))
  }

  useEffect(() => {
    load()
  }, [])

  if (error) {
    return (
      <div className="error">
        Cannot reach the Python API ({error}). Start the backend first:{' '}
        <b>cd backend && uvicorn main:app --reload</b>
      </div>
    )
  }

  if (!data) return <Skeleton />

  const t = data.today
  const left = Math.max(0, data.target_calories - t.calories_in)
  const waterGlasses = Math.round(t.water_ml / 250)

  const setWater = (ml) =>
    api
      .post('/water', { date: today(), ml: Math.max(0, ml) })
      .then(load)
      .catch((e) => setError(e.message))

  return (
    <div>
      {/* ---- greeting hero ---- */}
      <div className="hero fade-hero">
        <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
          <Ring value={t.calories_in} max={data.target_calories} size={130}>
            <strong style={{ fontSize: 24 }}>
              <CountUp value={t.calories_in} />
            </strong>
            <span style={{ fontSize: 11.5, opacity: 0.85 }}>
              of {data.target_calories} kcal
            </span>
          </Ring>
          <div>
            <div className="label">{greeting()} 👋</div>
            <div className="big" style={{ fontSize: 26 }}>
              {left > 0 ? `${left} kcal left today` : 'Target reached!'}
            </div>
            <div className="label">
              {t.workout_minutes > 0
                ? `${t.workout_minutes} active minutes · ${t.calories_out} kcal burned`
                : 'Log a workout to burn more calories'}
            </div>
          </div>
        </div>

        <div className="ring-wrap">
          <div className="mini">
            <b>
              <CountUp value={t.steps} />
            </b>
            <span>steps today</span>
          </div>
          <div className="mini">
            <b>
              <CountUp value={t.water_ml / 1000} decimals={2} /> L
            </b>
            <span>water drunk</span>
          </div>
          <div className="mini">
            <b>
              <CountUp value={t.calories_out} />
            </b>
            <span>kcal burned</span>
          </div>
        </div>
      </div>

      {/* ---- top stats ---- */}
      <div className="grid grid-4 stagger" style={{ marginTop: 18 }}>
        <StatCard
          icon={Flame}
          accent="orange"
          label="Calories eaten"
          value={`${t.calories_in} kcal`}
          sub={`${left} kcal left of ${data.target_calories}`}
        />
        <StatCard
          icon={Footprints}
          accent="blue"
          label="Steps"
          value={t.steps.toLocaleString()}
          sub={`Goal ${data.step_goal.toLocaleString()} · ${t.distance_km} km`}
        />
        <StatCard
          icon={Droplets}
          accent="blue"
          label="Water"
          value={`${(t.water_ml / 1000).toFixed(2)} L`}
          sub={`${waterGlasses} glasses of 250 ml`}
        />
        <StatCard
          icon={Scale}
          accent="purple"
          label="Current weight"
          value={data.weight ? `${data.weight} kg` : '—'}
          sub={data.weight ? 'Log more in Progress' : 'Set in Progress page'}
        />
      </div>

      {/* ---- automatic motion-sensor tracking ---- */}
      <div className="section">
        <div className="card">
          <div className="card-title">Automatic step tracking</div>
          <div className="card-sub">
            Counts your steps from the phone's motion sensor — no manual entry
          </div>
          <SensorTracker compact onChanged={load} />
        </div>
      </div>

      {/* ---- charts ---- */}
      <div className="grid grid-2 section">
        <div className="card">
          <div className="card-title">Calories — last 7 days</div>
          <div className="card-sub">Eaten vs burned</div>
          <div style={{ height: 240 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.week}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eef1f8" />
                <XAxis dataKey="date" tickFormatter={shortDay} fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip {...chartTip} />
                <Area
                  type="monotone"
                  dataKey="calories_in"
                  name="Eaten"
                  stroke="#ea8a03"
                  fill="#fdf1de"
                  strokeWidth={2}
                  animationDuration={900}
                />
                <Area
                  type="monotone"
                  dataKey="calories_out"
                  name="Burned"
                  stroke="#16a34a"
                  fill="#e7f7ed"
                  strokeWidth={2}
                  animationDuration={1100}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-title">Steps — last 7 days</div>
          <div className="card-sub">
            Daily walking activity · goal {data.step_goal.toLocaleString()}
          </div>
          <div style={{ height: 240 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.week}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eef1f8" />
                <XAxis dataKey="date" tickFormatter={shortDay} fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip {...chartTip} />
                <Bar
                  dataKey="steps"
                  name="Steps"
                  fill="#2563eb"
                  radius={[6, 6, 0, 0]}
                  animationDuration={900}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* ---- health score + watch ---- */}
      <div className="grid grid-2 section">
        <div className="card">
          <div className="card-title">Health score</div>
          <div className="card-sub">
            Based on today's activity, sleep, hydration & habits
          </div>

          <div className="score-row">
            <Ring
              value={data.health_score.score}
              max={100}
              size={110}
              color={
                SCORE_COLORS[
                  { Excellent: 0, Good: 1, Fair: 2, 'Needs care': 3 }[
                    data.health_score.label
                  ] ?? 1
                ]
              }
              track="#eef1f8"
            >
              <strong style={{ fontSize: 30 }}>
                {data.health_score.score}
              </strong>
              <span style={{ fontSize: 11, color: 'var(--muted)' }}>
                /100
              </span>
            </Ring>
            <div>
              <span className={`badge ${data.health_score.color}`}>
                {data.health_score.label}
              </span>
              <p className="text-muted" style={{ marginTop: 10 }}>
                {data.health_score.score >= 70
                  ? 'You are on the right track — keep it up! 🎯'
                  : 'Small steps today, big results tomorrow 💪'}
              </p>
            </div>
          </div>

          {data.health_score.components.map((c, i) => (
            <div key={c.label} style={{ marginTop: 12 }}>
              <div className="macro-row">
                <span>{c.label}</span>
                <b>
                  {c.points}/{c.max}
                </b>
              </div>
              <ProgressBar
                value={c.points}
                max={c.max}
                color={SCORE_COLORS[i % SCORE_COLORS.length]}
              />
            </div>
          ))}
        </div>

        <WatchWidget data={data} />
      </div>

      {/* ---- daily targets + water ---- */}
      <div className="grid grid-2 section">
        <div className="card">
          <div className="card-title">Today's targets</div>
          <div className="card-sub">How close are you?</div>

          <div className="macro-row">
            <span>Calories</span>
            <b>
              {t.calories_in} / {data.target_calories} kcal
            </b>
          </div>
          <ProgressBar
            value={t.calories_in}
            max={data.target_calories}
            color="var(--orange)"
          />

          <div className="macro-row" style={{ marginTop: 16 }}>
            <span>Steps</span>
            <b>
              {t.steps.toLocaleString()} / {data.step_goal.toLocaleString()}
            </b>
          </div>
          <ProgressBar value={t.steps} max={data.step_goal} color="var(--blue)" />

          <div className="macro-row" style={{ marginTop: 16 }}>
            <span>Water</span>
            <b>
              {t.water_ml} / {data.water_goal_ml} ml
            </b>
          </div>
          <ProgressBar
            value={t.water_ml}
            max={data.water_goal_ml}
            color="#38bdf8"
          />

          <div className="macro-row" style={{ marginTop: 16 }}>
            <span>Protein</span>
            <b>
              {t.protein} / {data.macro_targets.protein_g} g
            </b>
          </div>
          <ProgressBar
            value={t.protein}
            max={data.macro_targets.protein_g}
            color="var(--purple)"
          />
        </div>

        <div className="card">
          <div className="card-title">Water tracker</div>
          <div className="card-sub">Each glass = 250 ml · tap to add</div>

          <div className="water-row">
            {Array.from({ length: 10 }).map((_, i) => (
              <button
                key={i}
                className={
                  'water-glass' + (i < waterGlasses ? ' filled' : '')
                }
                onClick={() => setWater((i + 1) * 250)}
                title={`${(i + 1) * 250} ml`}
              >
                {i + 1}
              </button>
            ))}
          </div>

          <div className="water-row" style={{ marginTop: 16 }}>
            <button className="btn small" onClick={() => setWater(t.water_ml + 250)}>
              <Plus size={15} /> 250 ml
            </button>
            <button
              className="btn small secondary"
              onClick={() => setWater(t.water_ml - 250)}
            >
              <Minus size={15} /> 250 ml
            </button>
            <button
              className="btn small ghost"
              onClick={() => setWater(0)}
            >
              <RotateCcw size={15} /> Reset
            </button>
          </div>
        </div>
      </div>

      {/* ---- today's workouts ---- */}
      <div className="section">
        <div className="card">
          <div className="card-title">Workout activity today</div>
          <div className="card-sub">
            {t.workout_minutes} active minutes · {t.calories_out} kcal burned
          </div>
          {t.workouts.length === 0 ? (
            <Empty
              icon={Dumbbell}
              title="No workout logged yet"
              hint="Open the Workouts page and pick a session — cardio, strength, HIIT or yoga."
            />
          ) : (
            <div className="list">
              {t.workouts.map((w) => (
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
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
