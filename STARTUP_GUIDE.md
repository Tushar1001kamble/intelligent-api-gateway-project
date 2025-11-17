# 🚀 COMPLETE PROJECT STARTUP GUIDE

## Prerequisites Verification

### ✅ What's Already Verified

- ✅ Docker version 28.5.2 installed
- ✅ Docker Compose v2.40.3 installed  
- ✅ .env file exists with proper configuration
- ✅ All services properly configured
- ✅ All ports available (verified against docs)

### ⚠️ What You Need to Do FIRST

**Docker Desktop is NOT currently running.**

You must start Docker Desktop before the system can run.

---

## Step 1: Start Docker Desktop

### Windows Instructions

1. **Click Start menu** and search for "Docker Desktop"
2. **Click "Docker Desktop"** application
3. **Wait for startup** - Look for green checkmark icon in system tray
   - This takes 30-60 seconds
   - You'll see it appear in the bottom right corner
4. **Verify it's running** - Double-click the Docker icon in system tray
   - A menu should appear with options

### What You'll See

```
System Tray (bottom right):
  🐋 Docker icon appears
  Status: "Docker is running" (green checkmark)
```

### Troubleshooting Docker Startup

If Docker doesn't start:
1. Check Hyper-V is enabled (required for Docker)
   - Windows Settings > Apps > Apps and Features
   - Click "Programs and Features" on the right
   - Click "Turn Windows features on or off"
   - ☑ Enable "Hyper-V"
   - Restart computer

2. Check if you have WSL 2 installed
   - Run in PowerShell: `wsl --list --verbose`
   - Should show "Ubuntu" or similar with version 2

---

## Step 2: Start the Complete System

Once Docker Desktop is running (green icon visible), execute:

### Option A: Automated Script (Easiest)

```powershell
# Simply double-click this file
start-docker.bat
```

This will automatically:
- ✅ Create environment if needed
- ✅ Navigate to infrastructure directory
- ✅ Build all Docker images
- ✅ Start all 12 containers
- ✅ Wait for services to become healthy
- ✅ Display status

**First run:** 5-10 minutes (downloading images)  
**Subsequent runs:** 1-2 minutes

### Option B: Manual Command

```powershell
# Navigate to infrastructure directory
cd infra

# Start all services
docker-compose up --build -d

# Show status
docker-compose ps
```

---

## Step 3: Wait for Services to Start

After starting, **wait 2-3 minutes** for all services to initialize.

### Monitor Progress

```powershell
# View real-time logs
cd infra
docker-compose logs -f

# Or for specific service
docker-compose logs -f gateway
```

### Expected Startup Sequence

```
1. Zookeeper starts (15 seconds)
   Status: HEALTHY

2. Kafka starts (30 seconds)
   Status: HEALTHY
   
3. Kafka Init runs (10 seconds)
   Creates topics: gateway.requests, gateway.predictions, etc.

4. Redis starts (5 seconds)
   Status: HEALTHY

5. PostgreSQL Databases start (20 seconds each)
   - user-db (5432) HEALTHY
   - product-db (5433) HEALTHY
   - order-db (5434) HEALTHY

6. Microservices start (30-60 seconds each)
   - user-service (8081) HEALTHY
   - product-service (8082) HEALTHY
   - order-service (8083) HEALTHY

7. API Gateway starts (40 seconds)
   - Waits for all microservices
   - Port 8080 HEALTHY

8. AI Service starts (30 seconds)
   - Loads ML models
   - Port 8000 HEALTHY

9. Frontend starts (20 seconds)
   - Port 3000 READY
```

---

## Step 4: Verify All Services Are Running

```powershell
cd infra

# Check all containers
docker-compose ps

# Should show:
#  NAME                STATUS        
#  zookeeper          Up (healthy)  
#  kafka              Up (healthy)  
#  kafka-init         Exited        
#  redis              Up (healthy)  
#  user-db            Up (healthy)  
#  product-db         Up (healthy)  
#  order-db           Up (healthy)  
#  user-service       Up (healthy)  
#  product-service    Up (healthy)  
#  order-service      Up (healthy)  
#  gateway            Up (healthy)  
#  ai-service         Up (healthy)  
#  frontend           Up (running)  
```

---

## Step 5: Test Service Health

