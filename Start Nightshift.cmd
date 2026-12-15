@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>nul || (echo Node.js 22 or later is required. & pause & exit /b 1)
node.exe server.mjs --open
if errorlevel 1 pause
