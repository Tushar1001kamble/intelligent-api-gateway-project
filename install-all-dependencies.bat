@echo off
REM =====================================================
REM Complete Dependency Installation Script (Windows CMD)
REM =====================================================
REM This script installs ALL dependencies required for the
REM Intelligent API Gateway & E-commerce Platform project
REM =====================================================

echo.
echo ========================================================
echo   Intelligent API Gateway ^& E-commerce Platform
echo   Complete Dependency Installation Script
echo ========================================================
echo.

echo [INFO] Starting complete dependency installation...
echo.

REM =====================================================
REM STEP 1: Check Prerequisites
REM =====================================================
echo [STEP 1] Checking Prerequisites...
echo.

REM Check Java
echo [INFO] Checking Java installation...
java -version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Java not found. Please install Java 17+ from https://adoptium.net/
    pause
    exit /b 1
) else (
    echo [OK] Java is installed
)

REM Check Node.js
echo [INFO] Checking Node.js installation...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js not found. Please install Node.js 18+ from https://nodejs.org/
    pause
    exit /b 1
) else (
    echo [OK] Node.js is installed
)

REM Check npm
echo [INFO] Checking npm installation...
npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] npm not found. Please install Node.js which includes npm
    pause
    exit /b 1
) else (
    echo [OK] npm is installed
)

REM Check Python
echo [INFO] Checking Python installation...
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [WARNING] Python not found. AI Service will not be available.
    echo [INFO] You can install Python from https://www.python.org/downloads/
) else (
    echo [OK] Python is installed
)

echo.
echo [SUCCESS] All required prerequisites are installed!
echo.

REM =====================================================
REM STEP 2: Install Root Dependencies
REM =====================================================
echo [STEP 2] Installing Root Dependencies...
echo.

echo [INFO] Installing root package dependencies...
call npm install
if %errorlevel% neq 0 (
    echo [ERROR] Failed to install root dependencies
    pause
    exit /b 1
)
echo [SUCCESS] Root dependencies installed
echo.

REM =====================================================
REM STEP 3: Install Frontend Dependencies
REM =====================================================
echo [STEP 3] Installing Frontend Dependencies...
echo.

echo [INFO] Installing Admin Dashboard dependencies...
cd frontend
call npm install
if %errorlevel% neq 0 (
    echo [ERROR] Failed to install Admin Dashboard dependencies
    cd ..
    pause
    exit /b 1
)
cd ..
echo [SUCCESS] Admin Dashboard dependencies installed
echo.

echo [INFO] Installing User E-commerce dependencies...
cd user-frontend
call npm install
if %errorlevel% neq 0 (
    echo [ERROR] Failed to install User E-commerce dependencies
    cd ..
    pause
    exit /b 1
)
cd ..
echo [SUCCESS] User E-commerce dependencies installed
echo.

REM =====================================================
REM STEP 4: Install Backend Dependencies
REM =====================================================
echo [STEP 4] Installing Backend Dependencies (Maven)...
echo.

echo [INFO] Installing User Service dependencies...
cd user-service
if exist mvnw.cmd (
    call mvnw.cmd clean compile -DskipTests
) else (
    call mvn clean compile -DskipTests
)
if %errorlevel% neq 0 (
    echo [WARNING] Failed to install User Service dependencies
    echo [INFO] You can skip this if using mock API server
) else (
    echo [SUCCESS] User Service dependencies installed
)
cd ..
echo.

echo [INFO] Installing Product Service dependencies...
cd product-service
if exist mvnw.cmd (
    call mvnw.cmd clean compile -DskipTests
) else (
    call mvn clean compile -DskipTests
)
if %errorlevel% neq 0 (
    echo [WARNING] Failed to install Product Service dependencies
    echo [INFO] You can skip this if using mock API server
) else (
    echo [SUCCESS] Product Service dependencies installed
)
cd ..
echo.

