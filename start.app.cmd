@echo off
setlocal
cd /d "%~dp0"

echo Starting HealthInsight (frontend + backend)...
echo.

if not exist node_modules (
  echo Installing dependencies...
  npm install
)

npm run start:app

