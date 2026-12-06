@echo off
title MGMCEN Digital Notice Board Server
echo ===================================================
echo   MGMCEN Digital Notice Board - WAD Project
echo ===================================================
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not installed on this PC.
    echo Please install Node.js LTS from https://nodejs.org or run:
    echo   winget install OpenJS.NodeJS.LTS
    pause
    exit /b 1
)
if not exist node_modules (
    echo Installing npm dependencies...
    call npm install
)
echo Starting server at http://localhost:3000 ...
start http://localhost:3000
node server.js
pause
