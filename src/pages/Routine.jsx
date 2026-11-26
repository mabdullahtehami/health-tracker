import { useEffect, useState } from 'react'
import { Check, Flame, Plus, Trash2, ListChecks } from 'lucide-react'
import { api, today } from '../api.js'
import Ring from '../components/Ring.jsx'
import CountUp from '../components/CountUp.jsx'
import Empty from '../components/Empty.jsx'
import { useToast } from '../components/Toast.jsx'

const MESSAGES = [
  'Start your streak — one small win at a time! 💪',
  'Great start, keep going!',
  'Halfway there — nice momentum!',
  'Almost done, finish strong!',
  'Perfect day — you are unstoppable! 🎉',
]

function messageFor(done, total) {
  if (total > 0 && done === total) return MESSAGES[4]
  if (done / total >= 0.75) return MESSAGES[3]
  if (done / total >= 0.5) return MESSAGES[2]
  if (done > 0) return MESSAGES[1]
  return MESSAGES[0]
}

const PHASES = ['Inhale', 'Hold', 'Exhale', 'Hold']

export default function Routine() {
  const [data, setData] = useState(null)
  const [newHabit, setNewHabit] = useState('')
  const [running, setRunning] = useState(false)
  const [phase, setPhase] = useState(0)
  const [secondsLeft, setSecondsLeft] = useState(4)
  const [elapsed, setElapsed] = useState(0)
  const toast = useToast()

  function toggleBreathing() {
    if (running) {
      setRunning(false)
      return
    }
    setPhase(0)
    setSecondsLeft(4)
    setElapsed(0)
    setRunning(true)
  }

  useEffect(() => {
    if (!running) return
    const id = setInterval(() => {
      setElapsed((e) => {
        if (e + 1 >= 60) {
          setRunning(false)
          toast('Breathing session complete — well done! 🧘')
          return 0
        }
        return e + 1
      })
      setSecondsLeft((s) => {
        if (s > 1) return s - 1
        setPhase((p) => (p + 1) % 4)
        return 4
      })
    }, 1000)
    return () => clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running])

  function load() {
    api.get(`/routine?date=${today()}`).then(setData).catch(() => {})
  }

  useEffect(() => {
    load()
  }, [])

  async function toggle(habit) {
    await api.post('/routine/toggle', { date: today(), habit_id: habit.id })
    load()
    if (!habit.done) toast(`“${habit.name}” done — streak ${habit.streak + 1} 🔥`)
  }

  async function addHabit() {
    if (!newHabit.trim()) return
    await api.post('/habits', { name: newHabit })
    setNewHabit('')
    load()
    toast('New habit added')
  }

  async function removeHabit(id) {
    await api.del(`/habits/${id}`)
    load()
  }

  if (!data) return <div className="spinner">Loading routine…</div>

  const pctDone = data.total ? Math.round((data.done_count / data.total) * 100) : 0

  return (
    <div>
      <div className="page-head">
        <h2>Your daily routine</h2>
        <p>Small daily habits build big results — tick them off every day.</p>
      </div>

      <div className="grid grid-2">
        {/* ---- progress hero ---- */}
        <div className="hero">
          <Ring
            value={data.done_count}
            max={data.total}
            size={140}
            color="#ffffff"
          >
            <strong style={{ fontSize: 26 }}>
              <CountUp value={pctDone} />%
            </strong>
            <span style={{ fontSize: 12, opacity: 0.85 }}>today</span>
          </Ring>
          <div>
            <div className="label">Today's progress</div>
            <div className="big">
              {data.done_count} / {data.total}
            </div>
            <div className="label">{messageFor(data.done_count, data.total)}</div>
          </div>
        </div>

        {/* ---- best streak ---- */}
        <div className="card">
          <div className="card-title">Best streaks</div>
          <div className="card-sub">Consecutive days without breaking</div>
          {[...data.habits]
            .sort((a, b) => b.streak - a.streak)
            .slice(0, 4)
            .map((h) => (
              <div className="habit-row" key={h.id}>
                <span className="stat-icon orange">
                  <Flame size={17} />
                </span>
                <span className="habit-name">{h.name}</span>
                <span className="badge orange">{h.streak} days</span>
              </div>
            ))}
        </div>
      </div>

      {/* ---- habit checklist ---- */}
      <div className="section card">
        <div className="card-title">Checklist</div>
        <div className="card-sub">Tap a circle when you complete a habit</div>

        {data.habits.map((h) => (
          <div
            className={'habit-row' + (h.done ? ' done' : '')}
            key={h.id}
            onClick={() => toggle(h)}
            style={{ cursor: 'pointer' }}
          >
            <span className="habit-check">
              <Check size={17} />
            </span>
            <span className="habit-name">{h.name}</span>
            {h.streak > 0 && (
              <span className="badge purple">
                {h.streak}d streak
              </span>
            )}
            <button
              className="btn small ghost icon-only"
              onClick={(e) => {
                e.stopPropagation()
                removeHabit(h.id)
              }}
              title="Remove habit"
            >
              <Trash2 size={15} />
            </button>
          </div>
        ))}

        {data.habits.length === 0 && (
          <Empty
            icon={ListChecks}
            title="No habits yet"
            hint="Add your first healthy habit below."
          />
        )}

        <div className="form-grid mt-16">
          <div className="field">
            <label>Add your own habit</label>
            <input
              value={newHabit}
              onChange={(e) => setNewHabit(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addHabit()}
              placeholder="e.g. Read 10 pages before bed"
            />
          </div>
          <div className="field" style={{ justifyContent: 'end' }}>
            <button className="btn" onClick={addHabit}>
              <Plus size={16} /> Add habit
            </button>
          </div>
        </div>
      </div>

      {/* ---- mindful minute (breathing) ---- */}
      <div className="section card">
        <div className="card-title">Mindful minute</div>
        <div className="card-sub">
          Box breathing: 4s in → 4s hold → 4s out → 4s hold — calms the
          nervous system in 60 seconds
        </div>

        <div className="breath-wrap">
          <div className={'breath-circle' + (running ? ' running' : '')}>
            <span className="breath-phase">
              {running ? PHASES[phase] : 'Ready'}
            </span>
            <small>{running ? `${secondsLeft}s` : '60s'}</small>
          </div>

          <div className="breath-side">
            <p className="text-muted">
              {running
                ? 'Follow the circle — expand as you breathe in, shrink as you breathe out.'
                : 'Feeling stressed? One minute of guided breathing lowers stress and improves focus.'}
            </p>
            <button
              className={'btn' + (running ? ' secondary' : '')}
              onClick={toggleBreathing}
            >
              {running ? 'Stop session' : 'Start breathing'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
