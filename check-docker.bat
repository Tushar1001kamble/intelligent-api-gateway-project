@echo off
echo ========================================
echo Docker Environment Check
echo ========================================
echo.

echo Checking Docker installation...
where docker >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Docker is not installed or not in PATH
    echo Please install Docker Desktop from: https://www.docker.com/products/docker-desktop/
    echo.
    pause
    exit /b 1
)

echo [OK] Docker is installed
docker --version
echo.

echo Checking Docker Compose...
where docker-compose >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Docker Compose is not installed or not in PATH
    echo.
    pause
    exit /b 1
)

echo [OK] Docker Compose is installed
docker-compose --version
echo.

echo Checking if Docker daemon is running...
docker ps >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Docker daemon is not running
    echo Please start Docker Desktop and wait for it to fully start
    echo Look for the Docker icon in your system tray - it should be steady (not animating)
    echo.
    pause
    exit /b 1
)

echo [OK] Docker daemon is running
echo.

echo ========================================
echo All checks passed! Docker is ready.
echo ========================================
echo.
echo You can now proceed with the deployment.
echo.
pause
