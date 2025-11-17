#!/usr/bin/env pwsh

# =====================================================
# Simple System Startup Script
# =====================================================
# Starts the dual-sided system without database dependency

Write-Host "=== Starting Dual-Sided System ===" -ForegroundColor Cyan
Write-Host "Admin Dashboard + User Ecommerce Platform" -ForegroundColor Yellow

# Function to check if a command exists
function Test-Command {
    param($Command)
    $null = Get-Command $Command -ErrorAction SilentlyContinue
    return $?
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

if ($prerequisites.Count -gt 0) {
    Write-Host "❌ Missing prerequisites:" -ForegroundColor Red
    $prerequisites | ForEach-Object { Write-Host "  - $_" -ForegroundColor Red }
    Write-Host "`nPlease install the missing prerequisites and try again." -ForegroundColor Yellow
    exit 1
}

Write-Host "✅ All prerequisites found" -ForegroundColor Green

# Install dependencies for both frontends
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

# Start backend services
Write-Host "`n=== Starting Backend Services ===" -ForegroundColor Cyan

# Start User Service (with H2 in-memory database)
Write-Host "Starting User Service..." -ForegroundColor Yellow
Set-Location "user-service"
Start-Process -FilePath "cmd" -ArgumentList "/c", "mvnw.cmd spring-boot:run -Dspring.profiles.active=dev" -WindowStyle Minimized
Set-Location ".."

# Wait a bit for User Service to start
Start-Sleep -Seconds 15

# Start Product Service
Write-Host "Starting Product Service..." -ForegroundColor Yellow
Set-Location "product-service"
Start-Process -FilePath "cmd" -ArgumentList "/c", "mvnw.cmd spring-boot:run -Dspring.profiles.active=dev" -WindowStyle Minimized
Set-Location ".."

# Start Order Service
Write-Host "Starting Order Service..." -ForegroundColor Yellow
Set-Location "order-service"
Start-Process -FilePath "cmd" -ArgumentList "/c", "mvnw.cmd spring-boot:run -Dspring.profiles.active=dev" -WindowStyle Minimized
Set-Location ".."

# Start Gateway Service  
Write-Host "Starting Gateway Service..." -ForegroundColor Yellow
Set-Location "gateway"
Start-Process -FilePath "cmd" -ArgumentList "/c", "mvnw.cmd spring-boot:run -Dspring.profiles.active=dev" -WindowStyle Minimized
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

Write-Host "`n=== System Starting ===" -ForegroundColor Cyan
Write-Host "🎉 Dual-sided system is starting up!" -ForegroundColor Green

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

Write-Host "`n⏳ Please wait 2-3 minutes for all services to fully start..." -ForegroundColor Yellow
Write-Host "Then access the applications at the URLs above." -ForegroundColor White

Write-Host "`nPress Ctrl+C to exit this script. Services will continue running." -ForegroundColor Gray

# Keep script running to show status
try {
    $counter = 0
    while ($true) {
        Start-Sleep -Seconds 30
        $counter++
        Write-Host "$(Get-Date -Format 'HH:mm:ss') - System running for $($counter * 30) seconds..." -ForegroundColor Gray
        
        if ($counter -eq 4) {
            Write-Host "`n✅ Services should be ready now! Try accessing:" -ForegroundColor Green
            Write-Host "  Admin Dashboard: http://localhost:3000" -ForegroundColor Cyan
            Write-Host "  User Ecommerce:  http://localhost:3001" -ForegroundColor Cyan
        }
    }
} catch {
    Write-Host "`nScript stopped. Services are still running in background." -ForegroundColor Yellow
}