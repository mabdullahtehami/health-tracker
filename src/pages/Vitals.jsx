import { useEffect, useState } from 'react'
import {
  HeartPulse,
  Gauge,
  Droplet,
  Wind,
  Plus,
  Trash2,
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
import Empty from '../components/Empty.jsx'
import { useToast } from '../components/Toast.jsx'

const TYPES = [
  { id: 'heart_rate', label: 'Heart rate', icon: HeartPulse, unit: 'bpm' },
  { id: 'blood_pressure', label: 'Blood pressure', icon: Gauge, unit: 'mmHg' },
  { id: 'blood_sugar', label: 'Blood sugar', icon: Droplet, unit: 'mg/dL' },
  { id: 'oxygen', label: 'Oxygen', icon: Wind, unit: '%' },
]

const STROKE = {
  heart_rate: '#e5484d',
  blood_pressure: '#2563eb',
  blood_sugar: '#ea8a03',
  oxygen: '#0d9488',
}

const ZONE_HEX = {
  blue: '#2563eb',
  green: '#16a34a',
  orange: '#ea8a03',
  purple: '#7c3aed',
}

const ZONE_BG = {
  blue: '#e6efff',
  green: '#e7f7ed',
  orange: '#fdf1de',
  purple: '#f1e9fe',
}

function classify(type, value, value2) {
  if (type === 'heart_rate') {
    if (value < 60) return { label: 'Low', color: 'blue' }
    if (value <= 100) return { label: 'Normal', color: 'green' }
    return { label: 'Elevated', color: 'orange' }
  }
  if (type === 'blood_pressure') {
    if (value < 120 && value2 < 80) return { label: 'Normal', color: 'green' }
    if (value < 130 && value2 < 80) return { label: 'Elevated', color: 'orange' }
    return { label: 'High', color: 'purple' }
  }
  if (type === 'blood_sugar') {
    if (value < 70) return { label: 'Low', color: 'blue' }
    if (value <= 140) return { label: 'Normal', color: 'green' }
    return { label: 'High', color: 'orange' }
  }
  if (value >= 95) return { label: 'Normal', color: 'green' }
  return { label: 'Low', color: 'purple' }
}

export default function Vitals() {
  const [type, setType] = useState('heart_rate')
  const [entries, setEntries] = useState([])
  const [hrInfo, setHrInfo] = useState(null)
  const [form, setForm] = useState({
    date: today(),
    value: '',
    value2: '',
  })
  const [error, setError] = useState('')
  const toast = useToast()

  const meta = TYPES.find((t) => t.id === type)

  function load(t = type) {
    api.get(`/vitals?type=${t}&days=30`).then(setEntries).catch((e) => setError(e.message))
  }

  useEffect(() => {
    load(type)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type])

  // zone analysis for heart rate
  useEffect(() => {
    if (type === 'heart_rate' && entries.length) {
      const latest = entries[entries.length - 1]
      api
        .get(`/hr-zones?hr=${latest.value}`)
        .then(setHrInfo)
        .catch(() => setHrInfo(null))
    } else {
      setHrInfo(null)
    }
  }, [type, entries])

  async function save() {
    try {
      await api.post('/vitals', {
        date: form.date,
        type,
        value: Number(form.value),
        value2: type === 'blood_pressure' ? Number(form.value2) || null : null,
      })
      setForm({ ...form, value: '', value2: '' })
      load()
      toast(`${meta.label} recorded`)
    } catch (e) {
      setError(e.message)
    }
  }

  async function remove(id) {
    await api.del(`/vitals/${id}`)
    load()
  }

  const latest = entries.length ? entries[entries.length - 1] : null
  const status = latest ? classify(type, latest.value, latest.value2) : null

  const display = (e) =>
    type === 'blood_pressure'
      ? `${e.value}/${e.value2}`
      : `${e.value}`

  return (
    <div>
      <div className="page-head">
        <h2>Vitals</h2>
        <p>Track your body's key numbers and spot trends early.</p>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="chips">
        {TYPES.map((t) => (
          <button
            key={t.id}
            className={'chip' + (type === t.id ? ' active' : '')}
            onClick={() => setType(t.id)}
          >
            <t.icon size={14} style={{ marginRight: 6, verticalAlign: -2 }} />
            {t.label}
          </button>
        ))}
      </div>

      <div className="section grid grid-3">
        {/* ---- latest ---- */}
        <div className="card">
          <div className="card-title">Latest {meta.label.toLowerCase()}</div>
          <div className="card-sub">{latest ? latest.date : 'no entry yet'}</div>
          {latest ? (
            <>
              <div className="vital-value" style={{ color: STROKE[type] }}>
                {display(latest)} <span>{meta.unit}</span>
              </div>
              <span className={`badge ${status.color} mt-16`}>
                {status.label}
              </span>
            </>
          ) : (
            <Empty title="Nothing logged" hint="Record a reading on the right." />
          )}
        </div>

        {/* ---- chart ---- */}
        <div className="card span-2">
          <div className="card-title">Trend — last 30 days</div>
          <div className="card-sub">{meta.label} over time</div>
          {entries.length < 2 ? (
            <Empty title="Need 2+ readings" hint="Log readings to see the trend." />
          ) : (
            <div style={{ height: 200 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={entries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#eef1f8" />
                  <XAxis dataKey="date" fontSize={12} />
                  <YAxis fontSize={12} domain={['auto', 'auto']} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 10,
                      border: '1px solid #e7eaf3',
                      fontSize: 13,
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="value"
                    name={meta.label}
                    stroke={STROKE[type]}
                    strokeWidth={2.5}
                    dot={{ r: 3 }}
                  />
                  {type === 'blood_pressure' && (
                    <Line
                      type="monotone"
                      dataKey="value2"
                      name="Diastolic"
                      stroke="#7c3aed"
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                  )}
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* ---- heart-rate zones ---- */}
      {type === 'heart_rate' && hrInfo && (
        <div className="section card">
          <div className="card-title">Heart rate zones</div>
          <div className="card-sub">
            Your latest reading is {hrInfo.pct}% of max HR ({hrInfo.max_hr}{' '}
            bpm = 220 − age)
          </div>

          <div className="zone-bar">
            {hrInfo.zones.map((z) => {
              const active = z.name === hrInfo.zone
              return (
                <div
                  key={z.name}
                  className={'zone' + (active ? ' active' : '')}
                  style={{
                    flexGrow: z.to - z.from,
                    '--zone': ZONE_HEX[z.color],
                    '--zone-bg': ZONE_BG[z.color],
                  }}
                >
                  <b>{z.name}</b>
                  <small>
                    {z.from}–{z.to > 100 ? '100' : z.to}%
                  </small>
                </div>
              )
            })}
            <div
              className="zone-marker"
              style={{ left: `${Math.min(98, Math.max(2, hrInfo.pct))}%` }}
            >
              ♥ {hrInfo.hr}
            </div>
          </div>

          <p className="text-muted" style={{ marginTop: 30 }}>
            {hrInfo.zone === 'Fat burn'
              ? '🔥 Ideal zone for burning fat efficiently.'
              : hrInfo.zone === 'Cardio'
                ? '❤️ Great cardiovascular training zone.'
                : hrInfo.zone === 'Peak'
                  ? '⚡ Short bursts only — recovery needed.'
                  : '🚶 Easy zone — recovery, warm-up or rest day.'}
          </p>
        </div>
      )}

      <div className="section grid grid-2">
        {/* ---- log ---- */}
        <div className="card">
          <div className="card-title">New reading</div>
          <div className="card-sub">{meta.label} ({meta.unit})</div>

          <div className="form-grid">
            <div className="field">
              <label>Date</label>
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
              />
            </div>
            <div className="field">
              <label>{type === 'blood_pressure' ? 'Systolic' : 'Value'}</label>
              <input
                type="number"
                value={form.value}
                onChange={(e) => setForm({ ...form, value: e.target.value })}
                placeholder={type === 'blood_pressure' ? '120' : '—'}
              />
            </div>
            {type === 'blood_pressure' && (
              <div className="field">
                <label>Diastolic</label>
                <input
                  type="number"
                  value={form.value2}
                  onChange={(e) =>
                    setForm({ ...form, value2: e.target.value })
                  }
                  placeholder="80"
                />
              </div>
            )}
          </div>

          <button
            className="btn mt-16"
            onClick={save}
            disabled={form.value === ''}
          >
            <Plus size={16} /> Save reading
          </button>

          <p className="text-muted" style={{ marginTop: 14 }}>
            ℹ️ Ranges shown are general guidance, not medical advice.
          </p>
        </div>

        {/* ---- history ---- */}
        <div className="card">
          <div className="card-title">History</div>
          <div className="card-sub">{entries.length} readings (30 days)</div>

          {entries.length === 0 ? (
            <Empty
              icon={HeartPulse}
              title="No readings yet"
              hint="Your saved readings will appear here."
            />
          ) : (
            <div className="list">
              {[...entries]
                .reverse()
                .slice(0, 6)
                .map((e) => (
                  <div className="list-item" key={e.id}>
                    <span
                      className="stat-icon blue"
                      style={{ color: STROKE[type] }}
                    >
                      {(() => {
                        const I = TYPES.find((t) => t.id === e.type).icon
                        return <I size={18} />
                      })()}
                    </span>
                    <div className="grow">
                      <div className="title">
                        {display(e)} {e.type === 'oxygen' ? '%' : ''}
                        {e.type === 'blood_pressure' ||
                        e.type === 'heart_rate'
                          ? ' ' +
                            TYPES.find((t) => t.id === e.type).unit
                          : ''}
                      </div>
                      <div className="meta">{e.date}</div>
                    </div>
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
