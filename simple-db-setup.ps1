#!/usr/bin/env pwsh

# Simple Database Setup Script
param(
    [string]$DbHost = "localhost",
    [string]$DbPort = "5432", 
    [string]$DbUsername = "postgres",
    [string]$DbPassword = "postgres",
    [string]$DatabaseName = "userdb"
)

Write-Host "Setting up User Service Database..." -ForegroundColor Green

# Set password environment variable
$env:PGPASSWORD = $DbPassword

# Test connection
Write-Host "Testing PostgreSQL connection..." -ForegroundColor Yellow
try {
    $testResult = psql -h $DbHost -p $DbPort -U $DbUsername -d postgres -c "SELECT version();" 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "PostgreSQL connection successful" -ForegroundColor Green
    } else {
        Write-Host "Cannot connect to PostgreSQL" -ForegroundColor Red
        Write-Host $testResult -ForegroundColor Red
        exit 1
    }
} catch {
    Write-Host "Error connecting to PostgreSQL: $_" -ForegroundColor Red
    exit 1
}

# Create database
Write-Host "Creating database '$DatabaseName'..." -ForegroundColor Yellow
$createDbResult = psql -h $DbHost -p $DbPort -U $DbUsername -d postgres -c "CREATE DATABASE $DatabaseName;" 2>&1

if ($LASTEXITCODE -eq 0) {
    Write-Host "Database '$DatabaseName' created successfully" -ForegroundColor Green
} else {
    if ($createDbResult -match "already exists") {
        Write-Host "Database '$DatabaseName' already exists" -ForegroundColor Yellow
    } else {
        Write-Host "Failed to create database: $createDbResult" -ForegroundColor Red
        exit 1
    }
}

# Run schema script
Write-Host "Setting up database schema..." -ForegroundColor Yellow
$schemaPath = "user-service/database_schema.sql"
if (Test-Path $schemaPath) {
    $schemaResult = psql -h $DbHost -p $DbPort -U $DbUsername -d $DatabaseName -f $schemaPath 2>&1
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "Database schema setup completed" -ForegroundColor Green
    } else {
        Write-Host "Failed to setup schema: $schemaResult" -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "Schema file not found: $schemaPath" -ForegroundColor Red
    exit 1
}

# Verify setup
Write-Host "Verifying database setup..." -ForegroundColor Yellow
$verifyResult = psql -h $DbHost -p $DbPort -U $DbUsername -d $DatabaseName -c "SELECT COUNT(*) as user_count FROM users;" 2>&1

if ($LASTEXITCODE -eq 0) {
    Write-Host "Database verification successful" -ForegroundColor Green
    Write-Host $verifyResult -ForegroundColor Cyan
} else {
    Write-Host "Database verification failed: $verifyResult" -ForegroundColor Red
    exit 1
}

Write-Host "User Service database setup completed successfully!" -ForegroundColor Green
Write-Host "Default users created:" -ForegroundColor Cyan
Write-Host "  Admin: username=admin, password=admin123" -ForegroundColor Cyan
Write-Host "  Demo:  username=demo, password=demo123" -ForegroundColor Cyan

# Clean up environment variable
Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue