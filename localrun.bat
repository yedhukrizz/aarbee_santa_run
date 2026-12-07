@echo off
setlocal
cd /d "%~dp0"

echo Starting local server without Node.js or npm...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\localserver.ps1"
if errorlevel 1 (
  echo.
  echo [ERROR] Failed to start local server.
  pause
  exit /b 1
)
