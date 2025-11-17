Write-Host "=== Starting Dual-Sided System ===" -ForegroundColor Cyan

# Install frontend dependencies
Write-Host "Installing frontend dependencies..." -ForegroundColor Yellow
Set-Location "frontend"
npm install
Set-Location ".."

Set-Location "user-frontend"
npm install
Set-Location ".."

# Start services
Write-Host "Starting backend services..." -ForegroundColor Yellow

# Start User Service
Set-Location "user-service"
Start-Process -FilePath "cmd" -ArgumentList "/c", "mvnw.cmd spring-boot:run -Dspring.profiles.active=dev" -WindowStyle Minimized
Set-Location ".."

Start-Sleep -Seconds 10

# Start Product Service
Set-Location "product-service"
Start-Process -FilePath "cmd" -ArgumentList "/c", "mvnw.cmd spring-boot:run" -WindowStyle Minimized
Set-Location ".."

# Start Order Service
Set-Location "order-service"
Start-Process -FilePath "cmd" -ArgumentList "/c", "mvnw.cmd spring-boot:run" -WindowStyle Minimized
Set-Location ".."

# Start Gateway
Set-Location "gateway"
Start-Process -FilePath "cmd" -ArgumentList "/c", "mvnw.cmd spring-boot:run" -WindowStyle Minimized
Set-Location ".."

# Start AI Service
Set-Location "ai-service"
Start-Process -FilePath "python" -ArgumentList "app.py" -WindowStyle Minimized
Set-Location ".."

Write-Host "Starting frontend applications..." -ForegroundColor Yellow

# Start Admin Dashboard
Set-Location "frontend"
Start-Process -FilePath "cmd" -ArgumentList "/c", "npm run dev" -WindowStyle Minimized
Set-Location ".."

# Start User Ecommerce
Set-Location "user-frontend"
Start-Process -FilePath "cmd" -ArgumentList "/c", "npm run dev" -WindowStyle Minimized
Set-Location ".."

Write-Host ""
Write-Host "=== System Started ===" -ForegroundColor Green
Write-Host "Admin Dashboard: http://localhost:3000" -ForegroundColor Cyan
Write-Host "User Ecommerce:  http://localhost:3001" -ForegroundColor Cyan
Write-Host ""
Write-Host "Please wait 2-3 minutes for all services to start..." -ForegroundColor Yellow
Write-Host "Press Ctrl+C to exit this script." -ForegroundColor Gray

# Keep script running
try {
    while ($true) {
        Start-Sleep -Seconds 30
        Write-Host "System running..." -ForegroundColor Gray
    }
} catch {
    Write-Host "Script stopped." -ForegroundColor Yellow
}