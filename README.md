# FitPulse — Health Tracker & Diet Planner

A clean, advanced health web app built as a **monolith**: React (Vite) frontend +
Python (FastAPI) backend + PostgreSQL — **one server, one process** (see
[ARCHITECTURE.md](ARCHITECTURE.md)).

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
├── src/                          # React app (Vite)
│   ├── components/               # Layout, Ring, CountUp, Toast, cards
│   └── pages/                    # Dashboard, Diet, Workouts, Steps, Sleep,
│                                 # Routine, Vitals, Progress, Profile
├── backend/
│   ├── main.py                   # entry point (uvicorn main:app)
│   ├── .env                      # DATABASE_URL (never commit this)
│   ├── requirements.txt
│   ├── scripts/
│   │   └── migrate_json_to_pg.py # one-time JSON → PostgreSQL migration
│   ├── data/
│   │   └── db.json               # old JSON database (backup only)
│   └── app/                      # FastAPI application
│       ├── main.py               # app factory + router wiring
│       ├── config.py             # settings from .env
│       ├── database.py           # engine, sessions, Base
│       ├── models.py             # SQLAlchemy tables (one class per table)
│       ├── schemas.py            # Pydantic request validation
│       ├── seed.py               # default profile & habits
│       ├── routers/              # HTTP routes — one file per feature
│       │   ├── profile.py        #   profile + daily summary
│       │   ├── meals.py          #   foods, meal log, meal plan
│       │   ├── workouts.py       #   workout library + logs
│       │   ├── activity.py       #   steps, water, weight
│       │   ├── routine.py        #   habits, check-offs, streaks
│       │   ├── sleep.py          #   sleep + readiness
│       │   ├── vitals.py         #   vitals + HR zones
│       │   ├── progress.py       #   BMI/BMR/TDEE calculator
│       │   └── admin.py          #   export, reset, health check
│       ├── services/             # pure health math (no HTTP, no DB)
│       │   ├── calculator.py     #   BMI, BMR, TDEE, macros
│       │   ├── scores.py         #   health score, readiness, HR zones
│       │   ├── activity.py       #   steps → distance & calories
│       │   └── meal_plan.py      #   smart meal plan generator
│       └── library/              # static data (not in the database)
│           ├── foods.py          #   50+ food items
│           └── workouts.py       #   19 workout sessions
├── start.bat                     # production: ONE server for UI + API (:8000)
├── start-dev.bat                 # development: Vite (:5173) + API (:8000)
├── ARCHITECTURE.md               # monolithic design explained
├── index.html
└── vite.config.js
```

## Database (PostgreSQL)

- Connection lives in **`backend/.env`** (`DATABASE_URL`).
- Tables are created automatically on first startup (`create_all`).
- View/edit data with **DBeaver**: host `localhost`, port `5432`,
  database `fitpulse`, user `postgres`.
- One-time data migration from the old JSON file:

```bash
cd backend
python scripts/migrate_json_to_pg.py
```

## Run it locally

**Option 1 — double-click `start.bat` (the monolith).**
Builds the frontend if needed, starts **one server** and opens
`http://localhost:8000` — UI + API together.

**Option 2 — development mode with hot reload:**

```bash
start-dev.bat
# UI:  http://localhost:5173   (Vite, proxies /api to :8000)
# API: http://localhost:8000
```

**Option 3 — manually:**

```bash
# Terminal 1 — backend (http://localhost:8000)
cd backend
pip install -r requirements.txt
python -m uvicorn main:app --reload

# Terminal 2 — frontend dev server (http://localhost:5173)
npm install
npm run dev

# Production build served by the backend:
npm run build
```

## Tech

| Layer    | Stack                                                             |
| -------- | ----------------------------------------------------------------- |
| Frontend | React 19, Vite, React Router, Recharts, Lucide, custom animations  |
| Backend  | Python 3, FastAPI, Pydantic, SQLAlchemy 2                          |
| Database | PostgreSQL 19 (DBeaver for GUI management)                        |
