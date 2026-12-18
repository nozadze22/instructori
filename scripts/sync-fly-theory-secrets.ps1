# Sync theory Fly secrets from local theory\.env + backend JWT (run manually).
# Usage: .\scripts\sync-fly-theory-secrets.ps1
#        .\scripts\sync-fly-theory-secrets.ps1 -AppName my-theory-app

param(
  [string] $AppName = "simdrive-pro-theory"
)

$ErrorActionPreference = "Stop"
$repoRoot = Split-Path $PSScriptRoot -Parent

$fly = Get-Command flyctl -ErrorAction SilentlyContinue
if (-not $fly) {
  $wingetFly = "$env:LOCALAPPDATA\Microsoft\WinGet\Packages\Fly-io.flyctl_Microsoft.Winget.Source_8wekyb3d8bbwe\flyctl.exe"
  if (Test-Path $wingetFly) { $fly = @{ Source = $wingetFly } }
  else { throw "flyctl not found. Install: winget install Fly-io.flyctl" }
}

function Read-DotEnvValue([string]$path, [string]$name) {
  foreach ($line in Get-Content $path) {
    if ($line -match '^\s*#') { continue }
    if ($line -match "^\s*$name\s*=\s*""([^""]*)""\s*$") { return $matches[1] }
    if ($line -match "^\s*$name\s*=\s*([^\s#]+)\s*$") { return $matches[1] }
  }
  throw "Missing $name in $path"
}

$theoryEnv = Join-Path $repoRoot "theory\.env"
$backendEnv = Join-Path $repoRoot "backend\.env"
if (-not (Test-Path $theoryEnv)) { throw "theory\.env not found" }
if (-not (Test-Path $backendEnv)) { throw "backend\.env not found (JWT_SECRET)" }

$dbUrl = Read-DotEnvValue $theoryEnv "DATABASE_URL"
$directUrl = $null
try { $directUrl = Read-DotEnvValue $theoryEnv "DIRECT_DATABASE_URL" } catch { }
$jwt = Read-DotEnvValue $backendEnv "JWT_SECRET"
$cors =
  "https://www.instructorebi.com,https://instructorebi.com,https://instructori.vercel.app,https://simdrive-pro-web.fly.dev,http://localhost:3001"

$args = @(
  "secrets", "set", "-a", $AppName,
  "DATABASE_URL=$dbUrl",
  "JWT_SECRET=$jwt",
  "CORS_ORIGIN=$cors"
)
if ($directUrl) {
  $args += "DIRECT_DATABASE_URL=$directUrl"
}

Write-Host "Fly: $AppName — DATABASE_URL, JWT_SECRET, CORS_ORIGIN$(if ($directUrl) { ', DIRECT_DATABASE_URL' })"
& $fly.Source @args