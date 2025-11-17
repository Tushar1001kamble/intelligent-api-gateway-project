@echo off
echo ========================================
echo Starting Intelligent API Gateway System
echo Docker Deployment
echo ========================================
echo.

REM Navigate to project root
cd /d "%~dp0"

echo Step 1: Checking Docker...
call check-docker.bat
if %errorlevel% neq 0 (
    echo.
    echo Docker check failed. Please ensure Docker is installed and running.
    pause
    exit /b 1
)

echo.
echo Step 2: Creating environment file...
if not exist .env (
    echo Creating .env from .env.example...
    copy .env.example .env >nul
    echo [OK] Environment file created
) else (
    echo [OK] Environment file already exists
)

echo.
echo Step 3: Navigating to infrastructure directory...
cd infra
if %errorlevel% neq 0 (
    echo [ERROR] Could not find infra directory
    pause
    exit /b 1
)

echo.
echo Step 4: Starting Docker services...
echo This will take 5-10 minutes on first run (downloading images)...
echo.
docker-compose up --build -d

if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Failed to start Docker services
    echo Check the error messages above
    pause
    exit /b 1
)

echo.
echo ========================================
echo Deployment Started Successfully!
echo ========================================
echo.
echo Services are starting up. This takes 2-3 minutes.
echo.
echo Checking service status...
timeout /t 10 /nobreak >nul
docker-compose ps

echo.
echo ========================================
echo Access Your Applications:
echo ========================================
echo.
echo E-commerce Platform (Primary):
echo   http://localhost:3001
echo.
echo Admin Dashboard:
echo   http://localhost:3000
echo   Login: admin@apigateway.com / admin123
echo.
echo ========================================
echo Useful Commands:
echo ========================================
echo.
echo View logs:           docker-compose logs -f
echo Check status:        docker-compose ps
echo Stop services:       docker-compose down
echo Restart service:     docker-compose restart [service-name]
echo.
echo Please wait 2-3 minutes before accessing the applications.
echo.
echo Press any key to open the e-commerce platform in your browser...
pause >nul

start http://localhost:3001

echo.
echo Opening admin dashboard...
timeout /t 2 /nobreak >nul
start http://localhost:3000

echo.
echo Both applications should now be opening in your browser.
echo If they don't load immediately, wait a minute and refresh.
echo.
echo Press any key to exit...
pause >nul
