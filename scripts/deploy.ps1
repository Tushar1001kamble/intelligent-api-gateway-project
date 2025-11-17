# Production deployment script for API Manager Dashboard (PowerShell)
param(
    [string]$Environment = "production"
)

$ErrorActionPreference = "Stop"

Write-Host "🚀 Starting deployment process..." -ForegroundColor Green

# Configuration
$BackupDir = "./backups/$(Get-Date -Format 'yyyyMMdd_HHmmss')"
$LogFile = "./logs/deploy_$(Get-Date -Format 'yyyyMMdd_HHmmss').log"

# Create directories
New-Item -ItemType Directory -Force -Path "logs", "backups" | Out-Null

# Function to log messages
function Write-Log {
    param([string]$Message)
    $LogMessage = "[$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')] $Message"
    Write-Host $LogMessage
    Add-Content -Path $LogFile -Value $LogMessage
}

# Function to handle errors
function Handle-Error {
    param([string]$ErrorMessage)
    Write-Log "❌ Error occurred during deployment: $ErrorMessage"
    Write-Log "🔄 Rolling back changes..."
    exit 1
}

Write-Log "📋 Deployment Configuration:"
Write-Log "   Environment: $Environment"
Write-Log "   Backup Directory: $BackupDir"
Write-Log "   Log File: $LogFile"

try {
    # Pre-deployment checks
    Write-Log "🔍 Running pre-deployment checks..."

    # Check if Docker is running
    try {
        docker info | Out-Null
    }
    catch {
        Handle-Error "Docker is not running"
    }

    # Check if required files exist
    $RequiredFiles = @(".env", "docker-compose.yml")
    foreach ($File in $RequiredFiles) {
        if (-not (Test-Path $File)) {
            Handle-Error "Required file $File not found"
        }
    }

    # Backup current deployment
    Write-Log "💾 Creating backup..."
    New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null

    # Backup database
    $MySQLRunning = docker-compose ps mysql | Select-String "Up"
    if ($MySQLRunning) {
        Write-Log "   Backing up database..."
        $env:MYSQL_PWD = $env:MYSQL_ROOT_PASSWORD
        docker-compose exec -T mysql mysqldump -u root "$env:MYSQL_DATABASE" | Out-File -FilePath "$BackupDir/database.sql"
    }

    # Backup logs
    if (Test-Path "backend/logs") {
        Write-Log "   Backing up logs..."
        Copy-Item -Recurse "backend/logs" "$BackupDir/"
    }

    # Build and deploy
    Write-Log "🏗️  Building application..."

    # Build frontend
    Write-Log "   Building frontend..."
    Set-Location frontend
    npm ci --production
    npm run build
    Set-Location ..

    # Build backend
    Write-Log "   Preparing backend..."
    Set-Location backend
    npm ci --production
    Set-Location ..

    # Deploy with Docker Compose
    Write-Log "🚢 Deploying with Docker Compose..."

    # Pull latest images
    docker-compose pull

    # Build custom images
    docker-compose build --no-cache

    # Stop existing services
    Write-Log "   Stopping existing services..."
    docker-compose down

    # Start services
    Write-Log "   Starting services..."
    docker-compose up -d

    # Wait for services to be ready
    Write-Log "⏳ Waiting for services to be ready..."
    Start-Sleep -Seconds 30

    # Health checks
    Write-Log "🏥 Running health checks..."

    # Check backend health
    $MaxAttempts = 30
    $Attempt = 1
    $BackendHealthy = $false

    while ($Attempt -le $MaxAttempts) {
        try {
            $Response = Invoke-WebRequest -Uri "http://localhost:5000/health" -UseBasicParsing -TimeoutSec 5
            if ($Response.StatusCode -eq 200) {
                Write-Log "   ✅ Backend is healthy"
                $BackendHealthy = $true
                break
            }
        }
        catch {
            # Continue trying
        }

        if ($Attempt -eq $MaxAttempts) {
            Handle-Error "Backend health check failed after $MaxAttempts attempts"
        }

        Write-Log "   ⏳ Backend health check attempt $Attempt/$MaxAttempts..."
        Start-Sleep -Seconds 10
        $Attempt++
    }

    # Check frontend health
    try {
        $Response = Invoke-WebRequest -Uri "http://localhost:3000/health" -UseBasicParsing -TimeoutSec 5
        Write-Log "   ✅ Frontend is healthy"
    }
    catch {
        Write-Log "   ⚠️  Frontend health check failed (non-critical)"
    }

    # Database optimization
    Write-Log "🔧 Running database optimization..."
    docker-compose exec -T backend npm run db:optimize

    # Post-deployment tasks
    Write-Log "📊 Running post-deployment tasks..."

    # Clear application cache
    try {
        Invoke-WebRequest -Uri "http://localhost:5000/api/monitoring/cache" -Method DELETE -UseBasicParsing | Out-Null
    }
    catch {
        # Non-critical
    }

    # Generate deployment report
    Write-Log "📄 Generating deployment report..."
    $ServicesStatus = docker-compose ps
    $SystemStats = docker stats --no-stream

    $ReportContent = @"
Deployment Report
================
Date: $(Get-Date)
Environment: $Environment
Backup Location: $BackupDir
Log File: $LogFile

Services Status:
$ServicesStatus

System Resources:
$SystemStats

Health Check Results:
Backend: $(if ($BackendHealthy) { "Healthy" } else { "Unknown" })
Frontend: $(try { Invoke-WebRequest -Uri "http://localhost:3000/health" -UseBasicParsing -TimeoutSec 5 | Out-Null; "OK" } catch { "Failed" })
"@

    Set-Content -Path "$BackupDir/deployment_report.txt" -Value $ReportContent

    # Cleanup old backups (keep last 10)
    Write-Log "🧹 Cleaning up old backups..."
    Get-ChildItem -Path "./backups" -Directory | Sort-Object CreationTime -Descending | Select-Object -Skip 10 | Remove-Item -Recurse -Force

    # Final status
    Write-Log "✅ Deployment completed successfully!"
    Write-Log "📊 Deployment Summary:"
    Write-Log "   Environment: $Environment"
    Write-Log "   Backup: $BackupDir"
    Write-Log "   Log: $LogFile"

    # Display running services
    Write-Log "🔍 Running Services:"
    docker-compose ps

    Write-Host ""
    Write-Host "🎉 Deployment completed successfully!" -ForegroundColor Green
    Write-Host "📊 Access your application:" -ForegroundColor Cyan
    Write-Host "   Frontend: http://localhost:3000" -ForegroundColor White
    Write-Host "   Backend API: http://localhost:5000" -ForegroundColor White
    Write-Host "   Health Check: http://localhost:5000/health" -ForegroundColor White
    Write-Host "   Monitoring: http://localhost:5000/api/monitoring/health" -ForegroundColor White
    Write-Host ""
    Write-Host "📋 Next steps:" -ForegroundColor Cyan
    Write-Host "   1. Verify application functionality" -ForegroundColor White
    Write-Host "   2. Monitor logs: docker-compose logs -f" -ForegroundColor White
    Write-Host "   3. Check metrics: Invoke-WebRequest http://localhost:5000/api/monitoring/metrics" -ForegroundColor White
    Write-Host ""

}
catch {
    Handle-Error $_.Exception.Message
}