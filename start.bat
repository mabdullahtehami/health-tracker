@echo off
title FitPulse - starting...
echo Starting FitPulse (monolith - ONE server for the whole app)...

REM build the frontend only when there is no build yet
if not exist dist (
  echo Building frontend ^> dist ...
  call npm run build
)

start "FitPulse - single server (API + UI)" cmd /k "cd backend && python -m uvicorn main:app --port 8000"
timeout /t 4 >nul
start "" http://localhost:8000
echo.
echo FitPulse: http://localhost:8000  ^<- backend + frontend, one server
echo API docs: http://localhost:8000/docs
timeout /t 5
