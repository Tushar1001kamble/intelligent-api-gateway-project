# Intelligent API Gateway - System Validation Script
# This script validates the complete system deployment and functionality

param(
    [switch]$SkipBuild,
    [switch]$Verbose,
    [int]$TimeoutSeconds = 300
)

$ErrorActionPreference = "Continue"
$VerbosePreference = if ($Verbose) { "Continue" } else { "SilentlyContinue" }

Write-Host "=== Intelligent API Gateway System Validation ===" -ForegroundColor Cyan
Write-Host "Starting comprehensive system validation..." -ForegroundColor Green

# Function to test HTTP endpoint
function Test-HttpEndpoint {
    param(
        [string]$Url,
        [string]$Description,
        [int]$ExpectedStatus = 200,
        [int]$TimeoutSec = 30
    )
    
    try {
        Write-Verbose "Testing: $Description - $Url"
        $response = Invoke-WebRequest -Uri $Url -TimeoutSec $TimeoutSec -UseBasicParsing
        if ($response.StatusCode -eq $ExpectedStatus) {
            Write-Host "✓ $Description" -ForegroundColor Green
            return $true
        } else {
            Write-Host "✗ $Description - Expected $ExpectedStatus, got $($response.StatusCode)" -ForegroundColor Red
            return $false
        }
    } catch {
        Write-Host "✗ $Description - Error: $($_.Exception.Message)" -ForegroundColor Red
        return $false
    }
}

# Function to wait for service to be ready
function Wait-ForService {
    param(
        [string]$Url,
        [string]$ServiceName,
        [int]$MaxWaitSeconds = 120
    )
    
    Write-Host "Waiting for $ServiceName to be ready..." -ForegroundColor Yellow
    $elapsed = 0
    
    while ($elapsed -lt $MaxWaitSeconds) {
        try {
            $response = Invoke-WebRequest -Uri $Url -TimeoutSec 5 -UseBasicParsing
            if ($response.StatusCode -eq 200) {
                Write-Host "✓ $ServiceName is ready" -ForegroundColor Green
                return $true
            }
        } catch {
            # Service not ready yet
        }
        
        Start-Sleep -Seconds 5
        $elapsed += 5
        Write-Host "." -NoNewline -ForegroundColor Yellow
    }
    
    Write-Host ""
    Write-Host "✗ $ServiceName failed to start within $MaxWaitSeconds seconds" -ForegroundColor Red
    return $false
}

# Check prerequisites
Write-Host "`n1. Checking Prerequisites..." -ForegroundColor Cyan

# Check Docker
try {
    $dockerVersion = docker --version
    Write-Host "✓ Docker: $dockerVersion" -ForegroundColor Green
} catch {
    Write-Host "✗ Docker not found or not running" -ForegroundColor Red
    exit 1
}

# Check Docker Compose
try {
    $composeVersion = docker compose version
    Write-Host "✓ Docker Compose: $composeVersion" -ForegroundColor Green
} catch {
    Write-Host "✗ Docker Compose not found" -ForegroundColor Red
    exit 1
}

# Check .env file
if (Test-Path ".env") {
    Write-Host "✓ .env file exists" -ForegroundColor Green
} else {
    Write-Host "✗ .env file not found. Copy .env.example to .env" -ForegroundColor Red
    exit 1
}

# Check port availability
Write-Host "`n2. Checking Port Availability..." -ForegroundColor Cyan
$requiredPorts = @(3000, 8000, 8080, 8081, 8082, 8083, 5432, 5433, 5434, 6379, 9092, 2181)
$portsInUse = @()

foreach ($port in $requiredPorts) {
    $connection = Test-NetConnection -ComputerName localhost -Port $port -WarningAction SilentlyContinue
    if ($connection.TcpTestSucceeded) {
        $portsInUse += $port
        Write-Host "⚠ Port $port is already in use" -ForegroundColor Yellow
    } else {
        Write-Verbose "Port $port is available"
    }
}

if ($portsInUse.Count -gt 0) {
    Write-Host "Warning: Some ports are in use. This may cause conflicts." -ForegroundColor Yellow
    Write-Host "Ports in use: $($portsInUse -join ', ')" -ForegroundColor Yellow
}

