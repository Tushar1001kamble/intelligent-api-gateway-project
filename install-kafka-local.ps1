# Local Kafka Installation Script for Windows
# This script downloads and sets up Kafka locally without Docker

Write-Host "=== Installing Kafka Locally ===" -ForegroundColor Cyan

# Check Java
try {
    $javaVersion = java -version 2>&1
    Write-Host "✓ Java found: $($javaVersion[0])" -ForegroundColor Green
} catch {
    Write-Host "✗ Java not found. Please install Java 8+ first" -ForegroundColor Red
    exit 1
}

# Create kafka directory
$kafkaDir = "kafka-local"
if (-not (Test-Path $kafkaDir)) {
    New-Item -ItemType Directory -Path $kafkaDir
}

Set-Location $kafkaDir

# Download Kafka if not exists
$kafkaVersion = "2.13-3.6.0"
$kafkaArchive = "kafka_$kafkaVersion.tgz"
$kafkaUrl = "https://downloads.apache.org/kafka/3.6.0/$kafkaArchive"

if (-not (Test-Path $kafkaArchive)) {
    Write-Host "Downloading Kafka..." -ForegroundColor Yellow
    try {
        Invoke-WebRequest -Uri $kafkaUrl -OutFile $kafkaArchive
        Write-Host "✓ Kafka downloaded" -ForegroundColor Green
    } catch {
        Write-Host "✗ Failed to download Kafka" -ForegroundColor Red
        exit 1
    }
}

# Extract Kafka
$kafkaFolder = "kafka_$kafkaVersion"
if (-not (Test-Path $kafkaFolder)) {
    Write-Host "Extracting Kafka..." -ForegroundColor Yellow
    tar -xzf $kafkaArchive
    Write-Host "✓ Kafka extracted" -ForegroundColor Green
}

Set-Location $kafkaFolder

# Create start scripts
$zookeeperScript = @"
@echo off
echo Starting Zookeeper...
bin\windows\zookeeper-server-start.bat config\zookeeper.properties
"@
$zookeeperScript | Out-File -FilePath "start-zookeeper.bat" -Encoding ASCII

$kafkaScript = @"
@echo off
echo Starting Kafka...
bin\windows\kafka-server-start.bat config\server.properties
"@
$kafkaScript | Out-File -FilePath "start-kafka.bat" -Encoding ASCII

$topicsScript = @"
@echo off
echo Creating Kafka topics...

echo Creating gateway.requests topic...
bin\windows\kafka-topics.bat --create --topic gateway.requests --bootstrap-server localhost:9092 --partitions 3 --replication-factor 1

echo Creating gateway.predictions topic...
bin\windows\kafka-topics.bat --create --topic gateway.predictions --bootstrap-server localhost:9092 --partitions 1 --replication-factor 1

echo Creating product.cache.invalidation topic...
bin\windows\kafka-topics.bat --create --topic product.cache.invalidation --bootstrap-server localhost:9092 --partitions 1 --replication-factor 1

echo Topics created successfully!
bin\windows\kafka-topics.bat --list --bootstrap-server localhost:9092
"@
$topicsScript | Out-File -FilePath "create-topics.bat" -Encoding ASCII

$startAllScript = @"
@echo off
echo Starting Kafka Infrastructure...

echo Starting Zookeeper...
start "Zookeeper" cmd /k "start-zookeeper.bat"

echo Waiting for Zookeeper to start...
timeout /t 10 /nobreak > nul

echo Starting Kafka...
start "Kafka" cmd /k "start-kafka.bat"

echo Waiting for Kafka to start...
timeout /t 15 /nobreak > nul

echo Creating topics...
call create-topics.bat

echo Kafka infrastructure started!
echo - Zookeeper: localhost:2181
echo - Kafka: localhost:9092
"@
$startAllScript | Out-File -FilePath "start-all.bat" -Encoding ASCII

Set-Location ..\..

Write-Host "`n✓ Kafka installed locally in kafka-local/" -ForegroundColor Green
Write-Host "To start Kafka:" -ForegroundColor Yellow
Write-Host "  cd kafka-local/kafka_$kafkaVersion" -ForegroundColor White
Write-Host "  start-all.bat" -ForegroundColor White
Write-Host "`nAfter Kafka starts, restart the AI service to connect to it." -ForegroundColor Yellow