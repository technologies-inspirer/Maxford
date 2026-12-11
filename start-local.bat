@echo off
rem Starts Maxford Global locally: database, then API, then the site. Close a window (or Ctrl+C in it) to stop that part.
cd /d "%~dp0"

call :listening 5433
if errorlevel 1 (
  echo Starting the database...
  start "Maxford - Database" cmd /k "cd /d "%~dp0backend" && npm run db:start"
  call :wait 5433 "the database"
) else echo Database is already running.

call :listening 4000
if errorlevel 1 (
  echo Starting the API...
  start "Maxford - API" cmd /k "cd /d "%~dp0backend" && npm run dev"
  call :wait 4000 "the API"
) else echo API is already running.

call :listening 5175
if errorlevel 1 (
  echo Starting the site...
  start "Maxford - Site" cmd /k "cd /d "%~dp0." && npm run dev"
  call :wait 5175 "the site"
) else echo Site is already running.

start "" "http://127.0.0.1:5175/Maxford/app.html"
echo.
echo Maxford Global is running. Keep the Database, API and Site windows open.
timeout /t 5 >nul
exit /b 0

:listening
powershell -NoProfile -Command "if (Get-NetTCPConnection -LocalPort %1 -State Listen -ErrorAction SilentlyContinue) { exit 0 } else { exit 1 }"
exit /b %errorlevel%

:wait
echo Waiting for %~2...
powershell -NoProfile -Command "$end = (Get-Date).AddSeconds(90); while (-not (Get-NetTCPConnection -LocalPort %1 -State Listen -ErrorAction SilentlyContinue)) { if ((Get-Date) -gt $end) { exit 1 }; Start-Sleep -Milliseconds 500 }"
if errorlevel 1 (
  echo %~2 did not start. Look at its window for the error.
  pause
  exit 1
)
exit /b 0
