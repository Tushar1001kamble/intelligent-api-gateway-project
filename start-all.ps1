Write-Host "=== Starting Intelligent API Gateway System ===" -ForegroundColor Cyan

# Check Docker
$dockerCheck = Get-Command docker -ErrorAction SilentlyContinue
if (-not $dockerCheck) {
    Write-Host "Docker not found. Please install Docker Desktop." -ForegroundColor Red
    exit 1
}

Write-Host "Docker found. Starting system..." -ForegroundColor Green

# Navigate to infra directory and start services
Set-Location "infra"

Write-Host "Starting all services..." -ForegroundColor Yellow
docker compose up --build -d

Set-Location ".."

Write-Host "`nWaiting for services to initialize..." -ForegroundColor Yellow
Start-Sleep -Seconds 120

Write-Host "`n=== System Started ===" -ForegroundColor Green
Write-Host "Frontend: http://localhost:3000" -ForegroundColor Green
Write-Host "Gateway: http://localhost:8080" -ForegroundColor Green
Write-Host "AI Service: http://localhost:8000" -ForegroundColor Green