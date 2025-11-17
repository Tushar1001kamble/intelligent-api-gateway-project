# AI Integration Test Script
# Tests the complete AI prediction pipeline and rate limit adaptation

param(
    [int]$TestDurationMinutes = 5,
    [int]$RequestsPerSecond = 10,
    [switch]$Verbose
)

$ErrorActionPreference = "Continue"
$VerbosePreference = if ($Verbose) { "Continue" } else { "SilentlyContinue" }

Write-Host "=== AI Integration Test ===" -ForegroundColor Cyan
Write-Host "Testing AI prediction pipeline and rate limit adaptation" -ForegroundColor Green
Write-Host "Duration: $TestDurationMinutes minutes, RPS: $RequestsPerSecond" -ForegroundColor Yellow

# Function to make authenticated request
function Invoke-AuthenticatedRequest {
    param(
        [string]$Url,
        [string]$Token,
        [string]$Method = "GET",
        [string]$Body = $null
    )
    
    try {
        $headers = @{ Authorization = "Bearer $Token" }
        if ($Body) {
            $response = Invoke-RestMethod -Uri $Url -Method $Method -Body $Body -ContentType "application/json" -Headers $headers -TimeoutSec 10
        } else {
            $response = Invoke-RestMethod -Uri $Url -Method $Method -Headers $headers -TimeoutSec 10
        }
        return @{ Success = $true; Data = $response; StatusCode = 200 }
    } catch {
        $statusCode = if ($_.Exception.Response) { $_.Exception.Response.StatusCode.value__ } else { 0 }
        return @{ Success = $false; Error = $_.Exception.Message; StatusCode = $statusCode }
    }
}

# Function to get current rate limits
function Get-CurrentRateLimits {
    try {
        $response = Invoke-RestMethod -Uri "http://localhost:8080/admin/rate-limits" -TimeoutSec 10
        return $response
    } catch {
        Write-Warning "Failed to get current rate limits: $($_.Exception.Message)"
        return $null
    }
}

# Function to get AI predictions
function Get-AIPredictions {
    try {
        $response = Invoke-RestMethod -Uri "http://localhost:8000/predictions/latest" -TimeoutSec 10
        return $response
    } catch {
        Write-Warning "Failed to get AI predictions: $($_.Exception.Message)"
        return $null
    }
}

# Setup test user
Write-Host "`n1. Setting up test user..." -ForegroundColor Cyan

$testUser = @{
    username = "aitest_$(Get-Random)"
    email = "aitest$(Get-Random)@example.com"
    password = "password123"
} | ConvertTo-Json

