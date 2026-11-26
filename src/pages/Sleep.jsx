import { useEffect, useState } from 'react'
import {
  Moon,
  BedDouble,
  Star,
  Plus,
  Trash2,
} from 'lucide-react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts'
import { api, shortDay, today } from '../api.js'
import StatCard from '../components/StatCard.jsx'
import CountUp from '../components/CountUp.jsx'
import Ring from '../components/Ring.jsx'
import ProgressBar from '../components/ProgressBar.jsx'
import Empty from '../components/Empty.jsx'
import { useToast } from '../components/Toast.jsx'

export default function Sleep() {
  const [entries, setEntries] = useState([])
  const [readiness, setReadiness] = useState(null)
  const [hours, setHours] = useState('7.5')
  const [quality, setQuality] = useState(4)
  const [date, setDate] = useState(today())
  const [error, setError] = useState('')
  const toast = useToast()

  function load() {
    api
      .get('/sleep?days=14')
      .then((d) => {
        setEntries(d.entries)
        setReadiness(d.readiness)
      })
      .catch((e) => setError(e.message))
  }

  useEffect(() => {
    load()
  }, [])

  async function save() {
    try {
      await api.post('/sleep', {
        date,
        hours: Number(hours) || 0,
        quality,
      })
      load()
      toast('Sleep logged — sweet dreams! 🌙')
    } catch (e) {
      setError(e.message)
    }
  }

  async function remove(id) {
    await api.del(`/sleep/${id}`)
    load()
  }

  const last = entries.length ? entries[entries.length - 1] : null
  const avg = entries.length
    ? (entries.reduce((a, e) => a + e.hours, 0) / entries.length).toFixed(1)
    : 0
  const qualityAvg = entries.length
    ? (
        entries.reduce((a, e) => a + e.quality, 0) / entries.length
      ).toFixed(1)
    : 0

  const status = (h) =>
    h >= 7 && h <= 9
      ? { label: 'Healthy', color: 'green' }
      : h >= 6
        ? { label: 'A bit short', color: 'orange' }
        : { label: 'Too little', color: 'purple' }

  const lastStatus = last ? status(last.hours) : null

  return (
    <div>
      <div className="page-head">
        <h2>Sleep tracker</h2>
        <p>7–9 hours of quality sleep powers recovery, mood and focus.</p>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="grid grid-4 stagger">
        <StatCard
          icon={Moon}
          accent="purple"
          label="Last night"
          value={last ? `${last.hours} h` : '—'}
          sub={lastStatus ? lastStatus.label : 'nothing logged'}
        />
        <StatCard
          icon={BedDouble}
          accent="blue"
          label="14-night average"
          value={`${avg} h`}
          sub={`${entries.length} nights logged`}
        />
        <StatCard
          icon={Star}
          accent="orange"
          label="Avg quality"
          value={`${qualityAvg} / 5`}
          sub="self-rated"
        />
        <StatCard
          icon={Moon}
          accent="green"
          label="Goal"
          value="8 h"
          sub="sweet spot 7–9 h"
        />
      </div>

      {/* ---- chart + readiness ---- */}
      <div className="section grid grid-2">
        <div className="card">
          <div className="card-title">Last 14 nights</div>
          <div className="card-sub">Hours slept per night</div>
          {entries.length < 2 ? (
            <Empty
              icon={Moon}
              title="Not enough data"
              hint="Log at least 2 nights to see your sleep chart."
            />
          ) : (
            <div style={{ height: 250 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={entries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#eef1f8" />
                  <XAxis dataKey="date" tickFormatter={shortDay} fontSize={12} />
                  <YAxis fontSize={12} domain={[0, 12]} unit="h" />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 10,
                      border: '1px solid #e7eaf3',
                      fontSize: 13,
                    }}
                  />
                  <ReferenceLine
                    y={8}
                    stroke="#16a34a"
                    strokeDasharray="5 4"
                    label={{ value: '8h goal', fontSize: 11, fill: '#16a34a' }}
                  />
                  <Bar
                    dataKey="hours"
                    name="Hours"
                    fill="#7c3aed"
                    radius={[6, 6, 0, 0]}
                    animationDuration={900}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* ---- readiness (recovery) ---- */}
        <div className="card">
          <div className="card-title">Readiness</div>
          <div className="card-sub">How recovered you are for today</div>

          {!readiness || readiness.score === null ? (
            <Empty
              icon={Moon}
              title="No sleep logged yet"
              hint="Log last night's sleep to unlock your readiness score."
            />
          ) : (
            <>
              <div className="score-row">
                <Ring
                  value={readiness.score}
                  max={100}
                  size={110}
                  color={
                    { Excellent: '#16a34a', Good: '#2563eb', Fair: '#ea8a03', 'Needs care': '#e5484d' }[
                      readiness.label
                    ] || '#2563eb'
                  }
                  track="#eef1f8"
                >
                  <strong style={{ fontSize: 30 }}>{readiness.score}</strong>
                  <span style={{ fontSize: 11, color: 'var(--muted)' }}>
                    /100
                  </span>
                </Ring>
                <span className={`badge ${readiness.color}`}>
                  {readiness.label}
                </span>
              </div>

              {readiness.factors.map((f) => (
                <div key={f.label} style={{ marginTop: 12 }}>
                  <div className="macro-row">
                    <span>{f.label}</span>
                    <b>
                      {f.points}/{f.max}
                    </b>
                  </div>
                  <ProgressBar value={f.points} max={f.max} />
                </div>
              ))}
            </>
          )}
        </div>
      </div>

      <div className="section grid grid-2">
        {/* ---- log form ---- */}
        <div className="card">
          <div className="card-title">Log your sleep</div>
          <div className="card-sub">Right after you wake up</div>

          <div className="form-grid">
            <div className="field">
              <label>Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <div className="field">
              <label>Hours slept</label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="14"
                value={hours}
                onChange={(e) => setHours(e.target.value)}
              />
            </div>
          </div>

          <div className="field" style={{ marginTop: 14 }}>
            <label>How did you feel?</label>
            <div className="star-row">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  className={'star' + (n <= quality ? ' on' : '')}
                  onClick={() => setQuality(n)}
                  title={`${n}/5`}
                >
                  ★
                </button>
              ))}
            </div>
          </div>

          <button className="btn mt-16" onClick={save}>
            <Plus size={16} /> Save sleep
          </button>
        </div>

        {/* ---- history ---- */}
        <div className="card">
          <div className="card-title">History</div>
          <div className="card-sub">
            <CountUp value={entries.length} /> nights recorded
          </div>

          {entries.length === 0 ? (
            <Empty
              icon={BedDouble}
              title="No sleep entries"
              hint="Your last nights will show up here."
            />
          ) : (
            <div className="list">
              {[...entries]
                .reverse()
                .slice(0, 6)
                .map((e) => (
                  <div className="list-item" key={e.id}>
                    <span className="stat-icon purple">
                      <Moon size={18} />
                    </span>
                    <div className="grow">
                      <div className="title">{e.hours} hours</div>
                      <div className="meta">
                        {e.date} · quality {'★'.repeat(e.quality)}
                      </div>
                    </div>
                    <span
                      className={`badge ${status(e.hours).color}`}
                    >
                      {status(e.hours).label}
                    </span>
                    <button
                      className="btn small ghost icon-only"
                      onClick={() => remove(e.id)}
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
