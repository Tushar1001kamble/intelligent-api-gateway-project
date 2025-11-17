#!/usr/bin/env pwsh

# =====================================================
# Login System Test Script
# =====================================================

Write-Host "=== Testing Login System ===" -ForegroundColor Cyan

# Function to test API endpoint
function Test-ApiEndpoint {
    param(
        [string]$Url,
        [string]$Method = "GET",
        [hashtable]$Body = @{},
        [string]$Description
    )
    
    Write-Host "Testing: $Description" -ForegroundColor Yellow
    
    try {
        $headers = @{
            "Content-Type" = "application/json"
        }
        
        if ($Method -eq "POST" -and $Body.Count -gt 0) {
            $jsonBody = $Body | ConvertTo-Json
            $response = Invoke-RestMethod -Uri $Url -Method $Method -Body $jsonBody -Headers $headers -TimeoutSec 10
        } else {
            $response = Invoke-RestMethod -Uri $Url -Method $Method -Headers $headers -TimeoutSec 10
        }
        
        Write-Host "✅ $Description - Success" -ForegroundColor Green
        return $response
    } catch {
        Write-Host "❌ $Description - Failed: $($_.Exception.Message)" -ForegroundColor Red
        return $null
    }
}

# Test service health
Write-Host "`n=== Testing Service Health ===" -ForegroundColor Cyan

$userServiceHealth = Test-ApiEndpoint -Url "http://localhost:8081/api/users/health" -Description "User Service Health"
$frontendHealth = Test-ApiEndpoint -Url "http://localhost:3000" -Description "Frontend Accessibility"

# Test user registration
Write-Host "`n=== Testing User Registration ===" -ForegroundColor Cyan

$registerData = @{
    username = "testuser$(Get-Random -Maximum 1000)"
    email = "test$(Get-Random -Maximum 1000)@example.com"
    password = "testpass123"
    firstName = "Test"
    lastName = "User"
}

$registerResponse = Test-ApiEndpoint -Url "http://localhost:8081/api/users/register" -Method "POST" -Body $registerData -Description "User Registration"

if ($registerResponse) {
    Write-Host "Registration successful. Token received: $($registerResponse.token.Substring(0, 20))..." -ForegroundColor Green
}

# Test user login with demo credentials
Write-Host "`n=== Testing User Login ===" -ForegroundColor Cyan

$loginData = @{
    username = "admin@apigateway.com"
    password = "admin123"
}

$loginResponse = Test-ApiEndpoint -Url "http://localhost:8081/api/users/login" -Method "POST" -Body $loginData -Description "Admin Login"

if ($loginResponse) {
    Write-Host "Login successful. User: $($loginResponse.user.username)" -ForegroundColor Green
    
    # Test token validation
    Write-Host "`n=== Testing Token Validation ===" -ForegroundColor Cyan
    
    $tokenData = @{
        token = $loginResponse.token
    }
    
    $tokenResponse = Test-ApiEndpoint -Url "http://localhost:8081/api/users/validate-token" -Method "POST" -Body $tokenData -Description "Token Validation"
    
    if ($tokenResponse -and $tokenResponse.valid) {
        Write-Host "Token validation successful. User: $($tokenResponse.user.username)" -ForegroundColor Green
    }
}

# Test login with email
Write-Host "`n=== Testing Email Login ===" -ForegroundColor Cyan

$emailLoginData = @{
    username = "admin@apigateway.com"  # Using email as username
    password = "admin123"
}

$emailLoginResponse = Test-ApiEndpoint -Url "http://localhost:8081/api/users/login" -Method "POST" -Body $emailLoginData -Description "Email-based Login"

# Summary
Write-Host "`n=== Test Summary ===" -ForegroundColor Cyan

$tests = @(
    @{ Name = "User Service Health"; Result = $userServiceHealth -ne $null },
    @{ Name = "Frontend Accessibility"; Result = $frontendHealth -ne $null },
    @{ Name = "User Registration"; Result = $registerResponse -ne $null },
    @{ Name = "Admin Login"; Result = $loginResponse -ne $null },
    @{ Name = "Token Validation"; Result = $tokenResponse -ne $null -and $tokenResponse.valid },
    @{ Name = "Email Login"; Result = $emailLoginResponse -ne $null }
)

$passedTests = ($tests | Where-Object { $_.Result }).Count
$totalTests = $tests.Count

Write-Host "`nTest Results: $passedTests/$totalTests passed" -ForegroundColor $(if ($passedTests -eq $totalTests) { "Green" } else { "Yellow" })

foreach ($test in $tests) {
    $status = if ($test.Result) { "✅ PASS" } else { "❌ FAIL" }
    $color = if ($test.Result) { "Green" } else { "Red" }
    Write-Host "  $status - $($test.Name)" -ForegroundColor $color
}

if ($passedTests -eq $totalTests) {
    Write-Host "`n🎉 All tests passed! Login system is working correctly." -ForegroundColor Green
    Write-Host "You can now access the frontend at: http://localhost:3000" -ForegroundColor Cyan
} else {
    Write-Host "`n⚠️  Some tests failed. Please check the service logs." -ForegroundColor Yellow
}