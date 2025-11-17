# Deployment Preparation Script
# Ensures all components are ready for deployment

param(
    [switch]$SkipTests,
    [switch]$CleanStart,
    [switch]$Verbose
)

$ErrorActionPreference = "Continue"
$VerbosePreference = if ($Verbose) { "Continue" } else { "SilentlyContinue" }

Write-Host "=== Deployment Preparation ===" -ForegroundColor Cyan
Write-Host "Preparing Intelligent API Gateway for deployment..." -ForegroundColor Green

# Function to check file exists
function Test-FileExists {
    param([string]$Path, [string]$Description)
    
    if (Test-Path $Path) {
        Write-Host "✓ $Description" -ForegroundColor Green
        return $true
    } else {
        Write-Host "✗ $Description - File not found: $Path" -ForegroundColor Red
        return $false
    }
}

# Function to validate configuration file
function Test-ConfigurationFile {
    param([string]$Path, [string]$Description, [string[]]$RequiredKeys)
    
    if (-not (Test-Path $Path)) {
        Write-Host "✗ $Description - File not found: $Path" -ForegroundColor Red
        return $false
    }
    
    try {
        $content = Get-Content $Path -Raw
        $missingKeys = @()
        
        foreach ($key in $RequiredKeys) {
            if ($content -notmatch $key) {
                $missingKeys += $key
            }
        }
        
        if ($missingKeys.Count -eq 0) {
            Write-Host "✓ $Description" -ForegroundColor Green
            return $true
        } else {
            Write-Host "✗ $Description - Missing keys: $($missingKeys -join ', ')" -ForegroundColor Red
            return $false
        }
    } catch {
        Write-Host "✗ $Description - Error reading file: $($_.Exception.Message)" -ForegroundColor Red
        return $false
    }
}

# 1. Check project structure
Write-Host "`n1. Validating Project Structure..." -ForegroundColor Cyan

$requiredDirectories = @(
    "infra",
    "gateway",
    "user-service", 
    "product-service",
    "order-service",
    "ai-service",
    "frontend",
    "docs"
)

$structureValid = $true
foreach ($dir in $requiredDirectories) {
    if (Test-Path $dir) {
        Write-Host "✓ Directory: $dir" -ForegroundColor Green
    } else {
        Write-Host "✗ Directory missing: $dir" -ForegroundColor Red
        $structureValid = $false
    }
}

# 2. Check configuration files
Write-Host "`n2. Validating Configuration Files..." -ForegroundColor Cyan

$configFiles = @(
    @{ Path = ".env"; Description = "Environment Configuration"; Required = $true },
    @{ Path = "infra/docker-compose.yml"; Description = "Docker Compose Configuration"; Required = $true },
    @{ Path = "gateway/pom.xml"; Description = "Gateway Maven Configuration"; Required = $true },
    @{ Path = "user-service/pom.xml"; Description = "User Service Maven Configuration"; Required = $true },
    @{ Path = "product-service/pom.xml"; Description = "Product Service Maven Configuration"; Required = $true },
    @{ Path = "order-service/pom.xml"; Description = "Order Service Maven Configuration"; Required = $true },
    @{ Path = "ai-service/requirements.txt"; Description = "AI Service Python Dependencies"; Required = $true },
    @{ Path = "frontend/package.json"; Description = "Frontend Package Configuration"; Required = $true }
)

$configValid = $true
foreach ($config in $configFiles) {
    if (-not (Test-FileExists -Path $config.Path -Description $config.Description)) {
        if ($config.Required) {
            $configValid = $false
        }
    }
}

# 3. Validate environment variables
Write-Host "`n3. Validating Environment Variables..." -ForegroundColor Cyan

$requiredEnvVars = @(
    "JWT_SECRET",
    "USER_DB_PASSWORD",
    "PRODUCT_DB_PASSWORD", 
    "ORDER_DB_PASSWORD",
    "KAFKA_BOOTSTRAP_SERVERS",
    "REDIS_HOST"
)

$envValid = Test-ConfigurationFile -Path ".env" -Description "Environment Variables" -RequiredKeys $requiredEnvVars

# 4. Check Docker configuration
Write-Host "`n4. Validating Docker Configuration..." -ForegroundColor Cyan

$dockerServices = @(
    "zookeeper",
    "kafka",
    "redis",
    "user-db",
    "product-db", 
    "order-db",
    "gateway",
    "user-service",
    "product-service",
    "order-service",
    "ai-service",
    "frontend"
)

$dockerValid = $true
if (Test-Path "infra/docker-compose.yml") {
    $composeContent = Get-Content "infra/docker-compose.yml" -Raw
    
    foreach ($service in $dockerServices) {
        if ($composeContent -match "$service:") {
            Write-Verbose "✓ Docker service defined: $service"
        } else {
            Write-Host "✗ Docker service missing: $service" -ForegroundColor Red
            $dockerValid = $false
        }
    }
    
    if ($dockerValid) {
        Write-Host "✓ All required Docker services defined" -ForegroundColor Green
    }
} else {
    Write-Host "✗ Docker Compose file not found" -ForegroundColor Red
    $dockerValid = $false
}

