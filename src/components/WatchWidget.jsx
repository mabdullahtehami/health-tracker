import { useEffect, useState } from 'react'
import { HeartPulse } from 'lucide-react'
import Ring from './Ring.jsx'

/** Smartwatch-style widget showing live time + today's rings + heart rate. */
export default function WatchWidget({ data }) {
  const [now, setNow] = useState(new Date())

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  const t = data.today
  const pct = (v, m) => (m > 0 ? Math.min(1, v / m) : 0)

  return (
    <div className="card watch-card">
      <div className="card-title">Smart watch</div>
      <div className="card-sub">Your day at a glance, on your wrist</div>

      <div className="watch">
        <div className="watch-screen">
          <div className="watch-time">
            {now.toLocaleTimeString('en-US', {
              hour: '2-digit',
              minute: '2-digit',
              hour12: false,
            })}
          </div>
          <div className="watch-date">
            {now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
          </div>

          <div className="watch-rings">
            <Ring
              value={t.steps}
              max={data.step_goal}
              size={58}
              stroke={7}
              color="#38bdf8"
            >
              <span className="watch-ring-label">{Math.round(pct(t.steps, data.step_goal) * 100)}%</span>
            </Ring>
            <Ring
              value={t.calories_in}
              max={data.target_calories}
              size={58}
              stroke={7}
              color="#fbbf24"
            >
              <span className="watch-ring-label">{Math.round(pct(t.calories_in, data.target_calories) * 100)}%</span>
            </Ring>
            <Ring
              value={t.water_ml}
              max={data.water_goal_ml}
              size={58}
              stroke={7}
              color="#a78bfa"
            >
              <span className="watch-ring-label">{Math.round(pct(t.water_ml, data.water_goal_ml) * 100)}%</span>
            </Ring>
          </div>

          <div className="watch-hr">
            <HeartPulse size={13} />
            {data.heart_rate ? `${Math.round(data.heart_rate)} bpm` : '— bpm'}
          </div>
        </div>
      </div>

      <div className="watch-legend">
        <span><i className="dot dot-blue" /> steps</span>
        <span><i className="dot dot-yellow" /> calories</span>
        <span><i className="dot dot-purple" /> water</span>
      </div>
    </div>
  )
}
