@echo off
title Mega Pointer host
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js is not installed. Get the LTS from https://nodejs.org & pause & exit /b)
echo If Windows Firewall asks, click "Allow access" (Private networks).
node serve.js 8080
pause
