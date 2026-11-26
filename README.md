# FitPulse — Health Tracker & Diet Planner

A clean, simple web app for everyday fitness: **React (Vite) frontend** + **Python (FastAPI) backend**.

## Features

- **Dashboard** — calories, steps, water, weight at a glance with 7-day charts
- **Diet Planner** — AI-style meal plan generator (lose / maintain / gain), food library search, daily food log with macros
- **Workouts** — 19 pre-built sessions (Cardio, Strength, HIIT, Yoga, Flexibility) with one-tap logging
- **Steps & Walk** — step logging, distance & calories, weekly chart, goal setting
- **Progress** — BMI / BMR / TDEE calculator, calorie & macro targets, weight trend chart

## Project structure

```
health-tracker/
├── src/                 # React app (Vite)
│   ├── pages/           # Dashboard, Diet, Workouts, Steps, Progress
│   └── components/      # Layout, cards, progress bars
├── backend/             # Python API
│   ├── main.py          # FastAPI routes
│   ├── services.py      # health math + meal planner
│   ├── data.py          # food & workout libraries
│   └── store.py         # JSON file database
└── index.html
```

## Run it locally

**1. Backend (Python):**

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload
# API → http://localhost:8000
```

**2. Frontend (React):**

```bash
npm install
npm run dev
# App → http://localhost:5173
```

## Tech

| Layer    | Stack                            |
| -------- | -------------------------------- |
| Frontend | React 19, Vite, React Router, Recharts, Lucide icons |
| Backend  | Python 3, FastAPI, Pydantic, JSON-file storage        |

Data is stored in `backend/data/db.json` (no database setup needed).
