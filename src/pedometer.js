/* Automatic step counter — reads the phone's motion sensor (accelerometer)
   through the browser's DeviceMotion API. No manual entry: the user walks,
   the pedometer counts, and the total is synced to the API for the day.

   Why not Google Fit? Google deprecated those APIs for new developers
   (May 2024) and the REST API is being shut down in 2026, so the device's
   own sensor is the reliable, dependency-free route for a web app. */

import { api, today } from './api.js'
import { createDetector } from './stepDetector.js'

const ENABLED_KEY = 'fitpulse_sensor_enabled'
const SYNC_KEY = 'fitpulse_sensor_sync' // { date, session, synced }

let listener = null
let running = false
let permission = 'unknown' // unknown | granted | denied | unsupported
let session = 0 // steps counted since the app opened
let synced = 0 // of `session`, how many the server already has
let serverBase = 0 // sensor steps already stored on the server
let timer = null
let onTick = null // UI callback: ({ total, session, running, permission })

/* The actual step logic lives in stepDetector.js (rhythm-confirmed), so a
   phone merely being handled does not fabricate steps. */
const detector = createDetector((n) => {
  session += n
  saveSync()
  emit()
  if (session - synced >= 25) flush() // batch: fewer API calls
})

function loadSync() {
  try {
    const saved = JSON.parse(localStorage.getItem(SYNC_KEY) || 'null')
    if (saved && saved.date === today()) {
      session = saved.session || 0
      synced = saved.synced || 0
    }
  } catch {
    /* corrupt value — start fresh */
  }
}

function saveSync() {
  localStorage.setItem(
    SYNC_KEY,
    JSON.stringify({ date: today(), session, synced }),
  )
}

export function getState() {
  return {
    running,
    permission,
    supported: isSupported(),
    enabled: localStorage.getItem(ENABLED_KEY) === '1',
    session,
    synced,
    serverBase,
    total: serverBase + session,
  }
}

function emit() {
  if (onTick) onTick(getState())
}

export function isSupported() {
  return typeof window !== 'undefined' && 'DeviceMotionEvent' in window
}

/* iOS requires the permission prompt to be triggered by a user gesture. */
export async function requestPermission() {
  if (!isSupported()) {
    permission = 'unsupported'
    emit()
    return permission
  }
  if (typeof DeviceMotionEvent.requestPermission === 'function') {
    try {
      permission = (await DeviceMotionEvent.requestPermission()) === 'granted'
        ? 'granted'
        : 'denied'
    } catch {
      permission = 'denied'
    }
  } else {
    permission = 'granted' // Android/desktop: no prompt needed
  }
  emit()
  return permission
}

/* Push unsynced steps to the API (delta only, so nothing is double-counted). */
async function flush() {
  const delta = session - synced
  if (delta <= 0) return
  try {
    await api.post('/steps/sensor', { date: today(), steps: delta })
    synced = session
    saveSync()
    emit()
  } catch {
    /* offline / server down — keep the delta and retry on the next flush */
  }
}

function handleMotion(event) {
  const a = event.accelerationIncludingGravity || event.acceleration
  if (!a || a.x == null) return

  const mag = Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z)
  detector.feed(mag, performance.now())
}

export async function start(callback) {
  if (running) return getState()
  onTick = callback || onTick

  if (!isSupported()) {
    permission = 'unsupported'
    emit()
    return getState()
  }
  if (permission !== 'granted') {
    const p = await requestPermission()
    if (p !== 'granted') {
      emit()
      return getState()
    }
  }

  loadSync()
  // steps the server already holds for today (other sessions / earlier runs)
  try {
    const data = await api.get('/steps/sensor')
    serverBase = data.steps || 0
  } catch {
    serverBase = 0
  }

  listener = handleMotion
  detector.reset() // fresh rhythm state for this tracking session
  window.addEventListener('devicemotion', listener)
  window.addEventListener('pagehide', flush)
  document.addEventListener('visibilitychange', onVisibility)
  running = true

  // periodic sync — keeps data safe even if the tab is closed unexpectedly
  timer = setInterval(flush, 30000)

  localStorage.setItem(ENABLED_KEY, '1')
  emit()
  return getState()
}

function onVisibility() {
  if (document.visibilityState === 'hidden') flush()
}

export function stop() {
  if (!running) return getState()
  flush()
  if (listener) window.removeEventListener('devicemotion', listener)
  window.removeEventListener('pagehide', flush)
  document.removeEventListener('visibilitychange', onVisibility)
  clearInterval(timer)
  timer = null
  listener = null
  running = false
  localStorage.setItem(ENABLED_KEY, '0')
  emit()
  return getState()
}

/* App boot: if the user already turned tracking on, resume silently —
   iOS keeps the grant for the origin, so no prompt appears again. */
export async function resumeIfEnabled(callback) {
  if (localStorage.getItem(ENABLED_KEY) !== '1') return null
  if (!isSupported()) return null
  permission = 'granted'
  return start(callback)
}
