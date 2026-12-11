@echo off
setlocal enabledelayedexpansion
title Hunters Trip - Local Game Server

echo ==================================================
echo          HUNTERS TRIP - HOME LAN SERVER
echo ==================================================
echo.

if exist "%~dp0dist\index.html" (
    cd /d "%~dp0dist"
) else (
    cd /d "%~dp0docs"
)

for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /C:"IPv4 Address"') do (
    set "ip=%%a"
    set "ip=!ip: =!"
    echo  Your son can connect on his PC browser at:
    echo    http://!ip!:8080
)
echo.
echo  On this PC, open:
echo    http://localhost:8080
echo.
echo  Keep this window open while playing. Press Ctrl+C to stop.
echo ==================================================
echo.

where python >nul 2>nul
if %errorlevel%==0 (
    python -m http.server 8080 --bind 0.0.0.0
    goto :eof
)

where py >nul 2>nul
if %errorlevel%==0 (
    py -m http.server 8080 --bind 0.0.0.0
    goto :eof
)

where npx >nul 2>nul
if %errorlevel%==0 (
    npx --yes serve -l 8080 .
    goto :eof
)

echo Could not find Python or Node.js!
echo Good news: you can still just double-click docs\index.html directly in Chrome or Edge!
pause
