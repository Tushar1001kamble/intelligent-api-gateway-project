# Manual Kafka Setup for Windows

## Prerequisites
- Java 8+ installed
- Windows PowerShell or Command Prompt

## Step 1: Download Kafka
1. Go to https://kafka.apache.org/downloads
2. Download "kafka_2.13-3.6.0.tgz" (Binary downloads)
3. Extract to a folder like `C:\kafka`

## Step 2: Start Zookeeper
Open Command Prompt and navigate to Kafka folder:
```cmd
cd C:\kafka\kafka_2.13-3.6.0
bin\windows\zookeeper-server-start.bat config\zookeeper.properties
```

## Step 3: Start Kafka (in new terminal)
```cmd
cd C:\kafka\kafka_2.13-3.6.0
bin\windows\kafka-server-start.bat config\server.properties
```

## Step 4: Create Topics (in new terminal)
```cmd
cd C:\kafka\kafka_2.13-3.6.0

# Create gateway requests topic
bin\windows\kafka-topics.bat --create --topic gateway.requests --bootstrap-server localhost:9092 --partitions 3 --replication-factor 1

# Create gateway predictions topic
bin\windows\kafka-topics.bat --create --topic gateway.predictions --bootstrap-server localhost:9092 --partitions 1 --replication-factor 1

# Create cache invalidation topic
bin\windows\kafka-topics.bat --create --topic product.cache.invalidation --bootstrap-server localhost:9092 --partitions 1 --replication-factor 1

# Verify topics
bin\windows\kafka-topics.bat --list --bootstrap-server localhost:9092
```

## Step 5: Restart AI Service
After Kafka is running, restart the AI service to connect to it:
1. Stop the current AI service (Ctrl+C in its terminal)
2. Start it again: `python ai-service/app.py`

## Verification
The AI service should now show "Kafka connected" instead of "demo mode".

## Alternative: Use Docker
If you have Docker Desktop:
```cmd
cd infra
docker-compose up -d zookeeper kafka
```

This will start Kafka in containers without manual setup.