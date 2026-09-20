# =====================================================================
# TEMPSENSE Cold Chain Monitoring - Background Service Launcher
# Maxworth Techserv Pvt Ltd
# =====================================================================

$ProgressPreference = 'SilentlyContinue'

$baseDir = Split-Path -Parent $MyInvocation.MyCommand.Path
if (-not $baseDir) { $baseDir = "C:\Users\Admin\tempsense" }

$backendDir = Join-Path $baseDir "backend"
$launcherLog = Join-Path $backendDir "launcher.log"

function Log-Message([string]$msg) {
    $ts = (Get-Date).ToString("yyyy-MM-dd HH:mm:ss")
    $line = "[$ts] $msg"
    Add-Content -Path $launcherLog -Value $line -Force -ErrorAction SilentlyContinue
}

function Test-PortOpen([string]$hostAddress, [int]$port) {
    try {
        $tcp = New-Object System.Net.Sockets.TcpClient
        $connect = $tcp.BeginConnect($hostAddress, $port, $null, $null)
        $wait = $connect.AsyncWaitHandle.WaitOne(1000, $false)
        if ($wait) {
            $tcp.EndConnect($connect)
            $tcp.Close()
            return $true
        }
        $tcp.Close()
        return $false
    } catch {
        return $false
    }
}

Log-Message "================ TEMPSENSE STARTUP INITIATED ================"

# 1. Wait up to 15 seconds for PostgreSQL (port 5432) to be ready
Log-Message "Verifying PostgreSQL port 5432..."
$pgReady = $false
for ($i = 1; $i -le 15; $i++) {
    if (Test-PortOpen "127.0.0.1" 5432) {
        $pgReady = $true
        Log-Message "PostgreSQL is listening on port 5432 (attempt $i)."
        break
    }
    Start-Sleep -Seconds 1
}
if (-not $pgReady) {
    Log-Message "Warning: PostgreSQL port 5432 not responding after 15s. Continuing anyway..."
}

# 2. Terminate any stale processes holding ports 3001, 5173, or 1024
Log-Message "Clearing stale processes on ports 3001, 5173, 1024..."
$portsToCheck = @(3001, 5173, 1024)
foreach ($port in $portsToCheck) {
    try {
        $conns = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
        foreach ($c in $conns) {
            if ($c.OwningProcess -and $c.OwningProcess -ne $PID) {
                Log-Message "Stopping PID $($c.OwningProcess) on port $port"
                Stop-Process -Id $c.OwningProcess -Force -ErrorAction SilentlyContinue
            }
        }
    } catch {}
}
Start-Sleep -Seconds 1

# 3. Start Unified TEMPSENSE Backend (serves API on 3001, Web UI on 5173, Telemetry on 1024)
Log-Message "Launching unified TEMPSENSE Server..."
$backendCmd = "Set-Location '$backendDir'; while (`$true) { node server.js >> '$backendDir\server.log' 2>&1; Start-Sleep -Seconds 2 }"
$backendProc = Start-Process -FilePath "powershell.exe" `
    -ArgumentList "-WindowStyle Hidden -NoProfile -NoExit -Command `"$backendCmd`"" `
    -WindowStyle Hidden `
    -PassThru

Log-Message "TEMPSENSE supervisor started with PID $($backendProc.Id)."

# 4. Health Check Polling: Wait until Backend API (3001) and Web UI (5173) are responding
Log-Message "Waiting for services to become healthy..."
$backendReady = $false
$uiReady = $false

for ($attempt = 1; $attempt -le 35; $attempt++) {
    # Test Backend API Status on 3001
    if (-not $backendReady) {
        try {
            $apiRes = Invoke-RestMethod -Uri "http://127.0.0.1:3001/api/auth/status" -TimeoutSec 2 -ErrorAction Stop
            if ($null -ne $apiRes) {
                $backendReady = $true
                Log-Message "API Server on port 3001 is HEALTHY (locked = $($apiRes.locked)) after $attempt seconds."
            }
        } catch {}
    }

    # Test Web UI on 5173
    if (-not $uiReady) {
        if (Test-PortOpen "127.0.0.1" 5173) {
            $uiReady = $true
            Log-Message "Web UI on port 5173 is READY after $attempt seconds."
        }
    }

    if ($backendReady -and $uiReady) {
        break
    }

    Start-Sleep -Seconds 1
}

# 5. Open Browser
if ($backendReady -and $uiReady) {
    Log-Message "All services verified healthy! Opening browser to http://10.193.13.127:5173..."
    Start-Process "http://10.193.13.127:5173"
} else {
    Log-Message "Warning: Services took longer than expected to report healthy (Backend=$backendReady, UI=$uiReady). Opening browser now."
    Start-Process "http://10.193.13.127:5173"
}

Log-Message "Startup sequence completed successfully."
