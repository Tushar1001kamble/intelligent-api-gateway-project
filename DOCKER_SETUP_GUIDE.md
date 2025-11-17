# Docker Deployment Setup Guide - Step by Step

## 🐳 Docker Deployment Instructions

This guide will help you run the complete Intelligent API Gateway system using Docker.

---

## Prerequisites Check

Before starting, verify you have Docker installed:

### Step 1: Open Command Prompt (cmd)
Press `Win + R`, type `cmd`, and press Enter.

### Step 2: Check Docker Installation

Run these commands one by one:

```cmd
docker --version
```
**Expected Output**: Docker version 20.x.x or higher

```cmd
docker-compose --version
```
**Expected Output**: Docker Compose version 2.x.x or higher

```cmd
docker ps
```
**Expected Output**: A table showing running containers (may be empty)

### If Docker is Not Installed:

1. Download Docker Desktop from: https://www.docker.com/products/docker-desktop/
2. Install it (requires system restart)
3. Start Docker Desktop application
4. Wait for Docker to fully start (whale icon in system tray should be steady)
5. Come back to this guide

---

## 🚀 Complete Setup Steps

### Step 1: Navigate to Project Directory

Open Command Prompt and navigate to your project:

```cmd
cd "d:\Final year project\API Gateway_project\API Gateway project\API Gateway project code"
```

### Step 2: Create Environment File

Copy the example environment file:

```cmd
copy .env.example .env
```

**Important**: The `.env` file contains default configuration. For a quick start, you don't need to edit it.

### Step 3: Navigate to Infrastructure Directory

```cmd
cd infra
```

### Step 4: Start Docker Services

This will download all required images and start all services:

```cmd
docker-compose up --build -d
```

**What this does:**
- Downloads Docker images (first time only - takes 5-10 minutes)
- Builds custom images for your services
- Starts all 11 services in the background
- `-d` flag runs in detached mode (background)

**Expected Output:**
```
Creating network "intelligent-gateway-network"
Creating zookeeper ... done
Creating redis ... done
Creating user-db ... done
Creating product-db ... done
Creating order-db ... done
Creating kafka ... done
Creating kafka-init ... done
Creating user-service ... done
Creating product-service ... done
Creating order-service ... done
Creating ai-service ... done
Creating gateway ... done
Creating frontend ... done
```

### Step 5: Monitor Service Startup

Services take 2-3 minutes to fully start. You can watch the logs:

```cmd
docker-compose logs -f
```

**To stop watching logs**: Press `Ctrl + C`

### Step 6: Check Service Health

After 2-3 minutes, check if all services are healthy:

```cmd
docker-compose ps
```

**Expected Output**: All services should show "Up (healthy)"

---

## 🎯 Accessing the Applications

Once all services are healthy, you can access:

### 🛒 E-commerce Platform (Primary Application)
- **URL**: http://localhost:3001
- **What to do**: 
  - Browse products
  - Register a new account
  - Add items to cart
  - Complete checkout

### 📊 Admin Dashboard (Monitoring Interface)
- **URL**: http://localhost:3000
- **Login**: 
  - Email: `admin@apigateway.com`
  - Password: `admin123`
- **What to see**:
  - Real-time traffic monitoring
  - Service health status
  - Rate limiting configuration
  - Request logs

### 🔧 Backend Services Health Checks

Verify services are running:

- Gateway: http://localhost:8080/actuator/health
- User Service: http://localhost:8081/actuator/health
- Product Service: http://localhost:8082/actuator/health
- Order Service: http://localhost:8083/actuator/health
- AI Service: http://localhost:8000/health

Each should return `{"status":"UP"}`

---

## 📝 Useful Docker Commands

### View Running Containers
```cmd
docker-compose ps
```

### View Logs for All Services
```cmd
docker-compose logs -f
```

### View Logs for Specific Service
```cmd
docker-compose logs -f frontend
docker-compose logs -f gateway
docker-compose logs -f user-service
```

### Restart a Specific Service
```cmd
docker-compose restart gateway
docker-compose restart frontend
```

### Stop All Services
```cmd
docker-compose down
```

### Stop and Remove All Data
```cmd
docker-compose down -v
```
**Warning**: This deletes all database data!

### Rebuild Services
If you make changes to code:
```cmd
docker-compose up --build -d
```

---

## 🔧 Troubleshooting

### Problem: "Cannot connect to Docker daemon"

**Solution**: 
1. Start Docker Desktop application
2. Wait for it to fully start (green icon in system tray)
3. Try the command again

### Problem: "Port already in use"

