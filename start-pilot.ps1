$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
if (!(Get-Command docker -ErrorAction SilentlyContinue)) {throw 'Docker Desktop is required for the local server. Start it before running this script.'}
function New-PilotSecret {
 $bytes = New-Object byte[] 32
 $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
 try {$rng.GetBytes($bytes)} finally {$rng.Dispose()}
 return [BitConverter]::ToString($bytes).Replace('-','')
}
if (!(Test-Path .env)) {
 @("ADMIN_KEY=$(New-PilotSecret)", "DB_PASSWORD=$(New-PilotSecret)") | Set-Content .env -Encoding ascii
}
docker compose up --build -d
if ($LASTEXITCODE -ne 0) {throw 'Check docker compose logs and retry.'}
Write-Host 'The operator key is in .env on this laptop. Do not share that file.'
Write-Host 'Visitors: http://localhost:3000/   Report: http://localhost:3000/admin'
