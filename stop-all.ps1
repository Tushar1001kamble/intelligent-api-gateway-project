#!/usr/bin/env pwsh

# =====================================================
# Intelligent API Gateway - Stop All Services
# =====================================================

Write-Host "=== Stopping Intelligent API Gateway Services ===" -ForegroundColor Cyan

# Function to stop processes by name
function Stop-ProcessByName {
    param(
        [string]$ProcessName,
        [string]$ServiceName
    )
    
    $processes = Get-Process -Name $ProcessName -ErrorAction SilentlyContinue
    if ($processes) {
        Write-Host "Stopping $ServiceName..." -ForegroundColor Yellow
        $processes | Stop-Process -Force
        Write-Host "✅ $ServiceName stopped" -ForegroundColor Green
    } else {
        Write-Host "ℹ️  $ServiceName was not running" -ForegroundColor Gray
    }
}

# Function to stop processes by port
function Stop-ProcessByPort {
    param(
        [int]$Port,
        [string]$ServiceName
    )
    
    try {
        $connection = Get-NetTCPConnection -LocalPort $Port -ErrorAction SilentlyContinue
        if ($connection) {
            $processId = $connection.OwningProcess
            $process = Get-Process -Id $processId -ErrorAction SilentlyContinue
            if ($process) {
                Write-Host "Stopping $ServiceName (PID: $processId)..." -ForegroundColor Yellow
                Stop-Process -Id $processId -Force
                Write-Host "✅ $ServiceName stopped" -ForegroundColor Green
            }
        } else {
            Write-Host "ℹ️  No process found on port $Port ($ServiceName)" -ForegroundColor Gray
        }
    } catch {
        Write-Host "ℹ️  Could not check port $Port ($ServiceName)" -ForegroundColor Gray
    }
}

# Stop services by port (more reliable)
Write-Host "`nStopping services by port..." -ForegroundColor Cyan
Stop-ProcessByPort -Port 3000 -ServiceName "Frontend (Vite)"
Stop-ProcessByPort -Port 8080 -ServiceName "Gateway Service"
Stop-ProcessByPort -Port 8081 -ServiceName "User Service"
Stop-ProcessByPort -Port 8000 -ServiceName "AI Service"

# Stop common process names as backup
Write-Host "`nStopping remaining processes..." -ForegroundColor Cyan
Stop-ProcessByName -ProcessName "node" -ServiceName "Node.js processes"
Stop-ProcessByName -ProcessName "java" -ServiceName "Java processes"
Stop-ProcessByName -ProcessName "python" -ServiceName "Python processes"

# Stop any Maven wrapper processes
$mvnProcesses = Get-Process | Where-Object { $_.ProcessName -like "*mvnw*" -or $_.CommandLine -like "*mvnw*" }
if ($mvnProcesses) {
    Write-Host "Stopping Maven wrapper processes..." -ForegroundColor Yellow
    $mvnProcesses | Stop-Process -Force
    Write-Host "✅ Maven processes stopped" -ForegroundColor Green
}

Write-Host "`n🛑 All services have been stopped" -ForegroundColor Green
Write-Host "To start the system again, run: .\setup-and-start.ps1" -ForegroundColor Cyan