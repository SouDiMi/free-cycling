@echo off
setlocal
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is required. Install it and run this file again.
  pause
  exit /b 1
)
node "%~dp0scripts\serve-preview.mjs" --open %*
if errorlevel 1 pause
