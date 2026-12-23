# Start script for XAI-IDS demo
# This script starts the backend (FastAPI) and frontend (Vite) servers

Write-Host "Starting XAI-IDS Demo..." -ForegroundColor Green

# Check if backend venv exists
if (-not (Test-Path "$PSScriptRoot\backend\.venv")) {
    Write-Error "Backend virtual environment not found. Please run setup first."
    exit 1
}

# Start backend in background
Write-Host "Starting backend server on port 8000..." -ForegroundColor Cyan
$backendProcess = Start-Process -FilePath "$PSScriptRoot\backend\.venv\Scripts\python.exe" -ArgumentList "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000" -WorkingDirectory "$PSScriptRoot\backend" -PassThru -WindowStyle Hidden

# Wait for backend to start
Start-Sleep -Seconds 3

# Check if backend is running
try {
    $response = Invoke-WebRequest -Uri "http://localhost:8000/health" -UseBasicParsing -TimeoutSec 5
    if ($response.StatusCode -eq 200) {
        Write-Host "Backend started successfully!" -ForegroundColor Green
    } else {
        Write-Error "Backend failed to start"
        Stop-Process -Id $backendProcess.Id -Force
        exit 1
    }
} catch {
    Write-Error "Backend health check failed: $_"
    Stop-Process -Id $backendProcess.Id -Force
    exit 1
}

# Start frontend
Write-Host "Starting frontend server..." -ForegroundColor Cyan
Write-Host "Frontend will open at http://localhost:5173" -ForegroundColor Yellow
Write-Host "Press Ctrl+C to stop both servers" -ForegroundColor Yellow

Set-Location $PSScriptRoot\frontend
try {
    npm run dev
} finally {
    # Stop backend when frontend is stopped
    Write-Host "Stopping backend..." -ForegroundColor Yellow
    Stop-Process -Id $backendProcess.Id -Force -ErrorAction SilentlyContinue
    Write-Host "Servers stopped." -ForegroundColor Green
}
