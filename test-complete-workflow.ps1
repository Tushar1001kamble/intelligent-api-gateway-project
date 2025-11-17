# Complete System Workflow Test
# Tests the entire system from user registration to order completion with AI predictions

param(
    [int]$TimeoutMinutes = 10,
    [switch]$Verbose
)

$ErrorActionPreference = "Continue"
$VerbosePreference = if ($Verbose) { "Continue" } else { "SilentlyContinue" }

Write-Host "=== Complete System Workflow Test ===" -ForegroundColor Cyan
Write-Host "Testing end-to-end system functionality with AI integration" -ForegroundColor Green

# Test data
$testUser = @{
    username = "e2etest_$(Get-Random)"
    email = "e2etest$(Get-Random)@example.com"
    password = "password123"
}

$testResults = @{
    UserRegistration = $false
    UserLogin = $false
    ProductRetrieval = $false
    OrderCreation = $false
    RateLimitingActive = $false
    CachingWorking = $false
    AIPredictionsActive = $false
    SystemStability = $false
}

# Function to make HTTP request with error handling
function Invoke-SafeRequest {
    param(
        [string]$Uri,
        [string]$Method = "GET",
        [hashtable]$Headers = @{},
        [string]$Body = $null,
        [int]$TimeoutSec = 30
    )
    
    try {
        $params = @{
            Uri = $Uri
            Method = $Method
            Headers = $Headers
            TimeoutSec = $TimeoutSec
            UseBasicParsing = $true
        }
        
        if ($Body) {
            $params.Body = $Body
            $params.ContentType = "application/json"
        }
        
        $response = Invoke-RestMethod @params
        return @{ Success = $true; Data = $response; StatusCode = 200 }
    } catch {
        $statusCode = if ($_.Exception.Response) { $_.Exception.Response.StatusCode.value__ } else { 0 }
        return @{ Success = $false; Error = $_.Exception.Message; StatusCode = $statusCode }
    }
}

# Test 1: User Registration
Write-Host "`n1. Testing User Registration..." -ForegroundColor Cyan

$registerPayload = $testUser | ConvertTo-Json
$registerResult = Invoke-SafeRequest -Uri "http://localhost:8080/api/users/register" -Method "POST" -Body $registerPayload

if ($registerResult.Success) {
    Write-Host "✓ User registration successful" -ForegroundColor Green
    $testResults.UserRegistration = $true
} else {
    Write-Host "✗ User registration failed: $($registerResult.Error)" -ForegroundColor Red
}

# Test 2: User Login
Write-Host "`n2. Testing User Login..." -ForegroundColor Cyan

$loginPayload = @{
    username = $testUser.username
    password = $testUser.password
} | ConvertTo-Json

$loginResult = Invoke-SafeRequest -Uri "http://localhost:8080/api/users/login" -Method "POST" -Body $loginPayload

if ($loginResult.Success -and $loginResult.Data.token) {
    Write-Host "✓ User login successful, JWT token received" -ForegroundColor Green
    $testResults.UserLogin = $true
    $authToken = $loginResult.Data.token
    $authHeaders = @{ Authorization = "Bearer $authToken" }
} else {
    Write-Host "✗ User login failed: $($loginResult.Error)" -ForegroundColor Red
    Write-Host "Cannot proceed with authenticated tests" -ForegroundColor Red
    exit 1
}

# Test 3: Product Retrieval
Write-Host "`n3. Testing Product Retrieval..." -ForegroundColor Cyan

$productsResult = Invoke-SafeRequest -Uri "http://localhost:8080/api/products" -Headers $authHeaders

if ($productsResult.Success -and $productsResult.Data) {
    Write-Host "✓ Product retrieval successful" -ForegroundColor Green
    $testResults.ProductRetrieval = $true
    $products = $productsResult.Data
    
    if ($products.Count -gt 0) {
        Write-Host "  Found $($products.Count) products" -ForegroundColor Gray
        $testProduct = $products[0]
    } else {
        Write-Host "⚠ No products found in system" -ForegroundColor Yellow
    }
} else {
    Write-Host "✗ Product retrieval failed: $($productsResult.Error)" -ForegroundColor Red
}

