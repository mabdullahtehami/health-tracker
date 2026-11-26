@echo off
title FitPulse - starting...
echo Starting FitPulse (backend + frontend)...
start "FitPulse API (Python)" cmd /k "cd backend && python -m uvicorn main:app --reload"
timeout /t 2 >nul
start "FitPulse App (React)" cmd /k "npm run dev"
echo.
echo Backend: http://localhost:8000
echo Frontend: http://localhost:5173  ^<- open this in your browser
timeout /t 5
