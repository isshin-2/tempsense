@echo off
:: Self-elevate to Administrator
net session >nul 2>&1
if %errorlevel% neq 0 (
    echo Requesting Administrator privileges...
    powershell -NoProfile -Command "Start-Process '%~dpnx0' -Verb RunAs"
    exit /b
)

echo ======================================================================
echo           TEMPSENSE Cold Chain - Windows Firewall Setup
echo ======================================================================
echo.
echo Configuring inbound firewall rules for all network profiles...
echo.
echo [1/3] Opening Port 5173 (TCP) - Web Dashboard (Frontend)...
netsh advfirewall firewall delete rule name="TEMPSENSE Web UI (5173)" >nul 2>&1
netsh advfirewall firewall add rule name="TEMPSENSE Web UI (5173)" dir=in action=allow protocol=TCP localport=5173 profile=any

echo [2/3] Opening Port 3001 (TCP) - Backend API & WebSocket...
netsh advfirewall firewall delete rule name="TEMPSENSE Backend API (3001)" >nul 2>&1
netsh advfirewall firewall add rule name="TEMPSENSE Backend API (3001)" dir=in action=allow protocol=TCP localport=3001 profile=any

echo [3/3] Opening Port 1024 (TCP) - IoT Sensor Telemetry Receiver...
netsh advfirewall firewall delete rule name="TEMPSENSE Sensor Receiver (1024)" >nul 2>&1
netsh advfirewall firewall add rule name="TEMPSENSE Sensor Receiver (1024)" dir=in action=allow protocol=TCP localport=1024 profile=any

echo.
echo ======================================================================
echo   Firewall ports successfully opened for Domain, Private, and Public!
echo   Other computers on your network can now connect to:
echo   http://<your-server-ip>:5173 or http://<your-server-ip>:3001
echo ======================================================================
echo.
pause