```powershell
# Test each service responds

# User Service
curl http://localhost:8081/actuator/health
# Expected: {"status":"UP","..."}

# Product Service
curl http://localhost:8082/actuator/health
# Expected: {"status":"UP","..."}

# Order Service
curl http://localhost:8083/actuator/health
# Expected: {"status":"UP","..."}

# API Gateway
curl http://localhost:8080/actuator/health
# Expected: {"status":"UP","..."}

# AI Service
curl http://localhost:8000/health
# Expected: {"status":"running"} or similar
```

---

## Step 6: Access the Applications

### 🏪 E-commerce Platform (Primary Application)
```
URL: http://localhost:3001

Features:
- Browse products
- Register new account
- Add to cart
- Checkout
- View order history

Test Account:
- Email: user@gmail.com
- Password: user123
(Or register a new account)
```

### 📊 Admin Dashboard (Monitoring)
```
URL: http://localhost:3000

Login Credentials:
- Email: admin@apigateway.com
- Password: admin123

Dashboard Shows:
- Real-time system metrics
- AI traffic predictions
- Rate limiting status
- Service health
- Request logs
- Response times
```

### 🤖 AI Service API (Advanced)
```
Interactive Docs: http://localhost:8000/docs
Health Check: http://localhost:8000/health
Latest Predictions: http://localhost:8000/predictions/latest
Model Status: http://localhost:8000/models/status
```

---

## Common Issues & Solutions

### Issue 1: "Error: Cannot connect to Docker daemon"

**Cause:** Docker Desktop is not running

**Solution:**
1. Start Docker Desktop (see Step 1)
2. Wait for green checkmark icon to appear
3. Try again: `docker ps`

### Issue 2: "Ports already in use"

**Cause:** Another application is using required ports

**Solution:**
```powershell
# Find what's using port 8080
netstat -ano | findstr :8080

# Stop the application or use different ports
# Edit infra/docker-compose.yml and change port mappings
```

### Issue 3: "Out of memory" or services crashing

**Cause:** Docker doesn't have enough resources

**Solution:**
1. Open Docker Desktop
2. Settings > Resources
3. Increase Memory to 8GB or more
4. Click "Apply & Restart"

### Issue 4: "Cannot create: permission denied"

**Cause:** Docker volumes or permissions issue

**Solution:**
```powershell
# Run PowerShell as Administrator
# Right-click PowerShell > Run as Administrator
# Then start Docker again
```

### Issue 5: Services stuck "starting" for >5 minutes

**Cause:** Dependency issue or resource exhaustion

**Solution:**
```powershell
cd infra

# Stop everything
docker-compose down -v

# Start again
docker-compose up --build -d

# View logs to see what's happening
docker-compose logs -f
```

---

## Monitoring & Troubleshooting

### View Real-time Logs

```powershell
cd infra

# All services
docker-compose logs -f

# Specific service
docker-compose logs -f gateway
docker-compose logs -f ai-service
docker-compose logs -f user-service

# Last 100 lines
docker-compose logs --tail=100

# Search for errors
docker-compose logs | findstr ERROR
```

### Check Resource Usage

```powershell
# CPU and Memory per container
docker stats

# Detailed info
docker-compose ps -a

# Service dependencies
docker-compose config --services
```

### Database Access

```powershell
cd infra

# Connect to User Service database
docker-compose exec user-db psql -U userservice -d userdb

# Common SQL queries
SELECT * FROM "User";  -- List users
SELECT COUNT(*) FROM "User";  -- Count users
\dt  -- List tables
\q  -- Quit
```

### Kafka Inspection

```powershell
cd infra

# List all topics
docker-compose exec kafka kafka-topics \
  --bootstrap-server localhost:9092 \
  --list

# View messages in topic
docker-compose exec kafka kafka-console-consumer \
  --bootstrap-server localhost:9092 \
  --topic gateway.requests \
  --from-beginning
```

### Redis Inspection

```powershell
cd infra

# Connect to Redis
docker-compose exec redis redis-cli

# Common commands
PING                    # Test connection
DBSIZE                  # Number of keys
KEYS *                  # List all keys
GET key_name            # Get value
FLUSHALL                # Clear all data
```

---

## Stopping the System

```powershell
cd infra

# Stop all containers (data persists)
docker-compose stop

# Stop and remove containers (data persists)
docker-compose down

# Stop and remove everything (WARNING: data deleted)
docker-compose down -v
```

---

## Performance Tips

### For Faster Startup

