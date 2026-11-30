# FitPulse — Monolithic Design (Architecture)

## What "monolithic" means here

FitPulse is **one application, one server, one deployable unit**.

| | Before (split) | Now (monolith) |
|---|---|---|
| Servers | 2 (Vite :5173 + API :8000) | **1 (:8000)** |
| Process | 2 processes to run/deploy | **1 process** |
| Frontend ↔ API | HTTP + CORS, hardcoded `localhost:8000` | **Same origin, relative `/api`** |
| Deploy | two hosts/configs | copy folder → run one command |

Everything — UI, business logic, data access and the database connection —
lives in a single codebase and runs as a single service.

## Layered design (classic n-tier monolith)

```
┌──────────────────────────────────────────────────────────────┐
│  1. PRESENTATION LAYER — React SPA (src/)                    │
│     pages/ + components/ + styles.css   → built into dist/   │
├──────────────────────────────────────────────────────────────┤
│  2. API / CONTROLLER LAYER — app/routers/ (9 files)          │
│     parse HTTP in/out, validate input (app/schemas.py)       │
├──────────────────────────────────────────────────────────────┤
│  3. BUSINESS LOGIC LAYER — app/services/ (4 files)           │
│     health score, readiness, BMI/BMR/TDEE, meal plans        │
│     pure functions — no HTTP, no database                    │
├──────────────────────────────────────────────────────────────┤
│  4. DATA ACCESS LAYER — app/models.py + app/database.py      │
│     SQLAlchemy ORM models, sessions, engine                  │
├──────────────────────────────────────────────────────────────┤
│  5. DATABASE — PostgreSQL 19 (fitpulse)                      │
│     9 tables, viewed/edited with DBeaver                     │
└──────────────────────────────────────────────────────────────┘
```

## Request flow (single origin: http://localhost:8000)

```
Browser
   │
   ├── GET /dashboard-style paths, /, /assets/*  → dist/ (React files)
   │
   └── GET|POST|DELETE /api/*  → app/routers/* (controller)
                                      │
                                      ├── app/services/*  (business math)
                                      │
                                      └── app/models.py   (ORM → PostgreSQL)
```

## File mapping

| Layer | Folder | Responsibility |
|---|---|---|
| Presentation | `src/` | React UI, built by Vite into `dist/` |
| Controller | `backend/app/routers/` | HTTP routes — one file per feature |
| Business | `backend/app/services/` | Health calculations (pure functions) |
| Data access | `backend/app/models.py`, `database.py` | ORM tables & sessions |
| Database | PostgreSQL `fitpulse` | Persistent storage |

## How to run

```bash
start.bat        # production: builds UI if needed, starts ONE server → http://localhost:8000
start-dev.bat    # development: Vite (:5173) + API (:8000) with hot reload
```

- **Production / demo** → single monolith on `http://localhost:8000`
- **Development** → `start-dev.bat` gives hot reload; Vite proxies `/api` to the
  backend so the frontend code is identical in both modes (no hardcoded hosts).

## Design notes

- **Single source of truth**: all data in PostgreSQL; JSON file storage removed.
- **Same-origin API**: frontend calls `/api/...` relatively — works in dev
  (Vite proxy) and in the monolith (FastAPI) without code changes.
- **PWA**: the service worker caches only same-origin requests, which is why the
  app must be served from one origin — the monolith satisfies this.
- **CORS kept open** (`allow_origins=["*"]`) only for local tooling (Swagger UI,
  DBeaver, curl); the app itself never crosses origins.