# Start services
Write-Host "`n3. Starting Services..." -ForegroundColor Cyan

if (-not $SkipBuild) {
    Write-Host "Building and starting all services..." -ForegroundColor Yellow
    Set-Location "infra"
    
    # Start infrastructure services first
    Write-Host "Starting infrastructure services..." -ForegroundColor Yellow
    docker compose up -d zookeeper kafka redis user-db product-db order-db
    
    # Wait for infrastructure to be ready
    Start-Sleep -Seconds 30
    
    # Start application services
    Write-Host "Starting application services..." -ForegroundColor Yellow
    docker compose up -d user-service product-service order-service ai-service
    
    # Wait for application services
    Start-Sleep -Seconds 30
    
    # Start gateway and frontend
    Write-Host "Starting gateway and frontend..." -ForegroundColor Yellow
    docker compose up -d gateway frontend
    
    Set-Location ".."
} else {
    Write-Host "Skipping build (using existing containers)" -ForegroundColor Yellow
}

# Wait for services to be ready
Write-Host "`n4. Waiting for Services to Start..." -ForegroundColor Cyan

$services = @(
    @{ Name = "User Service"; Url = "http://localhost:8081/actuator/health" },
    @{ Name = "Product Service"; Url = "http://localhost:8082/actuator/health" },
    @{ Name = "Order Service"; Url = "http://localhost:8083/actuator/health" },
    @{ Name = "Gateway"; Url = "http://localhost:8080/actuator/health" },
    @{ Name = "AI Service"; Url = "http://localhost:8000/health" },
    @{ Name = "Frontend"; Url = "http://localhost:3000" }
)

$allServicesReady = $true
foreach ($service in $services) {
    if (-not (Wait-ForService -Url $service.Url -ServiceName $service.Name)) {
        $allServicesReady = $false
    }
}

if (-not $allServicesReady) {
    Write-Host "✗ Not all services started successfully" -ForegroundColor Red
    exit 1
}

# Test service health endpoints
Write-Host "`n5. Testing Service Health Endpoints..." -ForegroundColor Cyan

$healthTests = @(
    @{ Url = "http://localhost:8081/actuator/health"; Description = "User Service Health" },
    @{ Url = "http://localhost:8082/actuator/health"; Description = "Product Service Health" },
    @{ Url = "http://localhost:8083/actuator/health"; Description = "Order Service Health" },
    @{ Url = "http://localhost:8080/actuator/health"; Description = "Gateway Health" },
    @{ Url = "http://localhost:8000/health"; Description = "AI Service Health" },
    @{ Url = "http://localhost:3000"; Description = "Frontend Availability" }
)

$healthTestsPassed = 0
foreach ($test in $healthTests) {
    if (Test-HttpEndpoint -Url $test.Url -Description $test.Description) {
        $healthTestsPassed++
    }
}

Write-Host "Health tests passed: $healthTestsPassed/$($healthTests.Count)" -ForegroundColor $(if ($healthTestsPassed -eq $healthTests.Count) { "Green" } else { "Yellow" })

# Test gateway routing
Write-Host "`n6. Testing Gateway Routing..." -ForegroundColor Cyan

$routingTests = @(
    @{ Url = "http://localhost:8080/api/users/health"; Description = "Gateway → User Service Routing" },
    @{ Url = "http://localhost:8080/api/products/health"; Description = "Gateway → Product Service Routing" },
    @{ Url = "http://localhost:8080/api/orders/health"; Description = "Gateway → Order Service Routing" }
)

$routingTestsPassed = 0
foreach ($test in $routingTests) {
    if (Test-HttpEndpoint -Url $test.Url -Description $test.Description) {
        $routingTestsPassed++
    }
}

Write-Host "Routing tests passed: $routingTestsPassed/$($routingTests.Count)" -ForegroundColor $(if ($routingTestsPassed -eq $routingTests.Count) { "Green" } else { "Yellow" })

# Test authentication flow
Write-Host "`n7. Testing Authentication Flow..." -ForegroundColor Cyan

