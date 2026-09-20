# =====================================================================
# TEMPSENSE Cold Chain Monitoring - Production Service Launcher
# Maxworth Techserv Pvt Ltd
# =====================================================================

$baseDir = Split-Path -Parent $MyInvocation.MyCommand.Path
if (-not $baseDir) { $baseDir = "C:\TEMPSENSE" }

$backendDir = Join-Path $baseDir "backend"
$launcherLog = Join-Path $backendDir "launcher.log"

function Log-Msg([string]$m) {
    $ts = (Get-Date).ToString("yyyy-MM-dd HH:mm:ss")
    Add-Content -Path $launcherLog -Value "[$ts] $m" -Force -ErrorAction SilentlyContinue
}

Log-Msg "================ TEMPSENSE SERVICE STARTUP ================"

# 1. Ensure PostgreSQL is running
try {
    $pg = Get-Service -Name "*postgres*" -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($pg -and $pg.Status -ne 'Running') {
        Start-Service -Name $pg.Name -ErrorAction SilentlyContinue
    }
} catch {}

for ($i = 1; $i -le 15; $i++) {
    $conn = Test-NetConnection -ComputerName "127.0.0.1" -Port 5432 -WarningAction SilentlyContinue
    if ($conn.TcpTestSucceeded) { break }
    Start-Sleep -Seconds 1
}

# 2. Clear stale process on port 3001 and 1024
$portsToCheck = @(3001, 1024)
foreach ($port in $portsToCheck) {
    try {
        $conns = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
        foreach ($c in $conns) {
            if ($c.OwningProcess -and $c.OwningProcess -ne $PID) {
                Stop-Process -Id $c.OwningProcess -Force -ErrorAction SilentlyContinue
            }
        }
    } catch {}
}
Start-Sleep -Seconds 1

# 3. Start Backend
$backendProc = Start-Process -FilePath "node.exe" `
    -ArgumentList "server.js" `
    -WorkingDirectory $backendDir `
    -RedirectStandardOutput (Join-Path $backendDir "server.log") `
    -RedirectStandardError (Join-Path $backendDir "server-error.log") `
    -WindowStyle Hidden `
    -PassThru

Log-Msg "Backend started with PID $($backendProc.Id)."

# 4. Wait until API is healthy
for ($i = 1; $i -le 35; $i++) {
    try {
        $res = Invoke-RestMethod -Uri "http://127.0.0.1:3001/api/auth/status" -TimeoutSec 2 -ErrorAction Stop
        if ($null -ne $res) {
            Log-Msg "Backend API healthy after $i seconds."
            break
        }
    } catch {}
    Start-Sleep -Seconds 1
}

# 5. Open browser
Log-Msg "Opening browser to http://localhost:3001..."
Start-Process "http://localhost:3001"
