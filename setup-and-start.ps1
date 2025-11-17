#!/usr/bin/env pwsh

# =====================================================
# Intelligent API Gateway - Complete Setup and Start
# =====================================================
# This script sets up the database and starts all services

param(
    [switch]$SkipDatabase,
    [switch]$SkipBuild,
    [string]$Mode = "development"  # development, production, demo
)

Write-Host "=== Intelligent API Gateway Setup & Start ===" -ForegroundColor Cyan
Write-Host "Mode: $Mode" -ForegroundColor Yellow

# Function to check if a command exists
function Test-Command {
    param($Command)
    $null = Get-Command $Command -ErrorAction SilentlyContinue
    return $?
}

# Function to wait for service
function Wait-ForService {
    param(
        [string]$Url,
        [string]$ServiceName,
        [int]$MaxAttempts = 30,
        [int]$DelaySeconds = 2
    )
    
    Write-Host "Waiting for $ServiceName to be ready..." -ForegroundColor Yellow
    
    for ($i = 1; $i -le $MaxAttempts; $i++) {
        try {
            $response = Invoke-WebRequest -Uri $Url -Method GET -TimeoutSec 5 -ErrorAction SilentlyContinue
            if ($response.StatusCode -eq 200) {
                Write-Host "✅ $ServiceName is ready!" -ForegroundColor Green
                return $true
            }
        } catch {
            # Service not ready yet
        }
        
        Write-Host "  Attempt $i/$MaxAttempts - $ServiceName not ready yet..." -ForegroundColor Gray
        Start-Sleep -Seconds $DelaySeconds
    }
    
    Write-Host "❌ $ServiceName failed to start within expected time" -ForegroundColor Red
    return $false
}

# Check prerequisites
Write-Host "`n=== Checking Prerequisites ===" -ForegroundColor Cyan

$prerequisites = @()

if (-not (Test-Command "java")) {
    $prerequisites += "Java 17+ (for Spring Boot services)"
}

if (-not (Test-Command "node")) {
    $prerequisites += "Node.js 18+ (for frontend)"
}

if (-not (Test-Command "psql")) {
    $prerequisites += "PostgreSQL client (psql)"
}

if ($prerequisites.Count -gt 0) {
    Write-Host "❌ Missing prerequisites:" -ForegroundColor Red
    $prerequisites | ForEach-Object { Write-Host "  - $_" -ForegroundColor Red }
    Write-Host "`nPlease install the missing prerequisites and try again." -ForegroundColor Yellow
    exit 1
}

Write-Host "✅ All prerequisites found" -ForegroundColor Green

# Setup database
if (-not $SkipDatabase) {
    Write-Host "`n=== Setting Up Database ===" -ForegroundColor Cyan
    
    try {
        & ".\setup-user-database.ps1"
        if ($LASTEXITCODE -ne 0) {
            Write-Host "❌ Database setup failed" -ForegroundColor Red
            exit 1
        }
    } catch {
        Write-Host "❌ Database setup failed: $_" -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "⏭️  Skipping database setup" -ForegroundColor Yellow
}

# Install frontend dependencies
Write-Host "`n=== Installing Frontend Dependencies ===" -ForegroundColor Cyan
Set-Location "frontend"

if (-not $SkipBuild) {
    Write-Host "Installing npm packages..." -ForegroundColor Yellow
    npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ Frontend dependency installation failed" -ForegroundColor Red
        Set-Location ".."
        exit 1
    }
    Write-Host "✅ Frontend dependencies installed" -ForegroundColor Green
} else {
    Write-Host "⏭️  Skipping frontend build" -ForegroundColor Yellow
}

Set-Location ".."

# Start services
Write-Host "`n=== Starting Services ===" -ForegroundColor Cyan

# Start User Service
Write-Host "Starting User Service..." -ForegroundColor Yellow
Set-Location "user-service"
Start-Process -FilePath "cmd" -ArgumentList "/c", "mvnw.cmd spring-boot:run" -WindowStyle Minimized
Set-Location ".."

# Wait a bit for User Service to start
Start-Sleep -Seconds 10

# Start Gateway Service  
Write-Host "Starting Gateway Service..." -ForegroundColor Yellow
Set-Location "gateway"
Start-Process -FilePath "cmd" -ArgumentList "/c", "mvnw.cmd spring-boot:run" -WindowStyle Minimized
Set-Location ".."

# Start AI Service
Write-Host "Starting AI Service..." -ForegroundColor Yellow
Set-Location "ai-service"
Start-Process -FilePath "python" -ArgumentList "app.py" -WindowStyle Minimized
Set-Location ".."

# Start Frontend
Write-Host "Starting Frontend..." -ForegroundColor Yellow
Set-Location "frontend"
Start-Process -FilePath "cmd" -ArgumentList "/c", "npm run dev" -WindowStyle Minimized
Set-Location ".."

# Wait for services to be ready
Write-Host "`n=== Waiting for Services ===" -ForegroundColor Cyan

$services = @(
    @{ Name = "User Service"; Url = "http://localhost:8081/api/users/health" },
    @{ Name = "Gateway Service"; Url = "http://localhost:8080/actuator/health" },
    @{ Name = "AI Service"; Url = "http://localhost:8000/health" },
    @{ Name = "Frontend"; Url = "http://localhost:3000" }
)

$allReady = $true
foreach ($service in $services) {
    if (-not (Wait-ForService -Url $service.Url -ServiceName $service.Name)) {
        $allReady = $false
    }
}

Write-Host "`n=== System Status ===" -ForegroundColor Cyan

if ($allReady) {
    Write-Host "🎉 All services are running successfully!" -ForegroundColor Green
    Write-Host "`nAccess URLs:" -ForegroundColor Cyan
    Write-Host "  Frontend (Login):     http://localhost:3000" -ForegroundColor White
    Write-Host "  API Gateway:          http://localhost:8080" -ForegroundColor White
    Write-Host "  User Service:         http://localhost:8081" -ForegroundColor White
    Write-Host "  AI Service:           http://localhost:8000" -ForegroundColor White
    
    Write-Host "`nDefault Login Credentials:" -ForegroundColor Cyan
    Write-Host "  Username: admin" -ForegroundColor White
    Write-Host "  Password: admin123" -ForegroundColor White
    
    Write-Host "`nTo stop all services, run: .\stop-all.ps1" -ForegroundColor Yellow
} else {
    Write-Host "⚠️  Some services may not be ready. Check the individual service logs." -ForegroundColor Yellow
    Write-Host "You can still try accessing the frontend at: http://localhost:3000" -ForegroundColor Cyan
}

Write-Host "`nPress Ctrl+C to stop monitoring. Services will continue running in background." -ForegroundColor Gray

# Keep script running to monitor
try {
    while ($true) {
        Start-Sleep -Seconds 30
        Write-Host "$(Get-Date -Format 'HH:mm:ss') - Services running..." -ForegroundColor Gray
    }
} catch {
    Write-Host "`nMonitoring stopped. Services are still running in background." -ForegroundColor Yellow
}