# 5. Check Dockerfile existence
Write-Host "`n5. Validating Dockerfiles..." -ForegroundColor Cyan

$dockerfiles = @(
    "gateway/Dockerfile",
    "user-service/Dockerfile", 
    "product-service/Dockerfile",
    "order-service/Dockerfile",
    "ai-service/Dockerfile",
    "frontend/Dockerfile"
)

$dockerfileValid = $true
foreach ($dockerfile in $dockerfiles) {
    if (-not (Test-FileExists -Path $dockerfile -Description "Dockerfile: $dockerfile")) {
        $dockerfileValid = $false
    }
}

# 6. Validate application configurations
Write-Host "`n6. Validating Application Configurations..." -ForegroundColor Cyan

$appConfigs = @(
    @{ Path = "gateway/src/main/resources/application.yml"; Description = "Gateway Application Config" },
    @{ Path = "user-service/src/main/resources/application.yml"; Description = "User Service Application Config" },
    @{ Path = "product-service/src/main/resources/application.yml"; Description = "Product Service Application Config" },
    @{ Path = "order-service/src/main/resources/application.yml"; Description = "Order Service Application Config" }
)

$appConfigValid = $true
foreach ($config in $appConfigs) {
    if (-not (Test-FileExists -Path $config.Path -Description $config.Description)) {
        $appConfigValid = $false
    }
}

# 7. Check documentation
Write-Host "`n7. Validating Documentation..." -ForegroundColor Cyan

$docFiles = @(
    "README.md",
    "docs/run_instructions.md",
    "docs/architecture.md",
    "docs/api-contracts.md",
    "DEPLOYMENT_CHECKLIST.md",
    "TROUBLESHOOTING_GUIDE.md"
)

$docValid = $true
foreach ($doc in $docFiles) {
    if (-not (Test-FileExists -Path $doc -Description "Documentation: $doc")) {
        $docValid = $false
    }
}

# 8. Validate test files
Write-Host "`n8. Validating Test Infrastructure..." -ForegroundColor Cyan

$testFiles = @(
    "validate-system.ps1",
    "validate-system.sh", 
    "test-ai-integration.ps1",
    "scripts/run_load_test_suite.py",
    "scripts/ai_demonstration.py"
)

$testValid = $true
foreach ($test in $testFiles) {
    if (-not (Test-FileExists -Path $test -Description "Test Script: $test")) {
        $testValid = $false
    }
}

# 9. Clean up if requested
if ($CleanStart) {
    Write-Host "`n9. Cleaning Up Previous Deployment..." -ForegroundColor Cyan
    
    try {
        Set-Location "infra"
        Write-Host "Stopping and removing containers..." -ForegroundColor Yellow
        docker compose down -v --remove-orphans 2>$null
        
        Write-Host "Removing unused Docker resources..." -ForegroundColor Yellow
        docker system prune -f 2>$null
        
        Set-Location ".."
        Write-Host "✓ Cleanup completed" -ForegroundColor Green
    } catch {
        Write-Host "⚠ Cleanup had issues: $($_.Exception.Message)" -ForegroundColor Yellow
    }
}

# 10. Run basic tests if not skipped
if (-not $SkipTests) {
    Write-Host "`n10. Running Basic Validation Tests..." -ForegroundColor Cyan
    
    # Test Docker availability
    try {
        $dockerVersion = docker --version 2>$null
        Write-Host "✓ Docker available: $dockerVersion" -ForegroundColor Green
    } catch {
        Write-Host "✗ Docker not available" -ForegroundColor Red
        $testValid = $false
    }
    
    # Test Docker Compose availability
    try {
        $composeVersion = docker compose version 2>$null
        Write-Host "✓ Docker Compose available: $composeVersion" -ForegroundColor Green
    } catch {
        Write-Host "✗ Docker Compose not available" -ForegroundColor Red
        $testValid = $false
    }
    
    # Test port availability
    $requiredPorts = @(3000, 8000, 8080, 8081, 8082, 8083, 5432, 5433, 5434, 6379, 9092, 2181)
    $portsInUse = @()
    
    foreach ($port in $requiredPorts) {
        $connection = Test-NetConnection -ComputerName localhost -Port $port -WarningAction SilentlyContinue
        if ($connection.TcpTestSucceeded) {
            $portsInUse += $port
        }
    }
    
    if ($portsInUse.Count -eq 0) {
        Write-Host "✓ All required ports are available" -ForegroundColor Green
    } else {
        Write-Host "⚠ Some ports are in use: $($portsInUse -join ', ')" -ForegroundColor Yellow
        Write-Host "  This may cause conflicts during deployment" -ForegroundColor Yellow
    }
}

# 11. Generate deployment summary
Write-Host "`n=== Deployment Readiness Summary ===" -ForegroundColor Cyan

