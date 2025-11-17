#!/usr/bin/env pwsh

# =====================================================
# Dual-Sided System Startup Script
# =====================================================
# Starts both Admin Dashboard and User Ecommerce Frontend

param(
    [switch]$SkipDatabase,
    [switch]$SkipBuild,
    [string]$Mode = "development"
)

Write-Host "=== Starting Dual-Sided System ===" -ForegroundColor Cyan
Write-Host "Admin Dashboard + User Ecommerce Platform" -ForegroundColor Yellow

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
    $prerequisites += "Node.js 18+ (for frontend applications)"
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

# Install dependencies for both frontends
if (-not $SkipBuild) {
    Write-Host "`n=== Installing Dependencies ===" -ForegroundColor Cyan
    
    # Admin Frontend
    Write-Host "Installing Admin Dashboard dependencies..." -ForegroundColor Yellow
    Set-Location "frontend"
    npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ Admin frontend dependency installation failed" -ForegroundColor Red
        Set-Location ".."
        exit 1
    }
    Set-Location ".."
    
    # User Frontend
    Write-Host "Installing User Ecommerce dependencies..." -ForegroundColor Yellow
    Set-Location "user-frontend"
    npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ User frontend dependency installation failed" -ForegroundColor Red
        Set-Location ".."
        exit 1
    }
    Set-Location ".."
    
    Write-Host "✅ All frontend dependencies installed" -ForegroundColor Green
} else {
    Write-Host "⏭️  Skipping dependency installation" -ForegroundColor Yellow
}

# Start backend services
Write-Host "`n=== Starting Backend Services ===" -ForegroundColor Cyan

# Start User Service
Write-Host "Starting User Service..." -ForegroundColor Yellow
Set-Location "user-service"
Start-Process -FilePath "cmd" -ArgumentList "/c", "mvnw.cmd spring-boot:run" -WindowStyle Minimized
Set-Location ".."

# Wait a bit for User Service to start
Start-Sleep -Seconds 10

# Start Product Service
Write-Host "Starting Product Service..." -ForegroundColor Yellow
Set-Location "product-service"
Start-Process -FilePath "cmd" -ArgumentList "/c", "mvnw.cmd spring-boot:run" -WindowStyle Minimized
Set-Location ".."

# Start Order Service
Write-Host "Starting Order Service..." -ForegroundColor Yellow
Set-Location "order-service"
Start-Process -FilePath "cmd" -ArgumentList "/c", "mvnw.cmd spring-boot:run" -WindowStyle Minimized
Set-Location ".."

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

# Start Frontend Applications
Write-Host "`n=== Starting Frontend Applications ===" -ForegroundColor Cyan

# Start Admin Dashboard
Write-Host "Starting Admin Dashboard..." -ForegroundColor Yellow
Set-Location "frontend"
Start-Process -FilePath "cmd" -ArgumentList "/c", "npm run dev" -WindowStyle Minimized
Set-Location ".."

# Start User Ecommerce Frontend
Write-Host "Starting User Ecommerce Platform..." -ForegroundColor Yellow
Set-Location "user-frontend"
Start-Process -FilePath "cmd" -ArgumentList "/c", "npm run dev" -WindowStyle Minimized
Set-Location ".."

# Wait for services to be ready
Write-Host "`n=== Waiting for Services ===" -ForegroundColor Cyan

$services = @(
    @{ Name = "User Service"; Url = "http://localhost:8081/api/users/health" },
    @{ Name = "Product Service"; Url = "http://localhost:8082/actuator/health" },
    @{ Name = "Order Service"; Url = "http://localhost:8083/actuator/health" },
    @{ Name = "Gateway Service"; Url = "http://localhost:8080/actuator/health" },
    @{ Name = "AI Service"; Url = "http://localhost:8000/health" },
    @{ Name = "Admin Dashboard"; Url = "http://localhost:3000" },
    @{ Name = "User Ecommerce"; Url = "http://localhost:3001" }
)

$allReady = $true
foreach ($service in $services) {
    if (-not (Wait-ForService -Url $service.Url -ServiceName $service.Name)) {
        $allReady = $false
    }
}

Write-Host "`n=== System Status ===" -ForegroundColor Cyan

if ($allReady) {
    Write-Host "🎉 Dual-sided system is running successfully!" -ForegroundColor Green
    
    Write-Host "`n📊 ADMIN SIDE - API Gateway Dashboard:" -ForegroundColor Cyan
    Write-Host "  Frontend (Admin):     http://localhost:3000" -ForegroundColor White
    Write-Host "  Login with:           admin@apigateway.com / admin123" -ForegroundColor Gray
    
    Write-Host "`n🛒 USER SIDE - Ecommerce Platform:" -ForegroundColor Cyan
    Write-Host "  Frontend (Users):     http://localhost:3001" -ForegroundColor White
    Write-Host "  Register new account or use demo credentials" -ForegroundColor Gray
    
    Write-Host "`n🔧 Backend Services:" -ForegroundColor Cyan
    Write-Host "  API Gateway:          http://localhost:8080" -ForegroundColor White
    Write-Host "  User Service:         http://localhost:8081" -ForegroundColor White
    Write-Host "  Product Service:      http://localhost:8082" -ForegroundColor White
    Write-Host "  Order Service:        http://localhost:8083" -ForegroundColor White
    Write-Host "  AI Service:           http://localhost:8000" -ForegroundColor White
    
    Write-Host "`n💡 How it works:" -ForegroundColor Yellow
    Write-Host "  1. Users shop on the ecommerce platform (port 3001)" -ForegroundColor White
    Write-Host "  2. Their actions generate API requests to backend services" -ForegroundColor White
    Write-Host "  3. Admin monitors all activity on the dashboard (port 3000)" -ForegroundColor White
    Write-Host "  4. AI service provides predictions and analytics" -ForegroundColor White
    
    Write-Host "`nTo stop all services, run: .\stop-all.ps1" -ForegroundColor Yellow
} else {
    Write-Host "⚠️  Some services may not be ready. Check the individual service logs." -ForegroundColor Yellow
    Write-Host "You can still try accessing the applications:" -ForegroundColor Cyan
    Write-Host "  Admin Dashboard: http://localhost:3000" -ForegroundColor White
    Write-Host "  User Ecommerce:  http://localhost:3001" -ForegroundColor White
}

Write-Host "`nPress Ctrl+C to stop monitoring. Services will continue running in background." -ForegroundColor Gray

# Keep script running to monitor
try {
    while ($true) {
        Start-Sleep -Seconds 30
        Write-Host "$(Get-Date -Format 'HH:mm:ss') - Dual-sided system running..." -ForegroundColor Gray
    }
} catch {
    Write-Host "`nMonitoring stopped. Services are still running in background." -ForegroundColor Yellow
}