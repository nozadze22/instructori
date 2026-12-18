# Sync CHAT_INTERNAL_SECRET between backend and chat on Fly (run manually after editing backend\.env).
# Does NOT touch DATABASE_URL, JWT, or other prod-only values unless you pass -IncludeJwt.
#
# Usage (from repo root):
#   .\scripts\sync-fly-chat-secrets.ps1
#   .\scripts\sync-fly-chat-secrets.ps1 -IncludeJwt   # only if prod JWT must match local chat/.env

param(
  [switch] $IncludeJwt,
  [string] $ChatAppName = "simdrive-pro-chat",
  [string] $ApiAppName = "simdrive-pro-api",
  [string] $ChatPublicUrl = "https://simdrive-pro-chat.fly.dev",
  [string] $ApiPublicUrl = "https://simdrive-pro-api.fly.dev"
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

$backendEnv = Join-Path $repoRoot "backend\.env"
$chatEnv = Join-Path $repoRoot "chat\.env"
if (-not (Test-Path $backendEnv)) { throw "backend\.env not found at $backendEnv" }

$chatSecret = Read-DotEnvValue $backendEnv "CHAT_INTERNAL_SECRET"
$cors =
  "https://www.instructorebi.com,https://instructorebi.com,https://instructori.vercel.app"

Write-Host "Fly: $ChatAppName — MAIN_API_URL, CHAT_INTERNAL_SECRET, CORS_ORIGIN"
$chatArgs = @(
  "secrets", "set", "-a", $ChatAppName,
  "MAIN_API_URL=$ApiPublicUrl",
  "CHAT_INTERNAL_SECRET=$chatSecret",
  "CORS_ORIGIN=$cors"
)
if ($IncludeJwt) {
  if (-not (Test-Path $chatEnv)) { throw "chat\.env required for -IncludeJwt" }
  $jwtSecret = Read-DotEnvValue $backendEnv "JWT_SECRET"
  $jwtChatSecret = Read-DotEnvValue $chatEnv "JWT_CHAT_SECRET"
  $chatArgs += "JWT_SECRET=$jwtSecret", "JWT_CHAT_SECRET=$jwtChatSecret"
}
& $fly.Source @chatArgs

Write-Host "Fly: $ApiAppName — CHAT_INTERNAL_SECRET, CHAT_SERVICE_URL, CORS_ORIGIN"
& $fly.Source secrets set -a $ApiAppName `
  "CHAT_INTERNAL_SECRET=$chatSecret" `
  "CHAT_SERVICE_URL=$ChatPublicUrl" `
  "CORS_ORIGIN=$cors"

Write-Host "OK. Machines will restart. Test: https://www.instructorebi.com/api/chat/conversations (401 if logged out, not 503)."