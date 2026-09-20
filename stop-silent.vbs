Set WshShell = CreateObject("WScript.Shell")
WshShell.Run "cmd /c ""for /f ""tokens=5"" %a in ('netstat -aon ^| findstr "":3001"" ^| findstr ""LISTENING""') do taskkill /F /PID %a""", 0, True
WshShell.Run "cmd /c ""for /f ""tokens=5"" %a in ('netstat -aon ^| findstr "":5173"" ^| findstr ""LISTENING""') do taskkill /F /PID %a""", 0, True
WshShell.Run "powershell -NoProfile -Command ""Get-Process -Name node -ErrorAction SilentlyContinue | Where-Object { `$_.Path -like '*node*' } | Stop-Process -Force -ErrorAction SilentlyContinue""", 0, True
