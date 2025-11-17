# Simple Kafka Setup for Windows
Write-Host "=== Setting up Kafka locally ===" -ForegroundColor Cyan

# Check Java
try {
    $javaVersion = java -version 2>&1
    Write-Host "✓ Java found" -ForegroundColor Green
} catch {
    Write-Host "✗ Java not found. Please install Java 8+ first" -ForegroundColor Red
    Write-Host "Download from: https://adoptium.net/" -ForegroundColor Yellow
    exit 1
}

# Create kafka directory
$kafkaDir = "kafka-local"
if (-not (Test-Path $kafkaDir)) {
    New-Item -ItemType Directory -Path $kafkaDir
    Write-Host "✓ Created kafka-local directory" -ForegroundColor Green
}

Set-Location $kafkaDir

# Download Kafka if not exists
$kafkaVersion = "2.13-3.6.0"
$kafkaArchive = "kafka_$kafkaVersion.tgz"
$kafkaUrl = "https://downloads.apache.org/kafka/3.6.0/$kafkaArchive"
$kafkaFolder = "kafka_$kafkaVersion"

if (-not (Test-Path $kafkaFolder)) {
    if (-not (Test-Path $kafkaArchive)) {
        Write-Host "Downloading Kafka..." -ForegroundColor Yellow
        try {
            Invoke-WebRequest -Uri $kafkaUrl -OutFile $kafkaArchive
            Write-Host "✓ Kafka downloaded" -ForegroundColor Green
        } catch {
            Write-Host "✗ Failed to download Kafka" -ForegroundColor Red
            Set-Location ..
            exit 1
        }
    }

    Write-Host "Extracting Kafka..." -ForegroundColor Yellow
    try {
        tar -xzf $kafkaArchive
        Write-Host "✓ Kafka extracted" -ForegroundColor Green
    } catch {
        Write-Host "✗ Failed to extract Kafka" -ForegroundColor Red
        Set-Location ..
        exit 1
    }
}

Set-Location $kafkaFolder

# Create startup scripts
Write-Host "Creating startup scripts..." -ForegroundColor Yellow

# Create start-zookeeper.bat
$zkScript = @'
@echo off
echo Starting Zookeeper...
bin\windows\zookeeper-server-start.bat config\zookeeper.properties
'@
$zkScript | Out-File -FilePath "start-zookeeper.bat" -Encoding ASCII

# Create start-kafka.bat
$kafkaScript = @'
@echo off
echo Starting Kafka...
bin\windows\kafka-server-start.bat config\server.properties
'@
$kafkaScript | Out-File -FilePath "start-kafka.bat" -Encoding ASCII

# Create create-topics.bat
$topicsScript = @'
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
'@
$topicsScript | Out-File -FilePath "create-topics.bat" -Encoding ASCII

Set-Location ..\..

Write-Host "`n✓ Kafka setup complete!" -ForegroundColor Green
Write-Host "To start Kafka:" -ForegroundColor Yellow
Write-Host "  cd kafka-local\kafka_$kafkaVersion" -ForegroundColor White
Write-Host "  .\start-zookeeper.bat (in one terminal)" -ForegroundColor White
Write-Host "  .\start-kafka.bat (in another terminal)" -ForegroundColor White
Write-Host "  .\create-topics.bat (after Kafka starts)" -ForegroundColor White