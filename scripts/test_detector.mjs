/* Simulated test: does the detector count real walking but ignore a
   seated person jiggling their phone? Run with: node scripts/test_detector.mjs */

import { createDetector } from '../src/stepDetector.js'

const HZ = 50 // devicemotion fires ~30-60 Hz
const DT = 1000 / HZ

function run(samples) {
  let count = 0
  const det = createDetector((n) => (count += n))
  for (const mag of samples) det.feed(mag, samples.t0 ?? 0) // placeholder
  return count
}

/* Feed a stream of {t, mag} points */
function feedStream(points) {
  let count = 0
  const det = createDetector((n) => (count += n))
  for (const p of points) det.feed(p.mag, p.t)
  return count
}

/* Walking: periodic impact every `intervalMs`, decaying sinusoid after each */
function walking(seconds, intervalMs = 520) {
  const points = []
  const impacts = []
  for (let t = 0; t < seconds * 1000; t += intervalMs) impacts.push(t)
  for (let t = 0; t < seconds * 1000; t += DT) {
    let mag = 9.81 + (Math.random() - 0.5) * 0.3 // noise
    for (const it of impacts) {
      const d = t - it
      if (d >= 0 && d < 260) {
        // impact spike then oscillation, like a footfall
        mag += 3.2 * Math.exp(-d / 60) * Math.cos(d / 45)
      }
    }
    points.push({ t, mag })
  }
  return { points, expected: impacts.length }
}

/* Sitting: random, irregular phone movements — no cadence at all */
function sittingJiggle(seconds) {
  const points = []
  const moves = []
  let t = 0
  while (t < seconds * 1000) {
    t += 200 + Math.random() * 2500 // very irregular gaps (0.2 - 2.7 s)
    moves.push(t)
  }
  for (let tt = 0; tt < seconds * 1000; tt += DT) {
    let mag = 9.81 + (Math.random() - 0.5) * 0.3
    for (const m of moves) {
      const d = tt - m
      if (d >= 0 && d < 300) mag += (1.6 + Math.random() * 2.5) * Math.exp(-d / 90)
    }
    points.push({ t: tt, mag })
  }
  return { points, expected: moves.length }
}

/* Sitting with occasional rhythmic bursts (e.g. tapping/scrolling steadily) */
function rhythmicBurst(seconds, intervalMs = 480, burstCount = 3) {
  const points = []
  const impacts = []
  let t = 0
  while (t < seconds * 1000) {
    for (let i = 0; i < burstCount && t < seconds * 1000; i++, t += intervalMs) {
      impacts.push(t)
    }
    t += 4000 + Math.random() * 4000 // long irregular pause between bursts
  }
  for (let tt = 0; tt < seconds * 1000; tt += DT) {
    let mag = 9.81 + (Math.random() - 0.5) * 0.3
    for (const it of impacts) {
      const d = tt - it
      if (d >= 0 && d < 260) mag += 3.0 * Math.exp(-d / 60) * Math.cos(d / 45)
    }
    points.push({ t: tt, mag })
  }
  return { points, expected: impacts.length }
}

const results = []

// 1) normal walking — should count nearly every step
{
  const { points, expected } = walking(30, 520)
  const counted = feedStream(points)
  results.push(['Walking 30s @520ms', expected, counted, counted >= expected * 0.8])
}

// 2) fast walking / jogging
{
  const { points, expected } = walking(30, 400)
  const counted = feedStream(points)
  results.push(['Jogging 30s @400ms', expected, counted, counted >= expected * 0.8])
}

// 3) slow walking
{
  const { points, expected } = walking(30, 680)
  const counted = feedStream(points)
  results.push(['Slow walk 30s @680ms', expected, counted, counted >= expected * 0.8])
}

// 4) sitting, random phone movement — should count ~nothing
{
  const { points, expected } = sittingJiggle(30)
  const counted = feedStream(points)
  results.push(['Sitting + random jiggle 30s', expected, counted, counted <= 3])
}

// 5) sitting with short rhythmic bursts (3 taps) separated by long pauses
{
  const { points, expected } = rhythmicBurst(40, 480, 3)
  const counted = feedStream(points)
  results.push(['Sitting, 3-tap bursts 40s', expected, counted, counted <= 6])
}

let pass = true
console.log('Scenario'.padEnd(36), 'Actual'.padStart(7), 'Counted'.padStart(8), 'Result')
console.log('-'.repeat(66))
for (const [name, expected, counted, ok] of results) {
  if (!ok) pass = false
  console.log(
    name.padEnd(36),
    String(expected).padStart(7),
    String(counted).padStart(8),
    ok ? 'PASS' : 'FAIL',
  )
}
console.log('-'.repeat(66))
console.log(pass ? 'ALL TESTS PASSED' : 'SOME TESTS FAILED')
process.exit(pass ? 0 : 1)
