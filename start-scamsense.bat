@echo off
echo Starting ScamSense AI Backend and Frontend in separate windows...
start "ScamSense Backend" cmd /k "cd /d %~dp0backend && .venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000"
start "ScamSense Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"
echo.
echo Frontend: http://localhost:5173
echo API Docs: http://127.0.0.1:8000/docs