```powershell
# Start infrastructure first
cd infra
docker-compose up -d zookeeper kafka redis user-db product-db order-db

# Wait 30 seconds, then start services
timeout /t 30
docker-compose up -d user-service product-service order-service gateway ai-service

# Finally start frontend
docker-compose up -d frontend
```

### For Better Performance

1. **Increase Docker resources:**
   - Docker Desktop > Settings > Resources
   - Memory: 8GB+ (minimum)
   - CPUs: 4+

2. **Use local volume caching:**
   - Ensures database persistence between restarts
   - Already configured in docker-compose.yml

3. **Monitor resource usage:**
   - `docker stats` - View in real-time
   - Kill unused containers: `docker system prune`

---

## Testing the System

### Simple Health Check Script

```powershell
# Save as health-check.ps1
$services = @(
    @{name="User Service"; url="http://localhost:8081/actuator/health"},
    @{name="Product Service"; url="http://localhost:8082/actuator/health"},
    @{name="Order Service"; url="http://localhost:8083/actuator/health"},
    @{name="API Gateway"; url="http://localhost:8080/actuator/health"},
    @{name="AI Service"; url="http://localhost:8000/health"},
    @{name="Frontend"; url="http://localhost:3000"}
)

foreach ($service in $services) {
    try {
        $response = Invoke-WebRequest -Uri $service.url -ErrorAction Stop
        Write-Host "✅ $($service.name) - OK" -ForegroundColor Green
    }
    catch {
        Write-Host "❌ $($service.name) - FAILED" -ForegroundColor Red
    }
}
```

### Load Testing

```powershell
cd scripts

# Run load test (requires Python)
python run_load_test_suite.py

# Duration: 5 minutes
# Concurrent users: 100
# Shows RPS and response time stats
```

---

## Next Steps

1. ✅ Start Docker Desktop (if not already running)
2. ✅ Double-click `start-docker.bat` or run `cd infra && docker-compose up -d --build`
3. ✅ Wait 2-3 minutes for services to start
4. ✅ Open http://localhost:3001 (E-commerce)
5. ✅ Login to http://localhost:3000 (Admin Dashboard)
6. ✅ Explore the system and test features

---

## System Status Dashboard

After everything starts, view this URL for complete system status:

```
http://localhost:3000

Shows:
- Real-time traffic metrics
- AI predictions for each service
- Rate limiting effectiveness
- Service health status
- Request logs with filtering
- Performance charts and trends
```

---

## 📞 Help & Support

### If something's not working:

1. **Check the logs:**
   ```powershell
   cd infra && docker-compose logs -f
   ```

2. **Restart single service:**
   ```powershell
   cd infra && docker-compose restart gateway
   ```

3. **Full restart:**
   ```powershell
   cd infra && docker-compose down -v
   docker-compose up -d --build
   ```

4. **Check resource limits:**
   ```powershell
   docker stats
   ```

5. **View detailed error:**
   ```powershell
   cd infra && docker-compose logs gateway | findstr ERROR
   ```

---

## 🎯 What's Running

**11 Microservices:**
1. ✅ Spring Cloud Gateway (Port 8080)
2. ✅ User Service (Port 8081)
3. ✅ Product Service (Port 8082)
4. ✅ Order Service (Port 8083)
5. ✅ AI Prediction Service (Port 8000)
6. ✅ Admin Dashboard (Port 3000)
7. ✅ E-commerce Platform (Port 3001)
8. ✅ PostgreSQL User DB (Port 5432)
9. ✅ PostgreSQL Product DB (Port 5433)
10. ✅ PostgreSQL Order DB (Port 5434)
11. ✅ Redis Cache (Port 6379)

**Infrastructure:**
- Apache Kafka (Port 9092)
- Zookeeper (Port 2181)

**Total Containers:** 12-13 running

---

## ✨ System Features

- ✅ Intelligent Rate Limiting (AI-powered)
- ✅ Real-time Traffic Prediction
- ✅ Microservices Architecture
- ✅ Event-Driven Messaging
- ✅ Multi-Database Setup
- ✅ Comprehensive Monitoring
- ✅ Health Checks & Recovery
- ✅ JWT Authentication
- ✅ Redis Caching
- ✅ Kafka Event Streaming

---

**Status:** ✅ READY TO RUN - Just start Docker and execute start-docker.bat!

Generated: November 17, 2025
