$ErrorActionPreference = "Stop"

$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot "..")

& (Join-Path $RepoRoot "scripts/stop.ps1")
& (Join-Path $RepoRoot "scripts/dev.ps1")
