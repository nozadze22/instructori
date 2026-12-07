# Sync AMQP + Resend secrets to Fly (API publisher + notification consumer).
# Requires: flyctl in PATH, backend/.env with AMQP_URL; optional notification/.env for RESEND_* and FRONTEND_URL.

$ErrorActionPreference = "Stop"
$root = Split-Path $PSScriptRoot -Parent
$backendEnv = Join-Path $root "backend\.env"
$notificationEnv = Join-Path $root "notification\.env"

function Read-DotEnvLine($file, $key) {
  if (-not (Test-Path $file)) { return $null }
  foreach ($line in Get-Content $file) {
    if ($line -match "^\s*#") { continue }
    if ($line -match "^\s*$key\s*=\s*(.+)$") {
      return $matches[1].Trim().Trim('"').Trim("'")
    }
  }
  return $null
}

$fly = Get-Command fly -ErrorAction SilentlyContinue
if (-not $fly) {
  Write-Error "fly CLI not found. Install: https://fly.io/docs/flyctl/install/"
}

$amqp = Read-DotEnvLine $backendEnv "AMQP_URL"
if (-not $amqp) {
  Write-Error "AMQP_URL not found in backend/.env"
}

$frontend =
  Read-DotEnvLine $notificationEnv "FRONTEND_URL"
if (-not $frontend) {
  $frontend = Read-DotEnvLine $backendEnv "FRONTEND_URL"
}
# Fly must never use localhost in user-facing email links.
$frontend = "https://www.instructorebi.com"

$resendKey = Read-DotEnvLine $notificationEnv "RESEND_API_KEY"
$resendFrom = Read-DotEnvLine $notificationEnv "RESEND_FROM"

Write-Host "Fly: simdrive-pro-api — AMQP_URL, FRONTEND_URL"
& $fly.Source secrets set -a simdrive-pro-api `
  "AMQP_URL=$amqp" `
  "FRONTEND_URL=$frontend"

$notificationArgs = @(
  "secrets", "set", "-a", "simdrive-pro-notification",
  "AMQP_URL=$amqp",
  "AMQP_CONSUMER_ENABLED=1",
  "FRONTEND_URL=$frontend"
)
if ($resendKey) { $notificationArgs += "RESEND_API_KEY=$resendKey" }
if ($resendFrom) { $notificationArgs += "RESEND_FROM=$resendFrom" }

Write-Host "Fly: simdrive-pro-notification — AMQP_URL, AMQP_CONSUMER_ENABLED, FRONTEND_URL"
if (-not $resendKey -or -not $resendFrom) {
  Write-Warning "RESEND_API_KEY or RESEND_FROM missing in notification/.env — emails will NOT send until set on Fly."
}
& $fly.Source @notificationArgs

Write-Host ""
Write-Host "Done. Check: curl https://simdrive-pro-notification.fly.dev/"
Write-Host 'Expected: email.ready=true when RESEND is configured and AMQP consumer is on.'