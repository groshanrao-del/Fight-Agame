$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

Write-Host 'Building Colyseus multiplayer server...' -ForegroundColor Cyan
npm run server:build

Write-Host 'Starting Colyseus multiplayer server on :2567...' -ForegroundColor Cyan
Start-Process powershell -ArgumentList '-NoExit', '-Command', "Set-Location '$PSScriptRoot'; npm run server:start"

Start-Sleep -Seconds 2

Write-Host 'Starting Vite frontend on :5173...' -ForegroundColor Cyan
Start-Process powershell -ArgumentList '-NoExit', '-Command', "Set-Location '$PSScriptRoot'; npm run dev"

Start-Sleep -Seconds 3
Start-Process 'http://127.0.0.1:5173'

Write-Host ''
Write-Host 'BATTLE ROYALE is running locally:' -ForegroundColor Green
Write-Host '  Frontend : http://127.0.0.1:5173  (also http://localhost:5173)'
Write-Host '  Server   : http://127.0.0.1:2567/health'
