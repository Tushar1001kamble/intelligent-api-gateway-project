# Verification script for the complete setup
Write-Host "=== Intelligent API Gateway Setup Verification ===" -ForegroundColor Green

$allPassed = $true

# Test Python
Write-Host "`nTesting Python..." -ForegroundColor Cyan
$pythonResult = python --version 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ Python: $pythonResult" -ForegroundColor Green
} else {
    Write-Host "✗ Python not found" -ForegroundColor Red
    $allPassed = $false
}

# Test Node.js
Write-Host "`nTesting Node.js..." -ForegroundColor Cyan
$nodeResult = node -v 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ Node.js: $nodeResult" -ForegroundColor Green
} else {
    Write-Host "✗ Node.js not found" -ForegroundColor Red
    $allPassed = $false
}

# Test Java
Write-Host "`nTesting Java..." -ForegroundColor Cyan
$javaResult = java -version 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ Java found" -ForegroundColor Green
} else {
    Write-Host "✗ Java not found" -ForegroundColor Red
}

# Test Python packages
Write-Host "`nTesting Python packages..." -ForegroundColor Cyan
$packages = @("fastapi", "tensorflow", "prophet", "pandas", "numpy")
foreach ($package in $packages) {
    $result = python -c "import $package; print('OK')" 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✓ $package" -ForegroundColor Green
    } else {
        Write-Host "✗ $package" -ForegroundColor Red
        $allPassed = $false
    }
}

# Test ML models
Write-Host "`nTesting ML models..." -ForegroundColor Cyan
$testResult = python ai-service/scripts/quick_test.py 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ ML models working correctly" -ForegroundColor Green
} else {
    Write-Host "✗ ML models test failed" -ForegroundColor Red
    $allPassed = $false
}

# Test frontend dependencies
Write-Host "`nTesting frontend..." -ForegroundColor Cyan
if (Test-Path "frontend/node_modules") {
    Write-Host "✓ Frontend dependencies installed" -ForegroundColor Green
} else {
    Write-Host "✗ Frontend dependencies missing" -ForegroundColor Red
    $allPassed = $false
}

# Check run scripts
Write-Host "`nChecking run scripts..." -ForegroundColor Cyan
$scripts = @("run-ai-service.bat", "run-frontend.bat", "run-system-no-docker.bat")
foreach ($script in $scripts) {
    if (Test-Path $script) {
        Write-Host "✓ $script" -ForegroundColor Green
    } else {
        Write-Host "✗ $script missing" -ForegroundColor Red
        $allPassed = $false
    }
}

# Summary
Write-Host "`n=== Verification Summary ===" -ForegroundColor Green
if ($allPassed) {
    Write-Host "✓ All tests passed! System is ready to use." -ForegroundColor Green
    Write-Host "`nTo start the system:" -ForegroundColor Yellow
    Write-Host "  npm run dev                    # Start AI service + Frontend" -ForegroundColor White
    Write-Host "  run-system-no-docker.bat      # Alternative startup method" -ForegroundColor White
    Write-Host "`nService URLs:" -ForegroundColor Yellow
    Write-Host "  AI Service: http://localhost:8000" -ForegroundColor White
    Write-Host "  Frontend:   http://localhost:3000" -ForegroundColor White
} else {
    Write-Host "✗ Some tests failed. Please check the errors above." -ForegroundColor Red
    Write-Host "Run setup-dependencies.ps1 to install missing dependencies." -ForegroundColor Yellow
}

Write-Host "`nPress any key to exit..." -ForegroundColor Gray
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")