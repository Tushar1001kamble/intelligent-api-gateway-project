# Simple System Startup Script
# Starts the Intelligent API Gateway system

Write-Host "=== Starting Intelligent API Gateway System ===" -ForegroundColor Cyan

# Check if Docker is available
try {
    $dockerVersion = docker --version
    Write-Host "✓ Docker available: $dockerVersion" -ForegroundColor Green
} catch {
    Write-Host "✗ Docker not found. Please install Docker Desktop." -ForegroundColor Red
    exit 1
}

# Check if .env file exists
if (-not (Test-Path ".env")) {
    Write-Host "✗ .env file not found. Copying from .env.example..." -ForegroundColor Yellow
    Copy-Item ".env.example" ".env"
    Write-Host "✓ .env file created. Please review and update if needed." -ForegroundColor Green
}

# Navigate to infra directory
Write-Host "`nStarting services..." -ForegroundColor Yellow
Set-Location "infra"

# Start infrastructure services first
Write-Host "Starting infrastructure services (Kafka, Redis, Databases)..." -ForegroundColor Yellow
docker compose up -d zookeeper kafka redis user-db product-db order-db

# Wait for infrastructure
Write-Host "Waiting for infrastructure to initialize (30 seconds)..." -ForegroundColor Yellow
Start-Sleep -Seconds 30

# Start application services
Write-Host "Starting application services..." -ForegroundColor Yellow
docker compose up -d user-service product-service order-service ai-service

# Wait for services
Write-Host "Waiting for services to initialize (30 seconds)..." -ForegroundColor Yellow
Start-Sleep -Seconds 30

# Start gateway and frontend
Write-Host "Starting gateway and frontend..." -ForegroundColor Yellow
docker compose up -d gateway frontend

# Return to root directory
Set-Location ".."

# Wait for final initialization
Write-Host "Final initialization (60 seconds)..." -ForegroundColor Yellow
Start-Sleep -Seconds 60

Write-Host "`n=== System Started ===" -ForegroundColor Green
Write-Host "Frontend Dashboard: http://localhost:3000" -ForegroundColor Green
Write-Host "API Gateway: http://localhost:8080" -ForegroundColor Green
Write-Host "AI Service: http://localhost:8000" -ForegroundColor Green

Write-Host "`nTo validate the system, run: .\validate-system.ps1" -ForegroundColor Yellow
Write-Host "To test AI integration, run: .\test-ai-integration.ps1" -ForegroundColor Yellow