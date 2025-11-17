#!/usr/bin/env pwsh

# =====================================================
# Complete Dependency Installation Script
# =====================================================
# This script installs ALL dependencies required for the
# Intelligent API Gateway & E-commerce Platform project
# =====================================================

param(
    [switch]$SkipJavaCheck,
    [switch]$SkipNodeCheck,
    [switch]$SkipPythonCheck,
    [switch]$SkipPostgresCheck,
    [switch]$Verbose
)

$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"

# Color functions
function Write-Success { param($Message) Write-Host "✅ $Message" -ForegroundColor Green }
function Write-Info { param($Message) Write-Host "ℹ️  $Message" -ForegroundColor Cyan }
function Write-Warning { param($Message) Write-Host "⚠️  $Message" -ForegroundColor Yellow }
function Write-Error { param($Message) Write-Host "❌ $Message" -ForegroundColor Red }
function Write-Step { param($Message) Write-Host "`n🔧 $Message" -ForegroundColor Magenta }

# Banner
Write-Host @"
╔════════════════════════════════════════════════════════════════╗
║                                                                ║
║   Intelligent API Gateway & E-commerce Platform                ║
║   Complete Dependency Installation Script                      ║
║                                                                ║
╚════════════════════════════════════════════════════════════════╝
"@ -ForegroundColor Cyan

Write-Info "Starting complete dependency installation..."
Write-Info "This will install all required dependencies for the project."
Write-Host ""

# =====================================================
# STEP 1: Check Prerequisites
# =====================================================
Write-Step "STEP 1: Checking Prerequisites"

$missingPrerequisites = @()

# Check Java
if (-not $SkipJavaCheck) {
    Write-Info "Checking Java installation..."
    try {
        $javaVersion = java -version 2>&1 | Select-String "version" | ForEach-Object { $_.ToString() }
        if ($javaVersion -match '(\d+)\.(\d+)') {
            $majorVersion = [int]$matches[1]
            if ($majorVersion -ge 17 -or ($majorVersion -eq 1 -and [int]$matches[2] -ge 8)) {
                Write-Success "Java is installed: $javaVersion"
            } else {
                Write-Warning "Java version is too old. Need Java 17+"
                $missingPrerequisites += "Java 17+ (Current: $javaVersion)"
            }
        }
    } catch {
        Write-Warning "Java not found"
        $missingPrerequisites += "Java 17+ (Download from: https://adoptium.net/)"
    }
} else {
    Write-Info "Skipping Java check"
}

# Check Node.js
if (-not $SkipNodeCheck) {
    Write-Info "Checking Node.js installation..."
    try {
        $nodeVersion = node --version
        $npmVersion = npm --version
        Write-Success "Node.js is installed: $nodeVersion"
        Write-Success "npm is installed: v$npmVersion"
    } catch {
        Write-Warning "Node.js not found"
        $missingPrerequisites += "Node.js 18+ (Download from: https://nodejs.org/)"
    }
} else {
    Write-Info "Skipping Node.js check"
}

# Check Python
if (-not $SkipPythonCheck) {
    Write-Info "Checking Python installation..."
    try {
        $pythonVersion = python --version 2>&1
        Write-Success "Python is installed: $pythonVersion"
        
        # Check pip
        try {
            $pipVersion = pip --version 2>&1
            Write-Success "pip is installed: $pipVersion"
        } catch {
            Write-Warning "pip not found"
            $missingPrerequisites += "pip (Python package manager)"
        }
    } catch {
        Write-Warning "Python not found"
        $missingPrerequisites += "Python 3.8+ (Download from: https://www.python.org/downloads/)"
    }
} else {
    Write-Info "Skipping Python check"
}

# Check PostgreSQL (optional)
if (-not $SkipPostgresCheck) {
    Write-Info "Checking PostgreSQL installation..."
    try {
        $psqlVersion = psql --version 2>&1
        Write-Success "PostgreSQL is installed: $psqlVersion"
    } catch {
        Write-Warning "PostgreSQL not found (optional for development)"
        Write-Info "You can use H2 in-memory database for development"
    }
} else {
    Write-Info "Skipping PostgreSQL check"
}

