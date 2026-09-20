@echo off
:: Open TEMPSENSE ports across Domain, Private, and Public profiles
netsh advfirewall firewall delete rule name="TEMPSENSE Web UI & API (3001)" >nul 2>&1
netsh advfirewall firewall add rule name="TEMPSENSE Web UI & API (3001)" dir=in action=allow protocol=TCP localport=3001 profile=any

netsh advfirewall firewall delete rule name="TEMPSENSE Sensor Receiver (1024)" >nul 2>&1
netsh advfirewall firewall add rule name="TEMPSENSE Sensor Receiver (1024)" dir=in action=allow protocol=TCP localport=1024 profile=any

netsh advfirewall firewall delete rule name="TEMPSENSE Frontend Dev (5173)" >nul 2>&1
netsh advfirewall firewall add rule name="TEMPSENSE Frontend Dev (5173)" dir=in action=allow protocol=TCP localport=5173 profile=any
exit /b 0
