# Réplica local de la CI en PowerShell. No instala nada.
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
node scripts/check-syntax.mjs
node scripts/check-local-only.mjs
node scripts/make-icons.mjs --check
node --test
Write-Output 'CI local: verde'
