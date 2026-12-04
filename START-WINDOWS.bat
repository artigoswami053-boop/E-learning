@echo off
cd /d "%~dp0"
title Website clone - local server
where node >nul 2>nul
if %errorlevel%==0 (
  node server.js %*
  goto end
)
where python >nul 2>nul
if %errorlevel%==0 (
  python server.py %*
  goto end
)
where py >nul 2>nul
if %errorlevel%==0 (
  py server.py %*
  goto end
)
echo.
echo  Node.js ya Python install nahi mila.
echo  Node.js install karein: https://nodejs.org  (LTS version), phir dobara double-click karein.
:end
pause
