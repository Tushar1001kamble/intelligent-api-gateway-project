#!/usr/bin/env pwsh

# =====================================================
# User Service Database Setup Script
# =====================================================
# This script sets up the PostgreSQL database for the User Service

param(
    [string]$Host = "localhost",
    [string]$Port = "5432", 
    [string]$Username = "postgres",
    [string]$Password = "postgres",
    [string]$DatabaseName = "userdb"
)

Write-Host "Setting up User Service Database..." -ForegroundColor Green
Write-Host "Host: $Host" -ForegroundColor Cyan
Write-Host "Port: $Port" -ForegroundColor Cyan
Write-Host "Database: $DatabaseName" -ForegroundColor Cyan

# Check if PostgreSQL is running
Write-Host "`nChecking PostgreSQL connection..." -ForegroundColor Yellow

try {
    # Test connection to PostgreSQL
    $env:PGPASSWORD = $Password
    $testConnection = psql -h $Host -p $Port -U $Username -d postgres -c "SELECT version();" 2>&1
    
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ Cannot connect to PostgreSQL. Please ensure:" -ForegroundColor Red
        Write-Host "  1. PostgreSQL is installed and running" -ForegroundColor Red
        Write-Host "  2. Connection parameters are correct" -ForegroundColor Red
        Write-Host "  3. User has necessary privileges" -ForegroundColor Red
        exit 1
    }
    
    Write-Host "✅ PostgreSQL connection successful" -ForegroundColor Green
    
    # Create database if it doesn't exist
    Write-Host "`nCreating database '$DatabaseName'..." -ForegroundColor Yellow
    
    $createDbResult = psql -h $Host -p $Port -U $Username -d postgres -c "CREATE DATABASE $DatabaseName;" 2>&1
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Database '$DatabaseName' created successfully" -ForegroundColor Green
    } else {
        if ($createDbResult -match "already exists") {
            Write-Host "ℹ️  Database '$DatabaseName' already exists" -ForegroundColor Yellow
        } else {
            Write-Host "❌ Failed to create database: $createDbResult" -ForegroundColor Red
            exit 1
        }
    }
    
    # Run the schema script
    Write-Host "`nSetting up database schema..." -ForegroundColor Yellow
    
    $schemaPath = "user-service/database_schema.sql"
    if (-not (Test-Path $schemaPath)) {
        Write-Host "❌ Schema file not found: $schemaPath" -ForegroundColor Red
        exit 1
    }
    
    $schemaResult = psql -h $Host -p $Port -U $Username -d $DatabaseName -f $schemaPath 2>&1
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Database schema setup completed" -ForegroundColor Green
    } else {
        Write-Host "❌ Failed to setup schema: $schemaResult" -ForegroundColor Red
        exit 1
    }
    
    # Verify setup
    Write-Host "`nVerifying database setup..." -ForegroundColor Yellow
    
    $verifyResult = psql -h $Host -p $Port -U $Username -d $DatabaseName -c "SELECT COUNT(*) as user_count FROM users;" 2>&1
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Database verification successful" -ForegroundColor Green
        Write-Host $verifyResult -ForegroundColor Cyan
    } else {
        Write-Host "❌ Database verification failed: $verifyResult" -ForegroundColor Red
        exit 1
    }
    
    Write-Host "`n🎉 User Service database setup completed successfully!" -ForegroundColor Green
    Write-Host "`nDefault users created:" -ForegroundColor Cyan
    Write-Host "  Admin: username=admin, password=admin123" -ForegroundColor Cyan
    Write-Host "  Demo:  username=demo, password=demo123" -ForegroundColor Cyan
    Write-Host "`nYou can now start the User Service with:" -ForegroundColor Yellow
    Write-Host "  cd user-service && ./mvnw spring-boot:run" -ForegroundColor White
    
} catch {
    Write-Host "❌ An error occurred: $_" -ForegroundColor Red
    exit 1
} finally {
    # Clean up environment variable
    Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
}