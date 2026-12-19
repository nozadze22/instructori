# Copy theory tickets/questions from dev Neon → production Neon (no Fly deploy).
# Requires theory\.env: DATABASE_URL (dev), PRODUCTION_DATABASE_URL (prod)

$ErrorActionPreference = "Stop"
$repoRoot = Split-Path $PSScriptRoot -Parent
$theoryDir = Join-Path $repoRoot "theory"
$theoryEnv = Join-Path $theoryDir ".env"

function Read-DotEnvValue([string]$path, [string]$name) {
  foreach ($line in Get-Content $path) {
    if ($line -match '^\s*#') { continue }
    if ($line -match "^\s*$name\s*=\s*""([^""]*)""\s*$") { return $matches[1] }
    if ($line -match "^\s*$name\s*=\s*([^\s#]+)\s*$") { return $matches[1] }
  }
  return $null
}

if (-not (Test-Path $theoryEnv)) { throw "Missing theory\.env" }

$devUrl = Read-DotEnvValue $theoryEnv "DATABASE_URL"
$prodUrl = Read-DotEnvValue $theoryEnv "PRODUCTION_DATABASE_URL"
if (-not $prodUrl) {
  $prodUrl = Read-DotEnvValue $theoryEnv "PORD_DATABASE_URL"
}
if (-not $devUrl) { throw "DATABASE_URL (dev) missing in theory\.env" }
if (-not $prodUrl) { throw "PRODUCTION_DATABASE_URL missing in theory\.env" }

$directProd = Read-DotEnvValue $theoryEnv "DIRECT_DATABASE_URL"
if (-not $directProd -and $prodUrl -match '-pooler') {
  $directProd = $prodUrl -replace '-pooler', ''
}

Write-Host "1/3 prisma migrate deploy on production schema..."
Push-Location $theoryDir
$env:DATABASE_URL = $prodUrl
if ($directProd) { $env:DIRECT_DATABASE_URL = $directProd }
pnpm exec prisma migrate deploy
if ($LASTEXITCODE -ne 0) { Pop-Location; exit $LASTEXITCODE }

Write-Host "2/3 dry-run copy dev -> prod..."
$env:DATABASE_URL = $devUrl
$env:PRODUCTION_DATABASE_URL = $prodUrl
Remove-Item Env:TARGET_DATABASE_URL -ErrorAction SilentlyContinue
node scripts/copy-theory-bank-dev-to-prod.mjs --dry-run
if ($LASTEXITCODE -ne 0) { Pop-Location; exit $LASTEXITCODE }

Write-Host "3/3 copy dev -> prod (--confirm --resume)..."
node scripts/copy-theory-bank-dev-to-prod.mjs --confirm --resume
if ($LASTEXITCODE -ne 0) { Pop-Location; exit $LASTEXITCODE }

Write-Host "QA on production..."
$env:DATABASE_URL = $prodUrl
node scripts/qa-import-check.mjs
Pop-Location