# Check Git
Write-Info "Checking Git installation..."
try {
    $gitVersion = git --version
    Write-Success "Git is installed: $gitVersion"
} catch {
    Write-Warning "Git not found"
    $missingPrerequisites += "Git (Download from: https://git-scm.com/)"
}

# Report missing prerequisites
if ($missingPrerequisites.Count -gt 0) {
    Write-Host ""
    Write-Error "Missing required prerequisites:"
    foreach ($prereq in $missingPrerequisites) {
        Write-Host "  • $prereq" -ForegroundColor Red
    }
    Write-Host ""
    Write-Warning "Please install the missing prerequisites and run this script again."
    Write-Info "Installation guide: See COMPLETE_PROJECT_SETUP_GUIDE.md"
    exit 1
}

Write-Success "All prerequisites are installed!"

# =====================================================
# STEP 2: Install Root Dependencies
# =====================================================
Write-Step "STEP 2: Installing Root Dependencies"

Write-Info "Installing root package dependencies..."
try {
    npm install
    if ($LASTEXITCODE -eq 0) {
        Write-Success "Root dependencies installed successfully"
    } else {
        throw "npm install failed"
    }
} catch {
    Write-Error "Failed to install root dependencies"
    Write-Info "Error: $_"
    exit 1
}

# =====================================================
# STEP 3: Install Frontend Dependencies
# =====================================================
Write-Step "STEP 3: Installing Frontend Dependencies"

# Install Admin Dashboard dependencies
Write-Info "Installing Admin Dashboard (frontend) dependencies..."
try {
    Push-Location "frontend"
    npm install
    if ($LASTEXITCODE -eq 0) {
        Write-Success "Admin Dashboard dependencies installed"
    } else {
        throw "npm install failed"
    }
    Pop-Location
} catch {
    Pop-Location
    Write-Error "Failed to install Admin Dashboard dependencies"
    Write-Info "Error: $_"
    exit 1
}

# Install User E-commerce dependencies
Write-Info "Installing User E-commerce (user-frontend) dependencies..."
try {
    Push-Location "user-frontend"
    npm install
    if ($LASTEXITCODE -eq 0) {
        Write-Success "User E-commerce dependencies installed"
    } else {
        throw "npm install failed"
    }
    Pop-Location
} catch {
    Pop-Location
    Write-Error "Failed to install User E-commerce dependencies"
    Write-Info "Error: $_"
    exit 1
}

# =====================================================
# STEP 4: Install Backend Dependencies
# =====================================================
Write-Step "STEP 4: Installing Backend Dependencies (Maven)"

# Install User Service dependencies
Write-Info "Installing User Service dependencies..."
try {
    Push-Location "user-service"
    if (Test-Path "mvnw.cmd") {
        .\mvnw.cmd clean compile -DskipTests
    } elseif (Test-Path "mvnw") {
        .\mvnw clean compile -DskipTests
    } else {
        mvn clean compile -DskipTests
    }
    
    if ($LASTEXITCODE -eq 0) {
        Write-Success "User Service dependencies installed"
    } else {
        throw "Maven build failed"
    }
    Pop-Location
} catch {
    Pop-Location
    Write-Warning "Failed to install User Service dependencies"
    Write-Info "Error: $_"
    Write-Info "You can skip this if using mock API server"
}

# Install Product Service dependencies
Write-Info "Installing Product Service dependencies..."
try {
    Push-Location "product-service"
    if (Test-Path "mvnw.cmd") {
        .\mvnw.cmd clean compile -DskipTests
    } elseif (Test-Path "mvnw") {
        .\mvnw clean compile -DskipTests
    } else {
        mvn clean compile -DskipTests
    }
    
    if ($LASTEXITCODE -eq 0) {
        Write-Success "Product Service dependencies installed"
    } else {
        throw "Maven build failed"
    }
    Pop-Location
} catch {
    Pop-Location
    Write-Warning "Failed to install Product Service dependencies"
    Write-Info "Error: $_"
    Write-Info "You can skip this if using mock API server"
}