# Test 4: Order Creation
Write-Host "`n4. Testing Order Creation..." -ForegroundColor Cyan

if ($testProduct) {
    $orderPayload = @{
        items = @(
            @{
                productId = $testProduct.id
                quantity = 1
            }
        )
    } | ConvertTo-Json -Depth 3
    
    $orderResult = Invoke-SafeRequest -Uri "http://localhost:8080/api/orders" -Method "POST" -Headers $authHeaders -Body $orderPayload
    
    if ($orderResult.Success -and $orderResult.Data.id) {
        Write-Host "✓ Order creation successful" -ForegroundColor Green
        Write-Host "  Order ID: $($orderResult.Data.id)" -ForegroundColor Gray
        $testResults.OrderCreation = $true
    } else {
        Write-Host "✗ Order creation failed: $($orderResult.Error)" -ForegroundColor Red
    }
} else {
    Write-Host "⚠ Skipping order creation - no products available" -ForegroundColor Yellow
}

# Test 5: Rate Limiting
Write-Host "`n5. Testing Rate Limiting..." -ForegroundColor Cyan

$rateLimitHit = $false
$requestCount = 0

for ($i = 1; $i -le 70; $i++) {
    $result = Invoke-SafeRequest -Uri "http://localhost:8080/api/products" -Headers $authHeaders -TimeoutSec 5
    $requestCount++
    
    if ($result.StatusCode -eq 429) {
        $rateLimitHit = $true
        break
    }
    
    if ($i % 20 -eq 0) {
        Write-Host "." -NoNewline -ForegroundColor Yellow
    }
}

Write-Host ""
if ($rateLimitHit) {
    Write-Host "✓ Rate limiting is active (hit limit after $requestCount requests)" -ForegroundColor Green
    $testResults.RateLimitingActive = $true
} else {
    Write-Host "⚠ Rate limiting not observed (may need adjustment)" -ForegroundColor Yellow
}

# Test 6: Caching Performance
Write-Host "`n6. Testing Caching Performance..." -ForegroundColor Cyan

# First request (cache miss)
$start1 = Get-Date
$cache1Result = Invoke-SafeRequest -Uri "http://localhost:8080/api/products" -Headers $authHeaders
$time1 = (Get-Date) - $start1

# Second request (cache hit)
$start2 = Get-Date
$cache2Result = Invoke-SafeRequest -Uri "http://localhost:8080/api/products" -Headers $authHeaders
$time2 = (Get-Date) - $start2

if ($cache1Result.Success -and $cache2Result.Success) {
    Write-Host "✓ Caching system operational" -ForegroundColor Green
    Write-Host "  First request: $($time1.TotalMilliseconds.ToString('F0'))ms" -ForegroundColor Gray
    Write-Host "  Second request: $($time2.TotalMilliseconds.ToString('F0'))ms" -ForegroundColor Gray
    
    if ($time2.TotalMilliseconds -lt $time1.TotalMilliseconds) {
        Write-Host "✓ Cache performance improvement detected" -ForegroundColor Green
        $testResults.CachingWorking = $true
    } else {
        Write-Host "⚠ No cache performance improvement" -ForegroundColor Yellow
    }
} else {
    Write-Host "✗ Caching test failed" -ForegroundColor Red
}

# Test 7: AI Predictions
Write-Host "`n7. Testing AI Prediction System..." -ForegroundColor Cyan

$aiResult = Invoke-SafeRequest -Uri "http://localhost:8000/predictions/latest"

if ($aiResult.Success) {
    Write-Host "✓ AI prediction service is responding" -ForegroundColor Green
    $testResults.AIPredictionsActive = $true
    
    if ($aiResult.Data.predictions -and $aiResult.Data.predictions.Count -gt 0) {
        Write-Host "  Active predictions: $($aiResult.Data.predictions.Count)" -ForegroundColor Gray
        $latestPrediction = $aiResult.Data.predictions[0]
        Write-Host "  Latest: Service=$($latestPrediction.service), RPS=$($latestPrediction.predicted_rps), Confidence=$($latestPrediction.confidence)" -ForegroundColor Gray
    } else {
        Write-Host "  No active predictions (system may be learning)" -ForegroundColor Gray
    }
} else {
    Write-Host "✗ AI prediction service not responding: $($aiResult.Error)" -ForegroundColor Red
}