$checks = @(
    @{ Name = "Project Structure"; Status = $structureValid },
    @{ Name = "Configuration Files"; Status = $configValid },
    @{ Name = "Environment Variables"; Status = $envValid },
    @{ Name = "Docker Configuration"; Status = $dockerValid },
    @{ Name = "Dockerfiles"; Status = $dockerfileValid },
    @{ Name = "Application Configs"; Status = $appConfigValid },
    @{ Name = "Documentation"; Status = $docValid },
    @{ Name = "Test Infrastructure"; Status = $testValid }
)

$passedChecks = 0
foreach ($check in $checks) {
    if ($check.Status) {
        Write-Host "✓ $($check.Name)" -ForegroundColor Green
        $passedChecks++
    } else {
        Write-Host "✗ $($check.Name)" -ForegroundColor Red
    }
}

$totalChecks = $checks.Count
Write-Host "`nReadiness Score: $passedChecks/$totalChecks" -ForegroundColor $(if ($passedChecks -eq $totalChecks) { "Green" } elseif ($passedChecks -ge ($totalChecks * 0.8)) { "Yellow" } else { "Red" })

# 12. Provide deployment recommendations
Write-Host "`n=== Deployment Recommendations ===" -ForegroundColor Cyan

if ($passedChecks -eq $totalChecks) {
    Write-Host "🎉 System is ready for deployment!" -ForegroundColor Green
    Write-Host "`nRecommended deployment steps:" -ForegroundColor White
    Write-Host "1. Run: cd infra && docker compose up --build -d" -ForegroundColor White
    Write-Host "2. Wait 2-3 minutes for all services to start" -ForegroundColor White
    Write-Host "3. Run: .\validate-system.ps1" -ForegroundColor White
    Write-Host "4. Access frontend: http://localhost:3000" -ForegroundColor White
    Write-Host "5. Run integration tests: .\test-ai-integration.ps1" -ForegroundColor White
} elseif ($passedChecks -ge ($totalChecks * 0.8)) {
    Write-Host "⚠ System is mostly ready but has some issues" -ForegroundColor Yellow
    Write-Host "`nRecommended actions:" -ForegroundColor White
    Write-Host "1. Fix the failed checks above" -ForegroundColor White
    Write-Host "2. Re-run this script to verify fixes" -ForegroundColor White
    Write-Host "3. Proceed with deployment cautiously" -ForegroundColor White
} else {
    Write-Host "❌ System is not ready for deployment" -ForegroundColor Red
    Write-Host "`nRequired actions:" -ForegroundColor White
    Write-Host "1. Fix all failed checks above" -ForegroundColor White
    Write-Host "2. Ensure all required files are present" -ForegroundColor White
    Write-Host "3. Verify configuration files are correct" -ForegroundColor White
    Write-Host "4. Re-run this script before attempting deployment" -ForegroundColor White
}

# 13. Create deployment artifacts
Write-Host "`n=== Creating Deployment Artifacts ===" -ForegroundColor Cyan

try {
    # Create deployment info file
    $deploymentInfo = @{
        timestamp = (Get-Date).ToString("yyyy-MM-dd HH:mm:ss")
        readiness_score = "$passedChecks/$totalChecks"
        checks_passed = $checks | Where-Object { $_.Status } | ForEach-Object { $_.Name }
        checks_failed = $checks | Where-Object { -not $_.Status } | ForEach-Object { $_.Name }
        docker_available = (Get-Command docker -ErrorAction SilentlyContinue) -ne $null
        compose_available = (Get-Command "docker compose" -ErrorAction SilentlyContinue) -ne $null
    } | ConvertTo-Json -Depth 3
    
    $deploymentInfo | Out-File "deployment-readiness.json" -Encoding UTF8
    Write-Host "✓ Created deployment-readiness.json" -ForegroundColor Green
    
    # Create quick start script
    $quickStart = @"
# Quick Start Deployment Script
# Generated on $(Get-Date)

Write-Host "Starting Intelligent API Gateway deployment..." -ForegroundColor Green

# Navigate to infra directory
Set-Location infra

# Start all services
Write-Host "Starting all services..." -ForegroundColor Yellow
docker compose up --build -d

# Wait for services to start
Write-Host "Waiting for services to initialize..." -ForegroundColor Yellow
Start-Sleep -Seconds 120

# Return to root directory
Set-Location ..

# Run validation
Write-Host "Running system validation..." -ForegroundColor Yellow
.\validate-system.ps1

Write-Host "Deployment complete! Access the dashboard at http://localhost:3000" -ForegroundColor Green
"@
    
    $quickStart | Out-File "quick-start.ps1" -Encoding UTF8
    Write-Host "✓ Created quick-start.ps1" -ForegroundColor Green
    
} catch {
    Write-Host "⚠ Could not create deployment artifacts: $($_.Exception.Message)" -ForegroundColor Yellow
}

Write-Host "`n=== Preparation Complete ===" -ForegroundColor Cyan

if ($passedChecks -eq $totalChecks) {
    Write-Host "Ready to deploy! Run .\quick-start.ps1 to begin." -ForegroundColor Green
} else {
    Write-Host "Please address the issues above before deployment." -ForegroundColor Yellow
}