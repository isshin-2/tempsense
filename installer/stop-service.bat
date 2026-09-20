@echo off
echo ======================================================================
echo       Stopping TEMPSENSE Cold Chain Monitoring Services...
echo ======================================================================
echo.

:: Stop supervisor loop running server.js
powershell -NoProfile -Command "Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like '*node server.js*' -or $_.CommandLine -like '*tempsense\backend*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }"

:: Kill process listening on port 3001
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":3001" ^| findstr "LISTENING"') do (
    taskkill /F /PID %%a >nul 2>&1
)

echo TEMPSENSE services stopped successfully.
timeout /t 2 >nul