# Test 8: System Stability
Write-Host "`n8. Testing System Stability..." -ForegroundColor Cyan

$stabilityTests = @(
    @{ Url = "http://localhost:8081/actuator/health"; Name = "User Service" },
    @{ Url = "http://localhost:8082/actuator/health"; Name = "Product Service" },
    @{ Url = "http://localhost:8083/actuator/health"; Name = "Order Service" },
    @{ Url = "http://localhost:8080/actuator/health"; Name = "Gateway" },
    @{ Url = "http://localhost:8000/health"; Name = "AI Service" },
    @{ Url = "http://localhost:3000"; Name = "Frontend" }
)

$healthyServices = 0
foreach ($test in $stabilityTests) {
    $healthResult = Invoke-SafeRequest -Uri $test.Url -TimeoutSec 10
    
    if ($healthResult.Success) {
        Write-Host "  ✓ $($test.Name)" -ForegroundColor Green
        $healthyServices++
    } else {
        Write-Host "  ✗ $($test.Name)" -ForegroundColor Red
    }
}

if ($healthyServices -eq $stabilityTests.Count) {
    Write-Host "✓ All services are healthy" -ForegroundColor Green
    $testResults.SystemStability = $true
} else {
    Write-Host "⚠ $healthyServices/$($stabilityTests.Count) services are healthy" -ForegroundColor Yellow
}

# Test 9: Frontend Integration
Write-Host "`n9. Testing Frontend Integration..." -ForegroundColor Cyan

$frontendResult = Invoke-SafeRequest -Uri "http://localhost:3000"

if ($frontendResult.Success) {
    Write-Host "✓ Frontend is accessible" -ForegroundColor Green
    
    # Test API endpoints that frontend uses
    $apiEndpoints = @(
        "http://localhost:8080/api/health/services",
        "http://localhost:8080/admin/rate-limits"
    )
    
    $apiWorking = $true
    foreach ($endpoint in $apiEndpoints) {
        $apiResult = Invoke-SafeRequest -Uri $endpoint -TimeoutSec 10
        if (-not $apiResult.Success) {
            $apiWorking = $false
            Write-Host "  ⚠ API endpoint not responding: $endpoint" -ForegroundColor Yellow
        }
    }
    
    if ($apiWorking) {
        Write-Host "✓ Frontend API integration working" -ForegroundColor Green
    }
} else {
    Write-Host "✗ Frontend not accessible: $($frontendResult.Error)" -ForegroundColor Red
}

# Test 10: Data Consistency
Write-Host "`n10. Testing Data Consistency..." -ForegroundColor Cyan

# Verify user profile matches registration
$profileResult = Invoke-SafeRequest -Uri "http://localhost:8080/api/users/profile" -Headers $authHeaders

if ($profileResult.Success) {
    $profile = $profileResult.Data
    
    if ($profile.username -eq $testUser.username -and $profile.email -eq $testUser.email) {
        Write-Host "✓ User data consistency verified" -ForegroundColor Green
    } else {
        Write-Host "✗ User data inconsistency detected" -ForegroundColor Red
    }
} else {
    Write-Host "⚠ Could not verify user data consistency" -ForegroundColor Yellow
}

# Generate comprehensive test report
Write-Host "`n=== Test Results Summary ===" -ForegroundColor Cyan

$passedTests = ($testResults.Values | Where-Object { $_ -eq $true }).Count
$totalTests = $testResults.Count

Write-Host "`nCore Functionality:" -ForegroundColor White
Write-Host "  User Registration: $(if ($testResults.UserRegistration) { '✓' } else { '✗' })" -ForegroundColor $(if ($testResults.UserRegistration) { "Green" } else { "Red" })
Write-Host "  User Login: $(if ($testResults.UserLogin) { '✓' } else { '✗' })" -ForegroundColor $(if ($testResults.UserLogin) { "Green" } else { "Red" })
Write-Host "  Product Retrieval: $(if ($testResults.ProductRetrieval) { '✓' } else { '✗' })" -ForegroundColor $(if ($testResults.ProductRetrieval) { "Green" } else { "Red" })
Write-Host "  Order Creation: $(if ($testResults.OrderCreation) { '✓' } else { '✗' })" -ForegroundColor $(if ($testResults.OrderCreation) { "Green" } else { "Red" })

