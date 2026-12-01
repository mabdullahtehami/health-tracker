import { useEffect, useRef, useState } from 'react'
import { Footprints, Radio, ShieldAlert, Smartphone, Square } from 'lucide-react'
import {
  getState,
  isSupported,
  resumeIfEnabled,
  start,
  stop,
} from '../pedometer.js'

/* Live motion-sensor tracker: shows whether the phone's accelerometer is
   counting steps, and lets the user turn it on/off. Mounted on Dashboard
   and Steps — one shared module, so state stays consistent across pages. */
export default function SensorTracker({ compact = false, onChanged }) {
  const [state, setState] = useState(getState())
  const [busy, setBusy] = useState(false)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    const update = (s) => {
      if (!mounted.current) return
      setState(s)
      if (onChanged) onChanged(s)
    }
    // silently resume if the user had it on before
    resumeIfEnabled(update)
    return () => {
      mounted.current = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function toggle() {
    setBusy(true)
    try {
      if (state.running) stop()
      else await start(setState)
    } finally {
      if (mounted.current) setBusy(false)
    }
  }

  if (!isSupported()) {
    return (
      <div className="sensor-tracker off">
        <span className="sensor-dot" />
        <div className="grow">
          <b>Motion tracking unavailable</b>
          <p className="text-muted">
            Open FitPulse on a phone (Chrome / Safari) to count steps
            automatically.
          </p>
        </div>
        <Smartphone size={18} />
      </div>
    )
  }

  if (state.permission === 'denied') {
    return (
      <div className="sensor-tracker off">
        <span className="sensor-dot" style={{ background: 'var(--red, #e5484d)' }} />
        <div className="grow">
          <b>Sensor permission denied</b>
          <p className="text-muted">
            Allow motion &amp; fitness access in your browser settings, then
            reload.
          </p>
        </div>
        <ShieldAlert size={18} />
      </div>
    )
  }

  if (state.running) {
    return (
      <div className="sensor-tracker on">
        <span className="sensor-dot live" />
        <div className="grow">
          <b>
            <Radio size={14} style={{ verticalAlign: -2 }} /> Auto-tracking on
          </b>
          <p className="text-muted">
            {state.total.toLocaleString()} steps today ·{' '}
            {state.session - state.synced > 0
              ? `${state.session - state.synced} waiting to sync`
              : 'all synced'}
          </p>
        </div>
        <button className="btn small secondary" onClick={toggle} disabled={busy}>
          <Square size={13} /> Stop
        </button>
      </div>
    )
  }

  return (
    <div className="sensor-tracker" onClick={toggle} role="button" tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && toggle()}>
      <span className="sensor-dot" />
      <div className="grow">
        <b>
          <Footprints size={14} style={{ verticalAlign: -2 }} /> Automatic step
          tracking
        </b>
        <p className="text-muted">
          {compact
            ? 'Use your phone’s motion sensor — no manual entry.'
            : 'Turn on your phone’s motion sensor and steps count themselves while you walk. No typing needed.'}
        </p>
      </div>
      <button className="btn small" onClick={toggle} disabled={busy}>
        {busy ? 'Starting…' : 'Start'}
      </button>
    </div>
  )
}