try {
    # Test user registration
    $registerPayload = @{
        username = "testuser_$(Get-Random)"
        email = "test$(Get-Random)@example.com"
        password = "password123"
    } | ConvertTo-Json

    $registerResponse = Invoke-RestMethod -Uri "http://localhost:8080/api/users/register" -Method POST -Body $registerPayload -ContentType "application/json" -TimeoutSec 30
    Write-Host "✓ User Registration" -ForegroundColor Green

    # Test user login
    $loginPayload = @{
        username = ($registerPayload | ConvertFrom-Json).username
        password = "password123"
    } | ConvertTo-Json

    $loginResponse = Invoke-RestMethod -Uri "http://localhost:8080/api/users/login" -Method POST -Body $loginPayload -ContentType "application/json" -TimeoutSec 30
    
    if ($loginResponse.token) {
        Write-Host "✓ User Login (JWT Token Received)" -ForegroundColor Green
        
        # Test authenticated request
        $headers = @{ Authorization = "Bearer $($loginResponse.token)" }
        $profileResponse = Invoke-RestMethod -Uri "http://localhost:8080/api/users/profile" -Headers $headers -TimeoutSec 30
        Write-Host "✓ Authenticated Request (Profile Access)" -ForegroundColor Green
    } else {
        Write-Host "✗ User Login (No JWT Token)" -ForegroundColor Red
    }
} catch {
    Write-Host "✗ Authentication Flow - Error: $($_.Exception.Message)" -ForegroundColor Red
}

# Test rate limiting
Write-Host "`n8. Testing Rate Limiting..." -ForegroundColor Cyan

try {
    $rateLimitHit = $false
    for ($i = 1; $i -le 70; $i++) {
        try {
            $response = Invoke-WebRequest -Uri "http://localhost:8080/api/products" -TimeoutSec 5 -UseBasicParsing
            if ($response.StatusCode -eq 429) {
                $rateLimitHit = $true
                break
            }
        } catch {
            if ($_.Exception.Response.StatusCode -eq 429) {
                $rateLimitHit = $true
                break
            }
        }
        
        if ($i % 10 -eq 0) {
            Write-Host "." -NoNewline -ForegroundColor Yellow
        }
    }
    
    Write-Host ""
    if ($rateLimitHit) {
        Write-Host "✓ Rate Limiting (429 response received)" -ForegroundColor Green
    } else {
        Write-Host "⚠ Rate Limiting (No 429 response - may need adjustment)" -ForegroundColor Yellow
    }
} catch {
    Write-Host "✗ Rate Limiting Test - Error: $($_.Exception.Message)" -ForegroundColor Red
}

# Test caching
Write-Host "`n9. Testing Caching..." -ForegroundColor Cyan

try {
    # First request (cache miss)
    $start1 = Get-Date
    $response1 = Invoke-WebRequest -Uri "http://localhost:8080/api/products" -TimeoutSec 30 -UseBasicParsing
    $time1 = (Get-Date) - $start1
    
    # Second request (cache hit)
    $start2 = Get-Date
    $response2 = Invoke-WebRequest -Uri "http://localhost:8080/api/products" -TimeoutSec 30 -UseBasicParsing
    $time2 = (Get-Date) - $start2
    
    if ($response1.StatusCode -eq 200 -and $response2.StatusCode -eq 200) {
        Write-Host "✓ Caching (First: $($time1.TotalMilliseconds)ms, Second: $($time2.TotalMilliseconds)ms)" -ForegroundColor Green
        
        if ($time2.TotalMilliseconds -lt $time1.TotalMilliseconds) {
            Write-Host "✓ Cache Performance Improvement Detected" -ForegroundColor Green
        } else {
            Write-Host "⚠ Cache Performance (Second request not faster)" -ForegroundColor Yellow
        }
    } else {
        Write-Host "✗ Caching Test Failed" -ForegroundColor Red
    }
} catch {
    Write-Host "✗ Caching Test - Error: $($_.Exception.Message)" -ForegroundColor Red
}

# Test AI predictions
Write-Host "`n10. Testing AI Prediction Pipeline..." -ForegroundColor Cyan

