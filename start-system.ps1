# Intelligent API Gateway - Quick Start Script for Windows
# This script starts the entire system using Docker Compose

Write-Host "Starting Intelligent API Gateway System..." -ForegroundColor Green

# Check if Docker is running
try {
    docker version | Out-Null
    Write-Host "✓ Docker is running" -ForegroundColor Green
} catch {
    Write-Host "✗ Docker is not running. Please start Docker Desktop first." -ForegroundColor Red
    exit 1
}

# Check if .env file exists
if (-not (Test-Path ".env")) {
    Write-Host "Creating .env file from template..." -ForegroundColor Yellow
    Copy-Item ".env.example" ".env"
    Write-Host "✓ .env file created. You may want to review and update the configuration." -ForegroundColor Green
}

# Navigate to infra directory and start services
Set-Location "infra"

Write-Host "Building and starting all services..." -ForegroundColor Yellow
Write-Host "This may take several minutes on first run..." -ForegroundColor Yellow

try {
    docker-compose up --build -d
    Write-Host "✓ All services started successfully!" -ForegroundColor Green
    
    Write-Host "`nService URLs:" -ForegroundColor Cyan
    Write-Host "  Frontend:        http://localhost:3000" -ForegroundColor White
    Write-Host "  API Gateway:     http://localhost:8080" -ForegroundColor White
    Write-Host "  User Service:    http://localhost:8081" -ForegroundColor White
    Write-Host "  Product Service: http://localhost:8082" -ForegroundColor White
    Write-Host "  Order Service:   http://localhost:8083" -ForegroundColor White
    Write-Host "  AI Service:      http://localhost:8000" -ForegroundColor White
    
    Write-Host "`nInfrastructure:" -ForegroundColor Cyan
    Write-Host "  Redis:           localhost:6379" -ForegroundColor White
    Write-Host "  Kafka:           localhost:9092" -ForegroundColor White
    Write-Host "  User DB:         localhost:5432" -ForegroundColor White
    Write-Host "  Product DB:      localhost:5433" -ForegroundColor White
    Write-Host "  Order DB:        localhost:5434" -ForegroundColor White
    
    Write-Host "`nTo view logs: docker-compose logs -f" -ForegroundColor Yellow
    Write-Host "To stop system: docker-compose down" -ForegroundColor Yellow
    
} catch {
    Write-Host "✗ Failed to start services. Check Docker Compose logs for details." -ForegroundColor Red
    docker-compose logs --tail=50
    exit 1
}

# Return to original directory
Set-Location ".."