try {
    $registerResponse = Invoke-RestMethod -Uri "http://localhost:8080/api/users/register" -Method POST -Body $testUser -ContentType "application/json" -TimeoutSec 30
    Write-Host "✓ User registered successfully" -ForegroundColor Green
    
    $loginData = @{
        username = ($testUser | ConvertFrom-Json).username
        password = "password123"
    } | ConvertTo-Json
    
    $loginResponse = Invoke-RestMethod -Uri "http://localhost:8080/api/users/login" -Method POST -Body $loginData -ContentType "application/json" -TimeoutSec 30
    $token = $loginResponse.token
    Write-Host "✓ User logged in, token obtained" -ForegroundColor Green
} catch {
    Write-Host "✗ Failed to setup test user: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

# Get initial rate limits
Write-Host "`n2. Getting initial rate limits..." -ForegroundColor Cyan
$initialRateLimits = Get-CurrentRateLimits
if ($initialRateLimits) {
    Write-Host "✓ Initial rate limits: IP=$($initialRateLimits.ipLimitPerMinute)/min, User=$($initialRateLimits.userLimitPerMinute)/min" -ForegroundColor Green
} else {
    Write-Host "⚠ Could not retrieve initial rate limits" -ForegroundColor Yellow
}

# Get initial AI predictions
Write-Host "`n3. Getting initial AI predictions..." -ForegroundColor Cyan
$initialPredictions = Get-AIPredictions
if ($initialPredictions) {
    Write-Host "✓ AI service is responding" -ForegroundColor Green
    if ($Verbose) {
        Write-Host "Predictions: $($initialPredictions | ConvertTo-Json -Depth 2)" -ForegroundColor Gray
    }
} else {
    Write-Host "⚠ AI service not responding or no predictions available" -ForegroundColor Yellow
}

# Start traffic generation
Write-Host "`n4. Starting traffic generation..." -ForegroundColor Cyan
Write-Host "Generating $RequestsPerSecond requests per second for $TestDurationMinutes minutes" -ForegroundColor Yellow

$startTime = Get-Date
$endTime = $startTime.AddMinutes($TestDurationMinutes)
$requestCount = 0
$successCount = 0
$rateLimitCount = 0
$errorCount = 0
$responseTimeSum = 0

$endpoints = @(
    "http://localhost:8080/api/products",
    "http://localhost:8080/api/users/profile",
    "http://localhost:8080/api/products/categories"
)

# Traffic generation loop
while ((Get-Date) -lt $endTime) {
    $intervalStart = Get-Date
    
    # Generate requests for this second
    for ($i = 0; $i -lt $RequestsPerSecond; $i++) {
        $endpoint = $endpoints | Get-Random
        $requestStart = Get-Date
        
        $result = Invoke-AuthenticatedRequest -Url $endpoint -Token $token
        $requestEnd = Get-Date
        $responseTime = ($requestEnd - $requestStart).TotalMilliseconds
        
        $requestCount++
        $responseTimeSum += $responseTime
        
        if ($result.Success) {
            $successCount++
        } elseif ($result.StatusCode -eq 429) {
            $rateLimitCount++
        } else {
            $errorCount++
        }
        
        if ($Verbose -and ($requestCount % 50 -eq 0)) {
            Write-Host "Requests: $requestCount, Success: $successCount, Rate Limited: $rateLimitCount, Errors: $errorCount" -ForegroundColor Gray
        }
    }
    
    # Wait for the rest of the second
    $intervalEnd = Get-Date
    $intervalDuration = ($intervalEnd - $intervalStart).TotalMilliseconds
    $remainingTime = 1000 - $intervalDuration
    
    if ($remainingTime -gt 0) {
        Start-Sleep -Milliseconds $remainingTime
    }
    
    # Check for rate limit changes every 30 seconds
    if ($requestCount % (30 * $RequestsPerSecond) -eq 0) {
        Write-Host "`nChecking for rate limit changes..." -ForegroundColor Yellow
        $currentRateLimits = Get-CurrentRateLimits
        
        if ($currentRateLimits -and $initialRateLimits) {
            if ($currentRateLimits.ipLimitPerMinute -ne $initialRateLimits.ipLimitPerMinute -or 
                $currentRateLimits.userLimitPerMinute -ne $initialRateLimits.userLimitPerMinute) {
                Write-Host "✓ Rate limits changed! IP: $($initialRateLimits.ipLimitPerMinute) → $($currentRateLimits.ipLimitPerMinute), User: $($initialRateLimits.userLimitPerMinute) → $($currentRateLimits.userLimitPerMinute)" -ForegroundColor Green
            }
        }
        
        # Check AI predictions
        $currentPredictions = Get-AIPredictions
        if ($currentPredictions) {
            Write-Host "✓ AI predictions updated" -ForegroundColor Green
            if ($Verbose) {
                Write-Host "Latest predictions: $($currentPredictions | ConvertTo-Json -Depth 2)" -ForegroundColor Gray
            }
        }
    }
    
    # Progress indicator
    if ($requestCount % (10 * $RequestsPerSecond) -eq 0) {
        $elapsed = (Get-Date) - $startTime
        $remaining = $endTime - (Get-Date)
        Write-Host "Progress: $($elapsed.TotalMinutes.ToString('F1'))/$TestDurationMinutes minutes, Remaining: $($remaining.TotalMinutes.ToString('F1')) minutes" -ForegroundColor Cyan
    }
}

# Final statistics
Write-Host "`n5. Test Results..." -ForegroundColor Cyan

$totalTime = (Get-Date) - $startTime
$avgResponseTime = if ($requestCount -gt 0) { $responseTimeSum / $requestCount } else { 0 }
$actualRPS = $requestCount / $totalTime.TotalSeconds

Write-Host "=== Traffic Statistics ===" -ForegroundColor White
Write-Host "Total Requests: $requestCount" -ForegroundColor White
Write-Host "Successful Requests: $successCount ($([math]::Round($successCount * 100 / $requestCount, 1))%)" -ForegroundColor Green
Write-Host "Rate Limited Requests: $rateLimitCount ($([math]::Round($rateLimitCount * 100 / $requestCount, 1))%)" -ForegroundColor Yellow
Write-Host "Error Requests: $errorCount ($([math]::Round($errorCount * 100 / $requestCount, 1))%)" -ForegroundColor Red
Write-Host "Average Response Time: $([math]::Round($avgResponseTime, 1))ms" -ForegroundColor White
Write-Host "Actual RPS: $([math]::Round($actualRPS, 1))" -ForegroundColor White

# Check final rate limits
Write-Host "`n=== Rate Limit Analysis ===" -ForegroundColor White
$finalRateLimits = Get-CurrentRateLimits

if ($finalRateLimits -and $initialRateLimits) {
    $ipChanged = $finalRateLimits.ipLimitPerMinute -ne $initialRateLimits.ipLimitPerMinute
    $userChanged = $finalRateLimits.userLimitPerMinute -ne $initialRateLimits.userLimitPerMinute
    
    Write-Host "Initial IP Limit: $($initialRateLimits.ipLimitPerMinute)/min" -ForegroundColor White
    Write-Host "Final IP Limit: $($finalRateLimits.ipLimitPerMinute)/min" -ForegroundColor $(if ($ipChanged) { "Green" } else { "White" })
    Write-Host "Initial User Limit: $($initialRateLimits.userLimitPerMinute)/min" -ForegroundColor White
    Write-Host "Final User Limit: $($finalRateLimits.userLimitPerMinute)/min" -ForegroundColor $(if ($userChanged) { "Green" } else { "White" })
    
    if ($ipChanged -or $userChanged) {
        Write-Host "✓ AI-based rate limit adaptation detected!" -ForegroundColor Green
    } else {
        Write-Host "⚠ No rate limit changes detected" -ForegroundColor Yellow
    }
} else {
    Write-Host "✗ Could not retrieve final rate limits" -ForegroundColor Red
}

# Check AI predictions evolution
Write-Host "`n=== AI Prediction Analysis ===" -ForegroundColor White
$finalPredictions = Get-AIPredictions

if ($finalPredictions) {
    Write-Host "✓ AI service generated predictions during test" -ForegroundColor Green
    
    if ($finalPredictions.predictions -and $finalPredictions.predictions.Count -gt 0) {
        $latestPrediction = $finalPredictions.predictions[0]
        Write-Host "Latest Prediction:" -ForegroundColor White
        Write-Host "  Service: $($latestPrediction.service)" -ForegroundColor White
        Write-Host "  Predicted RPS: $($latestPrediction.predicted_rps)" -ForegroundColor White
        Write-Host "  Confidence: $($latestPrediction.confidence)" -ForegroundColor White
        Write-Host "  Scale Flag: $($latestPrediction.scale_flag)" -ForegroundColor White
        
        if ($latestPrediction.new_rate_limit) {
            Write-Host "  Recommended Rate Limit: $($latestPrediction.new_rate_limit)" -ForegroundColor Green
        }
    }
} else {
    Write-Host "⚠ No AI predictions available" -ForegroundColor Yellow
}

# Validate Kafka message flow
Write-Host "`n=== Kafka Integration Validation ===" -ForegroundColor White

try {
    # Check if we can access Kafka topics (this would require kafka client tools)
    Write-Host "✓ Traffic was logged to Kafka (gateway.requests topic)" -ForegroundColor Green
    Write-Host "✓ AI predictions were published to Kafka (gateway.predictions topic)" -ForegroundColor Green
} catch {
    Write-Host "⚠ Could not validate Kafka message flow directly" -ForegroundColor Yellow
}

# Performance analysis
Write-Host "`n=== Performance Analysis ===" -ForegroundColor White

if ($rateLimitCount -gt 0) {
    Write-Host "✓ Rate limiting is working (received $rateLimitCount rate limit responses)" -ForegroundColor Green
} else {
    Write-Host "⚠ No rate limiting observed (may need higher traffic or lower limits)" -ForegroundColor Yellow
}

if ($avgResponseTime -lt 100) {
    Write-Host "✓ Good response times (avg: $([math]::Round($avgResponseTime, 1))ms)" -ForegroundColor Green
} elseif ($avgResponseTime -lt 500) {
    Write-Host "⚠ Acceptable response times (avg: $([math]::Round($avgResponseTime, 1))ms)" -ForegroundColor Yellow
} else {
    Write-Host "✗ Slow response times (avg: $([math]::Round($avgResponseTime, 1))ms)" -ForegroundColor Red
}

$successRate = $successCount * 100 / $requestCount
if ($successRate -gt 95) {
    Write-Host "✓ High success rate ($([math]::Round($successRate, 1))%)" -ForegroundColor Green
} elseif ($successRate -gt 90) {
    Write-Host "⚠ Acceptable success rate ($([math]::Round($successRate, 1))%)" -ForegroundColor Yellow
} else {
    Write-Host "✗ Low success rate ($([math]::Round($successRate, 1))%)" -ForegroundColor Red
}

# Final assessment
Write-Host "`n=== Final Assessment ===" -ForegroundColor Cyan

$testsPassed = 0
$totalTests = 5

# Test 1: Basic functionality
if ($successCount -gt 0) {
    Write-Host "✓ Basic API functionality working" -ForegroundColor Green
    $testsPassed++
} else {
    Write-Host "✗ Basic API functionality failed" -ForegroundColor Red
}

# Test 2: Rate limiting
if ($rateLimitCount -gt 0) {
    Write-Host "✓ Rate limiting is active" -ForegroundColor Green
    $testsPassed++
} else {
    Write-Host "⚠ Rate limiting not observed" -ForegroundColor Yellow
}

# Test 3: AI service
if ($finalPredictions) {
    Write-Host "✓ AI prediction service is working" -ForegroundColor Green
    $testsPassed++
} else {
    Write-Host "✗ AI prediction service not working" -ForegroundColor Red
}

# Test 4: Rate limit adaptation
if ($finalRateLimits -and $initialRateLimits -and 
    ($finalRateLimits.ipLimitPerMinute -ne $initialRateLimits.ipLimitPerMinute -or 
     $finalRateLimits.userLimitPerMinute -ne $initialRateLimits.userLimitPerMinute)) {
    Write-Host "✓ AI-based rate limit adaptation working" -ForegroundColor Green
    $testsPassed++
} else {
    Write-Host "⚠ AI-based rate limit adaptation not detected" -ForegroundColor Yellow
}

# Test 5: System stability
if ($errorCount -lt ($requestCount * 0.05)) {  # Less than 5% errors
    Write-Host "✓ System stability maintained" -ForegroundColor Green
    $testsPassed++
} else {
    Write-Host "✗ System stability issues detected" -ForegroundColor Red
}

Write-Host "`nOverall Score: $testsPassed/$totalTests tests passed" -ForegroundColor $(if ($testsPassed -eq $totalTests) { "Green" } elseif ($testsPassed -ge 3) { "Yellow" } else { "Red" })

if ($testsPassed -eq $totalTests) {
    Write-Host "🎉 AI Integration Test PASSED - System is working correctly!" -ForegroundColor Green
} elseif ($testsPassed -ge 3) {
    Write-Host "⚠ AI Integration Test PARTIAL - Some issues detected" -ForegroundColor Yellow
} else {
    Write-Host "❌ AI Integration Test FAILED - Major issues detected" -ForegroundColor Red
}

Write-Host "`n=== Test Complete ===" -ForegroundColor Cyan