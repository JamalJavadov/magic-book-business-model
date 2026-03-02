$ErrorActionPreference = "Stop"

$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
Set-Location $RepoRoot

function Ensure-EnvFile {
    param (
        [string]$ExamplePath,
        [string]$TargetPath
    )

    if (-not (Test-Path $TargetPath)) {
        Copy-Item -Path $ExamplePath -Destination $TargetPath
        Write-Host "[dev] Created $TargetPath from $ExamplePath"
    }
}

function Import-DotEnv {
    param (
        [string]$Path
    )

    foreach ($rawLine in Get-Content -Path $Path) {
        $line = $rawLine.Trim()
        if ([string]::IsNullOrWhiteSpace($line) -or $line.StartsWith("#")) {
            continue
        }

        $parts = $line.Split("=", 2)
        if ($parts.Count -ne 2) {
            continue
        }

        $name = $parts[0].Trim()
        $value = $parts[1].Trim()
        [Environment]::SetEnvironmentVariable($name, $value, "Process")
    }
}

Ensure-EnvFile -ExamplePath (Join-Path $RepoRoot ".env.example") -TargetPath (Join-Path $RepoRoot ".env")
Ensure-EnvFile -ExamplePath (Join-Path $RepoRoot "frontend/.env.example") -TargetPath (Join-Path $RepoRoot "frontend/.env")

Import-DotEnv -Path (Join-Path $RepoRoot ".env")

if (-not $env:SERVER_PORT) {
    $env:SERVER_PORT = "8097"
}
if (-not $env:FRONTEND_PORT) {
    $env:FRONTEND_PORT = "5177"
}
if (-not $env:CORS_ALLOWED_ORIGINS) {
    $env:CORS_ALLOWED_ORIGINS = "http://localhost:$($env:FRONTEND_PORT),http://127.0.0.1:$($env:FRONTEND_PORT)"
}

if (-not (Test-Path (Join-Path $RepoRoot "frontend/node_modules"))) {
    Write-Host "[dev] frontend/node_modules missing. Installing frontend dependencies..."
    Push-Location (Join-Path $RepoRoot "frontend")
    npm install
    Pop-Location
}

if (-not (Test-Path (Join-Path $RepoRoot "backend/target"))) {
    Write-Host "[dev] backend/target missing. Running Maven package (skip tests)..."
    Push-Location (Join-Path $RepoRoot "backend")
    mvn -q -DskipTests package
    Pop-Location
}

Write-Host "[dev] Starting services..."
Write-Host "[dev] Backend URL:  http://localhost:$($env:SERVER_PORT)"
Write-Host "[dev] Frontend URL: http://localhost:$($env:FRONTEND_PORT)"

$backendProc = Start-Process -FilePath "mvn.cmd" -ArgumentList "spring-boot:run" -WorkingDirectory (Join-Path $RepoRoot "backend") -NoNewWindow -PassThru
$frontendProc = Start-Process -FilePath "npm.cmd" -ArgumentList "run", "dev", "--", "--port", $env:FRONTEND_PORT, "--strictPort" -WorkingDirectory (Join-Path $RepoRoot "frontend") -NoNewWindow -PassThru

$exitCode = 0
try {
    while ($true) {
        Start-Sleep -Seconds 1

        $backendProc.Refresh()
        $frontendProc.Refresh()

        if ($backendProc.HasExited) {
            $exitCode = $backendProc.ExitCode
            Write-Host "[dev] Backend process exited."
            break
        }

        if ($frontendProc.HasExited) {
            $exitCode = $frontendProc.ExitCode
            Write-Host "[dev] Frontend process exited."
            break
        }
    }
}
finally {
    Write-Host "`n[dev] Stopping services..."

    if ($backendProc -and -not $backendProc.HasExited) {
        Stop-Process -Id $backendProc.Id -Force
    }

    if ($frontendProc -and -not $frontendProc.HasExited) {
        Stop-Process -Id $frontendProc.Id -Force
    }
}

exit $exitCode
