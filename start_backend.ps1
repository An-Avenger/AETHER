# ═══════════════════════════════════════════════════════════════════
# AETHER Backend — One-Click Startup Script
# Run this from the project root: .\start_backend.ps1
# ═══════════════════════════════════════════════════════════════════

Write-Host "Starting AETHER Backend..." -ForegroundColor Cyan

# Load .env file manually to export vars into this session
$envFile = Join-Path $PSScriptRoot "backend\.env"
if (Test-Path $envFile) {
    Get-Content $envFile | ForEach-Object {
        if ($_ -match '^\s*([^#][^=]+)=(.*)$') {
            $key   = $matches[1].Trim()
            $value = $matches[2].Trim()
            [System.Environment]::SetEnvironmentVariable($key, $value, "Process")
            Set-Item -Path "env:$key" -Value $value
            Write-Host "  Loaded: $key" -ForegroundColor DarkGreen
        }
    }
} else {
    Write-Host "  [WARN] No .env file found at $envFile" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "  Physics engine   : ACTIVE" -ForegroundColor Green
Write-Host "  AI assistant     : $(if ($env:GEMINI_API_KEY) { 'ACTIVE (Gemini 2.0 Flash)' } else { 'FALLBACK (no key)' })" -ForegroundColor $(if ($env:GEMINI_API_KEY) { 'Green' } else { 'Yellow' })
Write-Host "  Neural PINN      : ACTIVE (auto-trains if needed)" -ForegroundColor Green
Write-Host "  WebSocket stream : ACTIVE (10 Hz)" -ForegroundColor Green
Write-Host ""
Write-Host "  API docs  -> http://localhost:8000/api/docs" -ForegroundColor Cyan
Write-Host "  Health    -> http://localhost:8000/api/health" -ForegroundColor Cyan
Write-Host ""

Set-Location "$PSScriptRoot\backend"
uvicorn app.main:app --port 8000 --host 0.0.0.0 --log-level info
