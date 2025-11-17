#!/usr/bin/env pwsh

# Integration Test Runner Script for Windows PowerShell
# This script helps run the comprehensive integration tests

param(
    [string]$TestClass = "all",
    [switch]$SkipServiceCheck = $false,
    [switch]$Verbose = $false
)

Write-Host "=== Intelligent API Gateway Integration Test Runner ===" -ForegroundColor Green

# Function to check if a service is running
function Test-ServiceHealth {
    param([string]$Url, [string]$ServiceName)
    
    try {
        $response = Invoke-RestMethod -Uri $Url -Method Get -TimeoutSec 5
        if ($response.status -eq "UP") {
            Write-Host "✓ $ServiceName is healthy" -ForegroundColor Green
            return $true
        } else {
            Write-Host "✗ $ServiceName is not healthy: $($response.status)" -ForegroundColor Red
            return $false
        }
    } catch {
        Write-Host "✗ $ServiceName is not accessible at $Url" -ForegroundColor Red
        return $false
    }
}

# Check service health unless skipped
if (-not $SkipServiceCheck) {
    Write-Host "`nChecking service health..." -ForegroundColor Yellow
    
    $services = @(
        @{ Name = "Gateway"; Url = "http://localhost:8080/actuator/health" },
        @{ Name = "User Service"; Url = "http://localhost:8081/actuator/health" },
        @{ Name = "Product Service"; Url = "http://localhost:8082/actuator/health" },
        @{ Name = "Order Service"; Url = "http://localhost:8083/actuator/health" }
    )
    
    $allHealthy = $true
    foreach ($service in $services) {
        if (-not (Test-ServiceHealth -Url $service.Url -ServiceName $service.Name)) {
            $allHealthy = $false
        }
    }
    
    if (-not $allHealthy) {
        Write-Host "`nWarning: Some services are not healthy. Tests may fail." -ForegroundColor Yellow
        Write-Host "To skip this check, use the -SkipServiceCheck flag." -ForegroundColor Yellow
        
        $continue = Read-Host "`nDo you want to continue anyway? (y/N)"
        if ($continue -ne "y" -and $continue -ne "Y") {
            Write-Host "Exiting..." -ForegroundColor Red
            exit 1
        }
    } else {
        Write-Host "All services are healthy!" -ForegroundColor Green
    }
}

# Determine which tests to run
$testCommand = "./mvnw test"
$verboseFlag = if ($Verbose) { "" } else { "-q" }

switch ($TestClass.ToLower()) {
    "all" {
        Write-Host "`nRunning all integration tests..." -ForegroundColor Yellow
        $testCommand += " -Dtest=`"com.apigateway.integration.**`" $verboseFlag"
    }
    "comprehensive" {
        Write-Host "`nRunning comprehensive integration tests..." -ForegroundColor Yellow
        $testCommand += " -Dtest=ComprehensiveIntegrationTest $verboseFlag"
    }
    "load" {
        Write-Host "`nRunning load testing integration tests..." -ForegroundColor Yellow
        $testCommand += " -Dtest=LoadTestingIntegrationTest $verboseFlag"
    }
    "prediction" {
        Write-Host "`nRunning prediction integration tests..." -ForegroundColor Yellow
        $testCommand += " -Dtest=PredictionIntegrationTest $verboseFlag"
    }
    "suite" {
        Write-Host "`nRunning integration test suite..." -ForegroundColor Yellow
        $testCommand += " -Dtest=IntegrationTestSuite $verboseFlag"
    }
    default {
        Write-Host "`nRunning specific test class: $TestClass..." -ForegroundColor Yellow
        $testCommand += " -Dtest=$TestClass $verboseFlag"
    }
}

# Run the tests
Write-Host "`nExecuting: $testCommand" -ForegroundColor Cyan
Write-Host "==========================================`n" -ForegroundColor Cyan

$startTime = Get-Date
Invoke-Expression $testCommand
$exitCode = $LASTEXITCODE
$endTime = Get-Date
$duration = $endTime - $startTime

Write-Host "`n==========================================" -ForegroundColor Cyan
if ($exitCode -eq 0) {
    Write-Host "✓ Integration tests completed successfully!" -ForegroundColor Green
} else {
    Write-Host "✗ Integration tests failed with exit code: $exitCode" -ForegroundColor Red
}

Write-Host "Test duration: $($duration.TotalSeconds) seconds" -ForegroundColor Cyan

# Usage information
Write-Host "`nUsage examples:" -ForegroundColor Yellow
Write-Host "  .\run-integration-tests.ps1                    # Run all tests"
Write-Host "  .\run-integration-tests.ps1 -TestClass comprehensive  # Run comprehensive tests"
Write-Host "  .\run-integration-tests.ps1 -TestClass load           # Run load tests"
Write-Host "  .\run-integration-tests.ps1 -SkipServiceCheck         # Skip health checks"
Write-Host "  .\run-integration-tests.ps1 -Verbose                  # Verbose output"

exit $exitCode