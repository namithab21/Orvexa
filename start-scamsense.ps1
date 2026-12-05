# ScamSense AI — Combined Windows Startup Script
$ErrorActionPreference = "Stop"
$RootDir = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "Starting ScamSense AI Backend (http://127.0.0.1:8000)..." -ForegroundColor Cyan
$backendJob = Start-Process -FilePath "$RootDir\backend\.venv\Scripts\python.exe" `
    -ArgumentList "-m uvicorn app.main:app --host 127.0.0.1 --port 8000" `
    -WorkingDirectory "$RootDir\backend" `
    -PassThru

Write-Host "Starting ScamSense AI Frontend (http://localhost:5173)..." -ForegroundColor Green
$frontendJob = Start-Process -FilePath "npm.cmd" `
    -ArgumentList "run dev" `
    -WorkingDirectory "$RootDir\frontend" `
    -PassThru

Write-Host ""
Write-Host "ScamSense AI is running!" -ForegroundColor Green
Write-Host "  Frontend: http://localhost:5173"
Write-Host "  Backend API Docs: http://127.0.0.1:8000/docs"
Write-Host "Press Enter in this window to stop both servers..."
Read-Host | Out-Null

if (!$backendJob.HasExited) { Stop-Process -Id $backendJob.Id -Force }
if (!$frontendJob.HasExited) { Stop-Process -Id $frontendJob.Id -Force }
Write-Host "Stopped ScamSense AI." -ForegroundColor Yellow

