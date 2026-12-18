@echo off
cd /d "%~dp0" || exit /b 1
where node >nul 2>&1 || (echo Node.js is required to start AceLap. & pause & exit /b 1)
node serve.mjs --open
if errorlevel 1 pause