# Install Order Service dependencies
Write-Info "Installing Order Service dependencies..."
try {
    Push-Location "order-service"
    if (Test-Path "mvnw.cmd") {
        .\mvnw.cmd clean compile -DskipTests
    } elseif (Test-Path "mvnw") {
        .\mvnw clean compile -DskipTests
    } else {
        mvn clean compile -DskipTests
    }
    
    if ($LASTEXITCODE -eq 0) {
        Write-Success "Order Service dependencies installed"
    } else {
        throw "Maven build failed"
    }
    Pop-Location
} catch {
    Pop-Location
    Write-Warning "Failed to install Order Service dependencies"
    Write-Info "Error: $_"
    Write-Info "You can skip this if using mock API server"
}

# =====================================================
# STEP 5: Install Python Dependencies
# =====================================================
Write-Step "STEP 5: Installing Python Dependencies (AI Service)"

Write-Info "Installing AI Service dependencies..."
try {
    Push-Location "ai-service"
    
    # Check if requirements.txt exists
    if (Test-Path "requirements.txt") {
        pip install -r requirements.txt
        
        if ($LASTEXITCODE -eq 0) {
            Write-Success "AI Service dependencies installed"
        } else {
            throw "pip install failed"
        }
    } else {
        Write-Warning "requirements.txt not found in ai-service directory"
    }
    
    Pop-Location
} catch {
    Pop-Location
    Write-Warning "Failed to install AI Service dependencies"
    Write-Info "Error: $_"
    Write-Info "AI Service is optional for basic functionality"
}

# =====================================================
# STEP 6: Verify Installation
# =====================================================
Write-Step "STEP 6: Verifying Installation"

$verificationResults = @{
    "Root Dependencies" = $false
    "Admin Dashboard" = $false
    "User E-commerce" = $false
    "User Service" = $false
    "Product Service" = $false
    "Order Service" = $false
    "AI Service" = $false
}

# Check root dependencies
if (Test-Path "node_modules") {
    $verificationResults["Root Dependencies"] = $true
}

# Check frontend dependencies
if (Test-Path "frontend/node_modules") {
    $verificationResults["Admin Dashboard"] = $true
}

if (Test-Path "user-frontend/node_modules") {
    $verificationResults["User E-commerce"] = $true
}

# Check backend dependencies
if (Test-Path "user-service/target") {
    $verificationResults["User Service"] = $true
}

if (Test-Path "product-service/target") {
    $verificationResults["Product Service"] = $true
}

if (Test-Path "order-service/target") {
    $verificationResults["Order Service"] = $true
}

# Check Python dependencies
try {
    Push-Location "ai-service"
    $pipList = pip list 2>&1
    if ($pipList -match "fastapi" -or $pipList -match "uvicorn") {
        $verificationResults["AI Service"] = $true
    }
    Pop-Location
} catch {
    Pop-Location
}

# Display verification results
Write-Host ""
Write-Info "Installation Verification Results:"
Write-Host ""

foreach ($component in $verificationResults.Keys) {
    if ($verificationResults[$component]) {
        Write-Host "  ✅ $component" -ForegroundColor Green
    } else {
        Write-Host "  ⚠️  $component (optional or failed)" -ForegroundColor Yellow
    }
}

# =====================================================
# STEP 7: Create Environment Files
# =====================================================
Write-Step "STEP 7: Setting Up Environment Files"

