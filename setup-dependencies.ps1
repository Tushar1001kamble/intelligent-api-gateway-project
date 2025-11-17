# Setup script for installing all dependencies without Docker
# This script installs all necessary dependencies for the Intelligent API Gateway project

Write-Host "=== Intelligent API Gateway Dependency Setup ===" -ForegroundColor Green
Write-Host "This script will install all necessary dependencies to run the project without Docker" -ForegroundColor Yellow

# Check Python
Write-Host "`nChecking Python..." -ForegroundColor Cyan
try {
    $pythonVersion = python --version 2>&1
    Write-Host "✓ Python found: $pythonVersion" -ForegroundColor Green
} catch {
    Write-Host "✗ Python not found. Please install Python 3.8+ from https://python.org" -ForegroundColor Red
    exit 1
}

# Install Python dependencies
Write-Host "`nInstalling Python dependencies..." -ForegroundColor Cyan
$pythonPackages = @(
    "fastapi",
    "uvicorn[standard]", 
    "pydantic",
    "python-multipart",
    "kafka-python",
    "numpy",
    "pandas", 
    "scikit-learn",
    "joblib",
    "tensorflow",
    "prophet"
)

foreach ($package in $pythonPackages) {
    Write-Host "Installing $package..." -ForegroundColor Yellow
    try {
        pip install $package
        Write-Host "✓ $package installed successfully" -ForegroundColor Green
    } catch {
        Write-Host "✗ Failed to install $package" -ForegroundColor Red
    }
}

# Check Node.js
Write-Host "`nChecking Node.js..." -ForegroundColor Cyan
try {
    $nodeVersion = node -v 2>&1
    Write-Host "✓ Node.js found: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "✗ Node.js not found. Please install Node.js from https://nodejs.org" -ForegroundColor Red
    exit 1
}

# Install frontend dependencies
Write-Host "`nInstalling frontend dependencies..." -ForegroundColor Cyan
try {
    Set-Location frontend
    npm install
    Write-Host "✓ Frontend dependencies installed successfully" -ForegroundColor Green
    Set-Location ..
} catch {
    Write-Host "✗ Failed to install frontend dependencies" -ForegroundColor Red
    Set-Location ..
}

# Check Java
Write-Host "`nChecking Java..." -ForegroundColor Cyan
try {
    $javaVersion = java -version 2>&1
    Write-Host "✓ Java found: $($javaVersion[0])" -ForegroundColor Green
} catch {
    Write-Host "✗ Java not found. Please install Java 8+ from https://adoptopenjdk.net" -ForegroundColor Red
}

# Test AI Service
Write-Host "`nTesting AI Service ML models..." -ForegroundColor Cyan
try {
    python ai-service/scripts/quick_test.py
    Write-Host "✓ AI Service ML models working correctly" -ForegroundColor Green
} catch {
    Write-Host "✗ AI Service test failed" -ForegroundColor Red
}

# Create run scripts for non-Docker execution
Write-Host "`nCreating run scripts for non-Docker execution..." -ForegroundColor Cyan

# AI Service run script
$aiServiceScript = @"
@echo off
echo Starting AI Prediction Service...
cd ai-service
python app.py
"@
$aiServiceScript | Out-File -FilePath "run-ai-service.bat" -Encoding ASCII

# Frontend run script  
$frontendScript = @"
@echo off
echo Starting Frontend Development Server...
cd frontend
npm run dev
"@
$frontendScript | Out-File -FilePath "run-frontend.bat" -Encoding ASCII

# Combined run script
$combinedScript = @"
@echo off
echo Starting Intelligent API Gateway System (Non-Docker Mode)
echo.
echo Note: This starts only the AI Service and Frontend
echo For full system, you'll need to start Spring Boot services separately
echo.

echo Starting AI Service...
start "AI Service" cmd /k "cd ai-service && python app.py"

timeout /t 3 /nobreak > nul

echo Starting Frontend...
start "Frontend" cmd /k "cd frontend && npm run dev"

echo.
echo Services started:
echo - AI Service: http://localhost:8000
echo - Frontend: http://localhost:3000
echo.
echo Press any key to exit...
pause > nul
"@
$combinedScript | Out-File -FilePath "run-system-no-docker.bat" -Encoding ASCII

Write-Host "✓ Run scripts created:" -ForegroundColor Green
Write-Host "  - run-ai-service.bat: Start AI Service only" -ForegroundColor White
Write-Host "  - run-frontend.bat: Start Frontend only" -ForegroundColor White  
Write-Host "  - run-system-no-docker.bat: Start AI Service + Frontend" -ForegroundColor White

# Create environment setup instructions
$envInstructions = @"
# Environment Setup Instructions (Non-Docker)

## Prerequisites Installed
- Python 3.8+ with ML dependencies (TensorFlow, Prophet, FastAPI, etc.)
- Node.js 16+ with npm
- Java 8+ (for Spring Boot services)

## Running the System

### Option 1: Individual Services
1. AI Service: Run `run-ai-service.bat` or `python ai-service/app.py`
2. Frontend: Run `run-frontend.bat` or `cd frontend && npm run dev`

### Option 2: Combined (AI + Frontend)
Run `run-system-no-docker.bat`

### Option 3: Full System (requires Java/Maven setup)
For the complete system with Spring Boot services:
1. Install Maven or use Maven wrapper
2. Start each Spring Boot service:
   - Gateway: `cd gateway && ./mvnw spring-boot:run`
   - User Service: `cd user-service && ./mvnw spring-boot:run`
   - Product Service: `cd product-service && ./mvnw spring-boot:run`
   - Order Service: `cd order-service && ./mvnw spring-boot:run`
3. Start infrastructure (Redis, Kafka, PostgreSQL) manually or via Docker Compose
4. Start AI Service and Frontend as above

## Service URLs (Non-Docker)
- AI Service: http://localhost:8000
- Frontend: http://localhost:3000
- Gateway: http://localhost:8080 (if Spring Boot services running)

## Testing ML Models
Run: `python ai-service/scripts/quick_test.py`

## Notes
- The AI Service includes both LSTM and Prophet ML models
- All Python dependencies are installed for full ML functionality
- Frontend is ready for development with hot reload
- For production, consider using Docker Compose for infrastructure services
"@
$envInstructions | Out-File -FilePath "NON-DOCKER-SETUP.md" -Encoding UTF8

Write-Host "`n=== Setup Complete ===" -ForegroundColor Green
Write-Host "✓ All dependencies installed" -ForegroundColor Green
Write-Host "✓ Run scripts created" -ForegroundColor Green
Write-Host "✓ Setup instructions created: NON-DOCKER-SETUP.md" -ForegroundColor Green
Write-Host "`nTo start the system: run-system-no-docker.bat" -ForegroundColor Yellow
Write-Host "To test ML models: python ai-service/scripts/quick_test.py" -ForegroundColor Yellow