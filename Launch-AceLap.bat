@echo off
setlocal
cd /d "%~dp0" || exit /b 1
where node.exe >nul 2>&1 || (echo Node.js is required to start AceLap. & pause & exit /b 1)
node.exe serve.mjs --launch --open --chrome --keep-running %*
if errorlevel 1 (
  echo AceLap could not complete startup. See the error above.
  if /i not "%~1"=="--no-open" pause
  exit /b 1
)
exit /b 0

