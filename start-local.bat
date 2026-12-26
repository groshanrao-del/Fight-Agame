@echo off
title BATTLE ROYALE - Local Launcher
cd /d "%~dp0"

echo Building Colyseus multiplayer server...
call npm run server:build
if errorlevel 1 (
  echo Server build failed.
  pause
  exit /b 1
)

echo Starting Colyseus multiplayer server on http://127.0.0.1:2567 ...
start "BATTLE ROYALE Server (:2567)" cmd /k "npm run server:start"

timeout /t 2 /nobreak >nul

echo Starting Vite frontend on http://127.0.0.1:5173 ...
start "BATTLE ROYALE Client (:5173)" cmd /k "npm run dev"

timeout /t 3 /nobreak >nul
start http://127.0.0.1:5173
echo.
echo Both servers started!
echo   Frontend : http://127.0.0.1:5173  (or http://localhost:5173)
echo   Server   : http://127.0.0.1:2567/health
