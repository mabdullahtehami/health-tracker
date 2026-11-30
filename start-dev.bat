@echo off
title FitPulse - dev mode...
echo Starting FitPulse in DEV mode (hot reload)...
start "FitPulse API (Python)" cmd /k "cd backend && python -m uvicorn main:app --reload --port 8000"
timeout /t 2 >nul
start "FitPulse App (React dev server)" cmd /k "npm run dev"
echo.
echo Dev UI:  http://localhost:5173  ^<- open this (API is proxied to :8000)
echo API:     http://localhost:8000
timeout /t 5