**Solution**:
Find and stop the conflicting service:
```cmd
netstat -ano | findstr :3000
netstat -ano | findstr :8080
```

Then kill the process:
```cmd
taskkill /PID <process-id> /F
```

### Problem: Services not starting / stuck in "starting"

**Solution**:
1. Check logs for errors:
   ```cmd
   docker-compose logs <service-name>
   ```

2. Restart the specific service:
   ```cmd
   docker-compose restart <service-name>
   ```

3. If still failing, rebuild:
   ```cmd
   docker-compose down
   docker-compose up --build -d
   ```

### Problem: "No space left on device"

**Solution**: Clean up Docker:
```cmd
docker system prune -a
```

### Problem: Frontend not loading

**Solution**:
1. Check if container is running:
   ```cmd
   docker-compose ps frontend
   ```

2. Check logs:
   ```cmd
   docker-compose logs frontend
   ```

3. Restart frontend:
   ```cmd
   docker-compose restart frontend
   ```

### Problem: Database connection errors

**Solution**:
Wait 30 more seconds - databases take time to initialize on first run.

---

## 📊 Service Status Dashboard

After starting, you should see these services running:

| Service | Container Name | Port | Status Check |
|---------|---------------|------|--------------|
| Frontend Dashboard | frontend | 3000 | http://localhost:3000 |
| Zookeeper | zookeeper | 2181 | docker logs zookeeper |
| Kafka | kafka | 9092 | docker logs kafka |
| Redis | redis | 6379 | docker logs redis |
| User DB | user-db | 5432 | docker logs user-db |
| Product DB | product-db | 5433 | docker logs product-db |
| Order DB | order-db | 5434 | docker logs order-db |
| Gateway | gateway | 8080 | http://localhost:8080/actuator/health |
| User Service | user-service | 8081 | http://localhost:8081/actuator/health |
| Product Service | product-service | 8082 | http://localhost:8082/actuator/health |
| Order Service | order-service | 8083 | http://localhost:8083/actuator/health |
| AI Service | ai-service | 8000 | http://localhost:8000/health |

---

## 🎉 Success Criteria

Your deployment is successful when:

✅ `docker-compose ps` shows all services as "Up (healthy)"
✅ http://localhost:3000 loads the admin dashboard
✅ http://localhost:3001 loads the e-commerce platform  
✅ You can register a new user on the e-commerce site
✅ Products display correctly
✅ Shopping cart works
✅ No errors in browser console (F12)

---

## 🛑 Stopping the System

When you're done:

### Graceful Shutdown (Preserves Data)
```cmd
cd "d:\Final year project\API Gateway_project\API Gateway project\API Gateway project code\infra"
docker-compose down
```

### Complete Cleanup (Removes All Data)
```cmd
cd "d:\Final year project\API Gateway_project\API Gateway project\API Gateway project code\infra"
docker-compose down -v
```

---

## 🔄 Restarting the System

Next time you want to run the project:

```cmd
cd "d:\Final year project\API Gateway_project\API Gateway project\API Gateway project code\infra"
docker-compose up -d
```

Services will start much faster (30-60 seconds) since images are already downloaded.

---

## 📈 System Resource Requirements

**Minimum:**
- 8GB RAM
- 10GB free disk space
- 4 CPU cores

**Recommended:**
- 16GB RAM
- 20GB free disk space
- 8 CPU cores

**Check your resources in Docker Desktop:**
Settings → Resources → Adjust memory and CPU if needed

---

## 💡 Quick Tips

1. **First startup is slow** - Docker downloads ~5GB of images
2. **Subsequent startups are fast** - Only 30-60 seconds
3. **Check logs frequently** - `docker-compose logs -f` is your friend
4. **Be patient** - Services need 2-3 minutes to fully initialize
5. **Browser cache** - Hard refresh with `Ctrl + F5` if UI doesn't update

---

## 🎓 What's Running

When fully started, you have a complete microservices ecosystem:

- **3 Frontend Apps**: Admin dashboard + E-commerce + User frontend
- **5 Backend Services**: Gateway + User + Product + Order + AI services
- **3 Databases**: PostgreSQL instances for each service
- **2 Infrastructure**: Redis cache + Kafka message broker

All communicating together as a production-ready system!

---

## ❓ Need Help?

Common issues and solutions are in the Troubleshooting section above.

For more details, see:
- `TROUBLESHOOTING_GUIDE.md`
- `COMPLETE_PROJECT_SETUP_GUIDE.md`
- `README.md`

---

**Happy deploying! 🚀**