try {
    $predictionsResponse = Invoke-RestMethod -Uri "http://localhost:8000/predictions/latest" -TimeoutSec 30
    if ($predictionsResponse) {
        Write-Host "✓ AI Predictions Endpoint" -ForegroundColor Green
    } else {
        Write-Host "⚠ AI Predictions (Empty response)" -ForegroundColor Yellow
    }
} catch {
    Write-Host "✗ AI Predictions - Error: $($_.Exception.Message)" -ForegroundColor Red
}

# Test complete workflow
Write-Host "`n11. Testing Complete Workflow..." -ForegroundColor Cyan

try {
    # Register user
    $workflowUser = @{
        username = "workflow_$(Get-Random)"
        email = "workflow$(Get-Random)@example.com"
        password = "password123"
    } | ConvertTo-Json

    $regResponse = Invoke-RestMethod -Uri "http://localhost:8080/api/users/register" -Method POST -Body $workflowUser -ContentType "application/json" -TimeoutSec 30
    
    # Login
    $loginData = @{
        username = ($workflowUser | ConvertFrom-Json).username
        password = "password123"
    } | ConvertTo-Json

    $loginResp = Invoke-RestMethod -Uri "http://localhost:8080/api/users/login" -Method POST -Body $loginData -ContentType "application/json" -TimeoutSec 30
    $token = $loginResp.token
    $headers = @{ Authorization = "Bearer $token" }
    
    # Get products
    $products = Invoke-RestMethod -Uri "http://localhost:8080/api/products" -Headers $headers -TimeoutSec 30
    
    if ($products -and $products.Count -gt 0) {
        # Create order
        $orderData = @{
            items = @(
                @{
                    productId = $products[0].id
                    quantity = 1
                }
            )
        } | ConvertTo-Json -Depth 3

        $orderResponse = Invoke-RestMethod -Uri "http://localhost:8080/api/orders" -Method POST -Body $orderData -ContentType "application/json" -Headers $headers -TimeoutSec 30
        
        if ($orderResponse.id) {
            Write-Host "✓ Complete Workflow (Register → Login → Products → Order)" -ForegroundColor Green
        } else {
            Write-Host "✗ Complete Workflow (Order creation failed)" -ForegroundColor Red
        }
    } else {
        Write-Host "✗ Complete Workflow (No products available)" -ForegroundColor Red
    }
} catch {
    Write-Host "✗ Complete Workflow - Error: $($_.Exception.Message)" -ForegroundColor Red
}

# Generate summary report
Write-Host "`n=== Validation Summary ===" -ForegroundColor Cyan

$totalTests = $healthTests.Count + $routingTests.Count + 7  # 7 additional tests
$passedTests = $healthTestsPassed + $routingTestsPassed

Write-Host "Services Health: $healthTestsPassed/$($healthTests.Count)" -ForegroundColor $(if ($healthTestsPassed -eq $healthTests.Count) { "Green" } else { "Red" })
Write-Host "Gateway Routing: $routingTestsPassed/$($routingTests.Count)" -ForegroundColor $(if ($routingTestsPassed -eq $routingTests.Count) { "Green" } else { "Red" })

# Container status
Write-Host "`nContainer Status:" -ForegroundColor Cyan
Set-Location "infra"
docker compose ps
Set-Location ".."

# Final recommendations
Write-Host "`n=== Recommendations ===" -ForegroundColor Cyan

if ($healthTestsPassed -eq $healthTests.Count -and $routingTestsPassed -eq $routingTests.Count) {
    Write-Host "✓ System is ready for use!" -ForegroundColor Green
    Write-Host "Access the dashboard at: http://localhost:3000" -ForegroundColor Green
} else {
    Write-Host "⚠ System has issues that need attention" -ForegroundColor Yellow
    Write-Host "Check the troubleshooting guide: TROUBLESHOOTING_GUIDE.md" -ForegroundColor Yellow
}

Write-Host "`nNext steps:" -ForegroundColor Cyan
Write-Host "1. Access frontend: http://localhost:3000" -ForegroundColor White
Write-Host "2. API Gateway: http://localhost:8080" -ForegroundColor White
Write-Host "3. Run load tests: scripts/run_load_test_suite.py" -ForegroundColor White
Write-Host "4. Monitor logs: docker compose -f infra/docker-compose.yml logs -f" -ForegroundColor White

Write-Host "`n=== Validation Complete ===" -ForegroundColor Cyan