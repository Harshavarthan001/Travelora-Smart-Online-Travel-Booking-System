@echo off
setlocal

cd /d "%~dp0"

echo Starting Travelora backend and frontend...
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found. Please install Node.js, then run this file again.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo Installing dependencies...
  call npm install
  if errorlevel 1 (
    echo Failed to install dependencies.
    pause
    exit /b 1
  )
)

start "Travelora Server" /D "%~dp0" cmd /k npm start

timeout /t 3 /nobreak >nul
start "" "http://localhost:5000/login.html"

echo Travelora is opening at http://localhost:5000/login.html
echo Keep the Travelora Server window open while using the app.
timeout /t 5 /nobreak >nul
