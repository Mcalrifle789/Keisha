@echo off
rem Double-click launcher for Keisha (Windows). Builds on first run if needed.
setlocal
cd /d "%~dp0"

if not exist "node_modules" (
  echo Installing dependencies for first run...
  call npm install || goto :fail
)
if not exist "dist\cli.js" (
  echo Building Keisha...
  call npm run build || goto :fail
)

node "bin\keisha.js" %*
goto :eof

:fail
echo.
echo Keisha failed to start. Make sure Node.js 18+ is installed: https://nodejs.org
pause
