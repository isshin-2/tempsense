@echo off
netsh advfirewall firewall delete rule name="TEMPSENSE Web UI & API (3001)" >nul 2>&1
netsh advfirewall firewall delete rule name="TEMPSENSE Sensor Receiver (1024)" >nul 2>&1
netsh advfirewall firewall delete rule name="TEMPSENSE Frontend Dev (5173)" >nul 2>&1
exit /b 0
