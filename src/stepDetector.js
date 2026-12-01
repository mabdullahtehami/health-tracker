/* Step detection from raw accelerometer magnitude — pure logic, no I/O.

   Why a rhythm filter? A single acceleration spike is ambiguous: it could
   be a footfall, or just someone shifting a phone in their hand. Real
   walking is *periodic* (steady cadence, similar impact strength), while
   idle handling is random — so a step only counts when a run of impacts
   arrives at a human cadence with consistent timing AND strength.

   Detection layers:
     1. peak/threshold  — magnitude rises above baseline (impact)
     2. hysteresis      — must settle back down before the next impact
     3. cadence window  — 270–1600 ms between impacts (human walking/running)
     4. rhythm confirm  — N consecutive impacts with low interval & amplitude
                          variation → only then do buffered steps count
     5. pause break     — a gap > MAX_INTERVAL means the walk stopped, so the
                          rhythm must be re-confirmed (stops counting while
                          the user sits and jiggles the phone)
 */

const ALPHA = 0.06 // gravity baseline follow speed (slow: only drifts with movement)
const ARM = 1.3 // m/s² above baseline that registers an impact
const RELEASE = 0.6 // must fall below this to re-arm the detector
const MAX_DYN = 12 // beyond this the phone was swung/dropped — ignore it
const MIN_INTERVAL = 270 // ms — fastest human cadence (~220 spm)
const MAX_INTERVAL = 1600 // ms — a longer gap = the walk paused
const RHYTHM_STEPS = 5 // impacts needed to confirm a walking rhythm
const MAX_INTERVAL_CV = 0.4 // allowed spread in timing (walking is steady)
const MAX_AMP_CV = 0.55 // allowed spread in impact strength

function cv(values) {
  const n = values.length
  if (n < 2) return 0
  const mean = values.reduce((a, b) => a + b, 0) / n
  if (mean <= 0) return 1
  const variance = values.reduce((a, b) => a + (b - mean) ** 2, 0) / n
  return Math.sqrt(variance) / mean
}

/**
 * @param {(count: number) => void} onStep called with confirmed step counts
 * @returns {{feed: (mag: number, now: number) => void, reset: () => void}}
 */
export function createDetector(onStep) {
  let baseline = 9.81
  let armed = true
  let lastImpact = 0
  let gaps = [] // recent intervals between impacts (ms)
  let amps = [] // recent impact strengths (m/s²)
  let pending = 0 // impacts seen but not yet rhythm-confirmed
  let confirmed = false // a steady walk is in progress

  function reset() {
    baseline = 9.81
    armed = true
    lastImpact = 0
    gaps = []
    amps = []
    pending = 0
    confirmed = false
  }

  function register(now, dyn) {
    if (lastImpact === 0) {
      lastImpact = now // first impact — start measuring, don't count
      return
    }
    const gap = now - lastImpact
    if (gap < MIN_INTERVAL) return // double-peak/jitter — keep the real one

    lastImpact = now

    if (gap > MAX_INTERVAL) {
      // the user stopped walking — rhythm must be re-confirmed
      gaps = []
      amps = []
      pending = 0
      confirmed = false
      return
    }

    gaps.push(gap)
    amps.push(dyn)
    if (gaps.length > RHYTHM_STEPS) gaps.shift()
    if (amps.length > RHYTHM_STEPS) amps.shift()

    if (confirmed) {
      onStep(1)
      return
    }

    pending++
    if (gaps.length >= RHYTHM_STEPS) {
      if (cv(gaps) <= MAX_INTERVAL_CV && cv(amps) <= MAX_AMP_CV) {
        confirmed = true
        const buffered = pending
        pending = 0
        onStep(buffered) // flush everything counted so far
      } else {
        // random movement (sitting, gesturing) — start over from the last gap
        gaps = [gaps[gaps.length - 1]]
        amps = [amps[amps.length - 1]]
        pending = 0
      }
    }
  }

  function feed(mag, now) {
    if (!isFinite(mag) || mag > 60) return // corrupt / phone thrown

    baseline += ALPHA * (mag - baseline)
    const dyn = mag - baseline

    if (armed) {
      if (dyn > ARM) {
        armed = false // impact seen — wait for the signal to settle
        if (dyn < MAX_DYN) register(now, dyn)
      }
    } else if (dyn < RELEASE) {
      armed = true
    }
  }

  return { feed, reset }
}