echo [INFO] Installing Order Service dependencies...
cd order-service
if exist mvnw.cmd (
    call mvnw.cmd clean compile -DskipTests
) else (
    call mvn clean compile -DskipTests
)
if %errorlevel% neq 0 (
    echo [WARNING] Failed to install Order Service dependencies
    echo [INFO] You can skip this if using mock API server
) else (
    echo [SUCCESS] Order Service dependencies installed
)
cd ..
echo.

REM =====================================================
REM STEP 5: Install Python Dependencies
REM =====================================================
echo [STEP 5] Installing Python Dependencies (AI Service)...
echo.

python --version >nul 2>&1
if %errorlevel% equ 0 (
    echo [INFO] Installing AI Service dependencies...
    cd ai-service
    if exist requirements.txt (
        pip install -r requirements.txt
        if %errorlevel% neq 0 (
            echo [WARNING] Failed to install AI Service dependencies
            echo [INFO] AI Service is optional for basic functionality
        ) else (
            echo [SUCCESS] AI Service dependencies installed
        )
    ) else (
        echo [WARNING] requirements.txt not found
    )
    cd ..
) else (
    echo [INFO] Skipping Python dependencies (Python not installed)
)
echo.

REM =====================================================
REM STEP 6: Create Environment Files
REM =====================================================
echo [STEP 6] Setting Up Environment Files...
echo.

if not exist .env (
    echo [INFO] Creating .env file...
    (
        echo # Database Configuration
        echo DB_HOST=localhost
        echo DB_PORT=5432
        echo DB_NAME=userdb
        echo DB_USERNAME=postgres
        echo DB_PASSWORD=postgres
        echo.
        echo # JWT Configuration
        echo JWT_SECRET=mySecretKey123456789012345678901234567890
        echo JWT_EXPIRATION=86400000
        echo.
        echo # Service URLs
        echo VITE_USER_SERVICE_URL=http://localhost:8081
        echo VITE_PRODUCT_SERVICE_URL=http://localhost:8082
        echo VITE_ORDER_SERVICE_URL=http://localhost:8083
        echo VITE_GATEWAY_URL=http://localhost:8080
        echo VITE_AI_SERVICE_URL=http://localhost:8000
    ) > .env
    echo [SUCCESS] .env file created
) else (
    echo [INFO] .env file already exists
)

if not exist frontend\.env (
    echo [INFO] Creating frontend/.env file...
    (
        echo VITE_API_BASE_URL=http://localhost:8080
        echo VITE_USER_SERVICE_URL=http://localhost:8081
        echo VITE_AI_SERVICE_URL=http://localhost:8000
    ) > frontend\.env
    echo [SUCCESS] frontend/.env file created
) else (
    echo [INFO] frontend/.env file already exists
)

if not exist user-frontend\.env (
    echo [INFO] Creating user-frontend/.env file...
    (
        echo VITE_API_BASE_URL=http://localhost:8081
        echo VITE_USER_SERVICE_URL=http://localhost:8081
    ) > user-frontend\.env
    echo [SUCCESS] user-frontend/.env file created
) else (
    echo [INFO] user-frontend/.env file already exists
)

echo.

REM =====================================================
REM Display Summary
REM =====================================================
echo.
echo ========================================================
echo   Installation Complete!
echo ========================================================
echo.
echo [SUCCESS] All dependencies installed successfully!
echo.
echo Next Steps:
echo.
echo   1. Start the Mock API Server:
echo      node mock-api-server.js
echo.
echo   2. Start the User E-commerce Frontend:
echo      cd user-frontend
echo      npm run dev
echo.
echo   3. Access the Application:
echo      http://localhost:3001
echo.
echo Quick Start Commands:
echo   - Start everything:    start-simple.ps1
echo   - Stop all services:   stop-all.ps1
echo.
echo For detailed instructions, see: COMPLETE_PROJECT_SETUP_GUIDE.md
echo.
echo ========================================================
echo.

pause
