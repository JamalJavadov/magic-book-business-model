$ErrorActionPreference = "Stop"

$BackendPort = 8097
$FrontendPort = 5177

function Get-PidsByPort {
    param (
        [int]$Port
    )

    $pids = @()

    $hasGetNetTcp = $null -ne (Get-Command Get-NetTCPConnection -ErrorAction SilentlyContinue)
    if ($hasGetNetTcp) {
        try {
            $pids = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction Stop |
                Select-Object -ExpandProperty OwningProcess -Unique
        }
        catch {
            $pids = @()
        }
    }

    if (-not $pids -or $pids.Count -eq 0) {
        try {
            $netstatLines = netstat -ano | findstr ":$Port"
            foreach ($line in $netstatLines) {
                if ($line -match "^\s*TCP\s+\S+:(\d+)\s+\S+\s+LISTENING\s+(\d+)\s*$") {
                    if ([int]$Matches[1] -eq $Port) {
                        $pids += [int]$Matches[2]
                    }
                }
            }
            $pids = $pids | Sort-Object -Unique
        }
        catch {
            $pids = @()
        }
    }

    return $pids
}

function Stop-PortProcess {
    param (
        [string]$Label,
        [int]$Port
    )

    $status = 0
    $pids = Get-PidsByPort -Port $Port

    if (-not $pids -or $pids.Count -eq 0) {
        Write-Host "No process found on port $Port"
        return $status
    }

    foreach ($processId in $pids) {
        Write-Host "Stopping $Label on $Port (PID $processId)"

        try {
            Stop-Process -Id $processId -ErrorAction Stop
        }
        catch {
            if (Get-Process -Id $processId -ErrorAction SilentlyContinue) {
                [Console]::Error.WriteLine("Failed to stop PID $processId on port $Port: $($_.Exception.Message)")
                $status = 1
            }
        }
    }

    Start-Sleep -Seconds 2

    foreach ($processId in $pids) {
        if (Get-Process -Id $processId -ErrorAction SilentlyContinue) {
            Write-Host "Force killing $Label on $Port (PID $processId)"
            try {
                Stop-Process -Id $processId -Force -ErrorAction Stop
            }
            catch {
                if (Get-Process -Id $processId -ErrorAction SilentlyContinue) {
                    [Console]::Error.WriteLine("Failed to force stop PID $processId on port $Port: $($_.Exception.Message)")
                    $status = 1
                }
            }
        }
    }

    return $status
}

$exitCode = 0
if ((Stop-PortProcess -Label "backend" -Port $BackendPort) -ne 0) {
    $exitCode = 1
}

if ((Stop-PortProcess -Label "frontend" -Port $FrontendPort) -ne 0) {
    $exitCode = 1
}

if ($exitCode -ne 0) {
    throw "Failed to stop one or more processes."
}
