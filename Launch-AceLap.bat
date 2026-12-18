@echo off
cd /d "%~dp0"
where node >nul 2>&1 || (start "" "AceLap-Legacy.html" & exit /b)
node serve.mjs --open
pause