Write-Host "`nAdvanced Features:" -ForegroundColor White
Write-Host "  Rate Limiting: $(if ($testResults.RateLimitingActive) { '✓' } else { '⚠' })" -ForegroundColor $(if ($testResults.RateLimitingActive) { "Green" } else { "Yellow" })
Write-Host "  Caching: $(if ($testResults.CachingWorking) { '✓' } else { '⚠' })" -ForegroundColor $(if ($testResults.CachingWorking) { "Green" } else { "Yellow" })
Write-Host "  AI Predictions: $(if ($testResults.AIPredictionsActive) { '✓' } else { '⚠' })" -ForegroundColor $(if ($testResults.AIPredictionsActive) { "Green" } else { "Yellow" })

Write-Host "`nSystem Health:" -ForegroundColor White
Write-Host "  System Stability: $(if ($testResults.SystemStability) { '✓' } else { '✗' })" -ForegroundColor $(if ($testResults.SystemStability) { "Green" } else { "Red" })

Write-Host "`nOverall Score: $passedTests/$totalTests tests passed" -ForegroundColor $(if ($passedTests -eq $totalTests) { "Green" } elseif ($passedTests -ge ($totalTests * 0.75)) { "Yellow" } else { "Red" })

# Final assessment
Write-Host "`n=== Final Assessment ===" -ForegroundColor Cyan

if ($passedTests -eq $totalTests) {
    Write-Host "🎉 EXCELLENT - Complete system workflow is fully functional!" -ForegroundColor Green
    Write-Host "The system is ready for production use." -ForegroundColor Green
} elseif ($passedTests -ge ($totalTests * 0.75)) {
    Write-Host "✅ GOOD - Core functionality is working with minor issues" -ForegroundColor Yellow
    Write-Host "The system is functional but may need some adjustments." -ForegroundColor Yellow
} elseif ($passedTests -ge ($totalTests * 0.5)) {
    Write-Host "⚠ PARTIAL - Some core functionality is working" -ForegroundColor Yellow
    Write-Host "The system needs attention before production use." -ForegroundColor Yellow
} else {
    Write-Host "❌ CRITICAL - Major functionality issues detected" -ForegroundColor Red
    Write-Host "The system requires significant fixes before use." -ForegroundColor Red
}

# Recommendations
Write-Host "`n=== Recommendations ===" -ForegroundColor Cyan

if (-not $testResults.UserRegistration -or -not $testResults.UserLogin) {
    Write-Host "• Fix authentication system - core functionality is broken" -ForegroundColor Red
}

if (-not $testResults.ProductRetrieval -or -not $testResults.OrderCreation) {
    Write-Host "• Fix business logic services - product/order functionality is broken" -ForegroundColor Red
}

if (-not $testResults.RateLimitingActive) {
    Write-Host "• Adjust rate limiting configuration - limits may be too high" -ForegroundColor Yellow
}

if (-not $testResults.CachingWorking) {
    Write-Host "• Check Redis caching configuration and performance" -ForegroundColor Yellow
}

if (-not $testResults.AIPredictionsActive) {
    Write-Host "• Verify AI service is processing requests and generating predictions" -ForegroundColor Yellow
}

if (-not $testResults.SystemStability) {
    Write-Host "• Check service health and resolve any failing components" -ForegroundColor Red
}

Write-Host "`nNext Steps:" -ForegroundColor White
Write-Host "1. Address any critical issues identified above" -ForegroundColor White
Write-Host "2. Run load tests: python scripts/run_load_test_suite.py" -ForegroundColor White
Write-Host "3. Monitor system performance over time" -ForegroundColor White
Write-Host "4. Set up production monitoring and alerting" -ForegroundColor White

Write-Host "`n=== Workflow Test Complete ===" -ForegroundColor Cyan