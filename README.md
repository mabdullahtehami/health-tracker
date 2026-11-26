# FitPulse — Health Tracker & Diet Planner

A clean, advanced health web app: **React (Vite) frontend** + **Python (FastAPI) backend**,
with smooth Google-Health-style animations.

## Features

- **Dashboard** — greeting hero with animated calorie ring, count-up stats, **Health Score (0–100)**,
  **smartwatch-style widget** (live time + activity rings + heart rate), water tracker,
  7-day calories & steps charts, today's targets
- **Diet Planner** — smart meal plan generator (lose / maintain / gain), 50+ food library
  search, daily food log with protein / carbs / fat macros
- **Workouts** — 19 pre-built sessions (Cardio, Strength, HIIT, Yoga, Flexibility),
  category filters, one-tap logging
- **Steps & Walk** — step logging, distance & calories, weekly chart, goal setting
- **Sleep** — night logging with quality rating, 14-night chart, **Readiness / recovery score**
- **Daily Routine** — habit checklist with streaks, daily progress ring,
  **guided breathing exercise** (mindful minute)
- **Vitals** — heart rate, blood pressure, blood sugar, oxygen with trend charts
  and **HR zone analysis** (warm-up / fat burn / cardio / peak)
- **Progress** — BMI / BMR / TDEE calculator, calorie & macro targets, weight trend chart
- **Settings** — profile & goals, JSON backup export, full data reset

## Install as an app (PWA)

Open the site on a phone → browser menu → **“Add to Home Screen”** — FitPulse installs
with its own icon and runs full-screen (manifest + service worker included).

## Project structure

```
health-tracker/
├── src/                     # React app (Vite)
│   ├── components/          # Layout, Ring, CountUp, Toast, cards
│   └── pages/               # Dashboard, Diet, Workouts, Steps, Sleep,
│                            # Routine, Vitals, Progress, Profile
├── backend/                 # Python API
│   ├── main.py              # FastAPI routes (30+ endpoints)
│   ├── services.py          # health math + meal planner
│   ├── data.py              # food & workout libraries
│   ├── store.py             # JSON file database
│   └── requirements.txt
├── start.bat                # Windows: start both servers
├── index.html
└── vite.config.js
```

## Run it locally

**Option 1 — double-click `start.bat` (Windows).**

**Option 2 — manually:**

```bash
# Terminal 1 — backend (http://localhost:8000)
cd backend
pip install -r requirements.txt
uvicorn main:app --reload

# Terminal 2 — frontend (http://localhost:5173)
npm install
npm run dev
```

## Tech

| Layer    | Stack                                                            |
| -------- | ---------------------------------------------------------------- |
| Frontend | React 19, Vite, React Router, Recharts, Lucide, custom animations |
| Backend  | Python 3, FastAPI, Pydantic, JSON-file storage                     |

Data lives in `backend/data/db.json` — no database setup needed.
