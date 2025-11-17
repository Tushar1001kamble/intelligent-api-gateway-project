@echo off
echo ========================================
echo Stopping Intelligent API Gateway System
echo ========================================
echo.

cd /d "%~dp0"
cd infra

echo Stopping all Docker services...
docker-compose down

if %errorlevel% equ 0 (
    echo.
    echo [OK] All services stopped successfully
) else (
    echo.
    echo [ERROR] Failed to stop services
    echo Check the error messages above
)

echo.
echo To remove all data (databases, volumes), run:
echo   docker-compose down -v
echo.
pause
