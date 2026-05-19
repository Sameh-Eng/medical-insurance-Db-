@echo off
TITLE MedClaim Pro - Integrated System Launcher

echo ======================================================
echo   MedClaim Pro: Clinical Administration System
echo ======================================================
echo.

echo [1/2] Starting Backend API Server (Port 5000)...
start "MedClaim Backend" cmd /k "node server.js"

echo [2/2] Starting Frontend Development Server...
start "MedClaim Frontend" cmd /k "cd frontend && npm run dev"

echo.
echo ======================================================
echo   System is launching in separate windows.
echo   - Backend: http://localhost:5000
echo   - Frontend: http://localhost:5173
echo ======================================================
echo.
echo Press any key to close this launcher...
pause > nul