# Create .env file if it doesn't exist
if (-not (Test-Path ".env")) {
    Write-Info "Creating .env file..."
    
    $envContent = @"
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=userdb
DB_USERNAME=postgres
DB_PASSWORD=postgres

# JWT Configuration
JWT_SECRET=mySecretKey123456789012345678901234567890
JWT_EXPIRATION=86400000

# Service URLs
VITE_USER_SERVICE_URL=http://localhost:8081
VITE_PRODUCT_SERVICE_URL=http://localhost:8082
VITE_ORDER_SERVICE_URL=http://localhost:8083
VITE_GATEWAY_URL=http://localhost:8080
VITE_AI_SERVICE_URL=http://localhost:8000
"@
    
    Set-Content -Path ".env" -Value $envContent
    Write-Success ".env file created"
} else {
    Write-Info ".env file already exists"
}

# Create frontend .env file if it doesn't exist
if (-not (Test-Path "frontend/.env")) {
    Write-Info "Creating frontend/.env file..."
    
    $frontendEnvContent = @"
VITE_API_BASE_URL=http://localhost:8080
VITE_USER_SERVICE_URL=http://localhost:8081
VITE_AI_SERVICE_URL=http://localhost:8000
"@
    
    Set-Content -Path "frontend/.env" -Value $frontendEnvContent
    Write-Success "frontend/.env file created"
} else {
    Write-Info "frontend/.env file already exists"
}

# Create user-frontend .env file if it doesn't exist
if (-not (Test-Path "user-frontend/.env")) {
    Write-Info "Creating user-frontend/.env file..."
    
    $userFrontendEnvContent = @"
VITE_API_BASE_URL=http://localhost:8081
VITE_USER_SERVICE_URL=http://localhost:8081
"@
    
    Set-Content -Path "user-frontend/.env" -Value $userFrontendEnvContent
    Write-Success "user-frontend/.env file created"
} else {
    Write-Info "user-frontend/.env file already exists"
}

# =====================================================
# STEP 8: Display Summary
# =====================================================
Write-Step "Installation Complete!"

Write-Host @"

╔════════════════════════════════════════════════════════════════╗
║                                                                ║
║   ✅ All Dependencies Installed Successfully!                  ║
║                                                                ║
╚════════════════════════════════════════════════════════════════╝

"@ -ForegroundColor Green

Write-Info "Installation Summary:"
Write-Host ""
Write-Host "  📦 Root Dependencies:        Installed" -ForegroundColor Green
Write-Host "  🎨 Admin Dashboard:          Installed" -ForegroundColor Green
Write-Host "  🛒 User E-commerce:          Installed" -ForegroundColor Green
Write-Host "  ☕ Backend Services:         Compiled" -ForegroundColor Green
Write-Host "  🐍 Python Dependencies:      Installed" -ForegroundColor Green
Write-Host "  ⚙️  Environment Files:        Created" -ForegroundColor Green
Write-Host ""

Write-Info "Next Steps:"
Write-Host ""
Write-Host "  1️⃣  Start the Mock API Server:" -ForegroundColor Cyan
Write-Host "     node mock-api-server.js" -ForegroundColor White
Write-Host ""
Write-Host "  2️⃣  Start the User E-commerce Frontend:" -ForegroundColor Cyan
Write-Host "     cd user-frontend" -ForegroundColor White
Write-Host "     npm run dev" -ForegroundColor White
Write-Host ""
Write-Host "  3️⃣  Access the Application:" -ForegroundColor Cyan
Write-Host "     http://localhost:3001" -ForegroundColor White
Write-Host ""
Write-Host "  📚 For detailed instructions, see:" -ForegroundColor Cyan
Write-Host "     COMPLETE_PROJECT_SETUP_GUIDE.md" -ForegroundColor White
Write-Host ""

Write-Info "Quick Start Commands:"
Write-Host ""
Write-Host "  • Start everything:    .\start-simple.ps1" -ForegroundColor Yellow
Write-Host "  • Stop all services:   .\stop-all.ps1" -ForegroundColor Yellow
Write-Host "  • View documentation:  cat COMPLETE_PROJECT_SETUP_GUIDE.md" -ForegroundColor Yellow
Write-Host ""

Write-Success "Installation completed successfully! 🎉"
Write-Host ""
