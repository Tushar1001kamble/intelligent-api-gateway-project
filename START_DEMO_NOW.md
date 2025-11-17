# 🎯 START YOUR PROJECT FOR EXAMINER - SIMPLE 4-STEP GUIDE

**Date:** November 17, 2025  
**Status:** ✅ Ready to Run  
**Total Setup Time:** ~2-5 minutes  
**Total Startup Time:** ~3-5 minutes (first run), ~1-2 minutes (after)

---

## 📋 QUICK CHECKLIST

Before starting:
- [ ] Docker Desktop installed and running (check system tray for whale icon 🐋)
- [ ] Project folder accessible
- [ ] Internet connection available

---

## ⚡ 4 SIMPLE STEPS

### STEP 1️⃣: Open Command Prompt

Open a new **cmd.exe** window (NOT PowerShell).

```cmd
:: You should see something like:
:: C:\Users\YourName>
```

---

### STEP 2️⃣: Navigate to Project Folder

Copy and paste this command (your project path):

```cmd
cd /d "D:\Final year project\API Gateway_project\API Gateway project\API Gateway project code"
```

**Expected output:**
```cmd
D:\Final year project\API Gateway_project\API Gateway project\API Gateway project code>
```

---

### STEP 3️⃣: START THE ENTIRE SYSTEM

This **ONE** command starts all 12 services (databases, microservices, AI, frontends):

```cmd
docker compose -f infra\docker-compose.yml up -d --build
```

**What this does:**
- Builds Docker images for all services
- Starts all containers
- Sets up databases and Kafka
- Initializes everything automatically

**Expected output:**
```
[+] Building 0.1s (1/1) LOAD build context
[+] Running 13/13
 ✓ Network intelligent-gateway-network  Created
 ✓ zookeeper                            Started
 ✓ kafka                                Started
 ✓ redis                                Started
 ✓ user-db                              Started
 ✓ product-db                           Started
 ✓ order-db                             Started
 ✓ gateway                              Started
 ✓ user-service                         Started
 ✓ product-service                      Started
 ✓ order-service                        Started
 ✓ ai-service                           Started
 ✓ frontend                             Started
```

⏱️ **Wait Time:**
- First run: ~5-10 minutes (includes building Docker images)
- Subsequent runs: ~2-3 minutes

---

### STEP 4️⃣: OPEN YOUR APPLICATIONS

Once all services are running, open these URLs in your browser:

#### 🛒 E-Commerce Platform (Main Application)
```
http://localhost:3001
```
- This is what customers see
- Browse products, register, login, shop

#### 📊 Admin Dashboard (Monitoring)
```
http://localhost:3000
```
- Real-time system metrics
- Login with: `admin@apigateway.com` / `admin123`
- Shows AI predictions, rate limiting, service health

#### 🔌 API Gateway (Backend)
```
http://localhost:8080/actuator/health
```
- Central routing endpoint
- Should show: `{"status":"UP"}`

---

## ✅ CHECK THAT EVERYTHING IS RUNNING

```cmd
:: Check all services status
docker compose -f infra\docker-compose.yml ps

:: You should see something like:
:: NAME            SERVICE           STATUS
:: zookeeper       zookeeper         Up (healthy)
:: kafka           kafka             Up (healthy)
:: redis           redis             Up (healthy)
:: user-db         user-db           Up (healthy)
:: product-db      product-db        Up (healthy)
:: order-db        order-db          Up (healthy)
:: user-service    user-service      Up (healthy)
:: product-service product-service   Up (healthy)
:: order-service   order-service     Up (healthy)
:: gateway         gateway           Up (healthy)
:: ai-service      ai-service        Up (healthy)
:: frontend        frontend          Up
```

If all show "Up" or "Up (healthy)" → **YOU'RE READY TO DEMO!** ✅

---

## 📊 DEMO FLOW FOR YOUR EXAMINER

### E-Commerce Platform Demo (http://localhost:3001)

**Time: ~5-7 minutes**

1. **Home Page**
   - Show product catalog
   - Demonstrate responsive design
   - Point out modern UI with Tailwind CSS

2. **Register New Account**
   - Click "Register"
   - Fill in details:
     - Email: `demo@test.com`
     - Password: `Demo123!`
     - Name: `Demo User`
   - Explain JWT authentication happening in background

3. **Login**
   - Login with credentials just created
   - Show JWT token stored (browser DevTools → Application → Cookies)

4. **Browse Products**
   - Click on products
   - Add to cart
   - Explain products come from Product Service (8082)
   - Response cached in Redis

5. **Checkout**
   - Review order
   - Explain order goes to Order Service (8083)
   - Explain all requests go through API Gateway (8080)
   - Explain rate limiting applied automatically

### Admin Dashboard Demo (http://localhost:3000)

**Time: ~5-7 minutes**

1. **Login as Admin**
   - URL: http://localhost:3000
   - Email: `admin@apigateway.com`
   - Password: `admin123`

2. **Dashboard Overview**
   - Show real-time metrics:
     - Total requests
     - Active users
     - Service health
     - Response times

3. **AI Predictions**
   - Navigate to "Predictions"
   - Show ML predictions for:
     - LSTM model (short-term)
     - Prophet model (time-series)
     - Predicted RPS per service

4. **Rate Limiting**
   - Show current rate limits
   - Show requests blocked
   - Explain AI recommends limits based on traffic

5. **Service Health**
   - Show all microservices healthy
   - Uptimes and status

6. **Traffic Analytics**
   - Show real-time traffic patterns
   - Requests distribution
   - Response time trends

---

## 🎤 TECHNICAL EXPLANATION (For When Examiner Asks)

### System Architecture

**Say this:**
```
"This system has 11 containerized services:

INFRASTRUCTURE LAYER:
- PostgreSQL (3 databases) - one per service
- Redis - for caching and rate limiting
- Kafka - for event streaming
- Zookeeper - Kafka coordination

APPLICATION LAYER:
- API Gateway (8080) - central routing point
- User Service (8081) - manages users
- Product Service (8082) - manages products
- Order Service (8083) - manages orders
- AI Service (8000) - ML predictions

PRESENTATION LAYER:
- Admin Dashboard (3000) - monitoring
- E-commerce (3001) - shopping platform

All services communicate via REST APIs and Kafka events.
The gateway applies JWT authentication and AI-powered rate limiting.
"
```

### How Rate Limiting Works

**Say this:**
```
"Our AI-powered rate limiting works like this:

1. User makes request
2. Request goes to API Gateway
3. Gateway checks current rate limit
4. Gateway logs request to Kafka
5. AI Service consumes logs from Kafka
6. AI analyzes traffic patterns using:
   - LSTM neural networks for short-term prediction
   - Prophet for time-series forecasting
7. AI calculates recommended rate limits
8. AI publishes recommendations to Kafka
9. Gateway applies new limits automatically

This makes rate limiting adaptive - it learns from actual traffic
and adjusts limits intelligently. No manual tuning needed!
"
```

### Why Microservices

**Say this:**
```
"We use microservices architecture because:

1. INDEPENDENT SCALING - Each service scales based on its own load
2. FAULT ISOLATION - If one service fails, others keep running
3. INDEPENDENT DEPLOYMENT - Can deploy services separately
4. TECHNOLOGY FLEXIBILITY - Each service can use different tech
5. TEAM SCALABILITY - Different teams work on different services

Trade-off: More complex, but more resilient and scalable.
We manage complexity with Docker, proper monitoring, and event streaming.
"
```

---

## 🛑 STOPPING THE SYSTEM

When done with your demo:

```cmd
:: Graceful shutdown
docker compose -f infra\docker-compose.yml down

:: Or stop individual service for debugging
docker compose -f infra\docker-compose.yml stop <service-name>
```

---

## 🚨 IF SOMETHING GOES WRONG

### "Service won't start"
```cmd
:: Check logs
docker compose -f infra\docker-compose.yml logs <service-name>

:: Restart it
docker compose -f infra\docker-compose.yml restart <service-name>
```

### "Port already in use"
```cmd
:: Close the app using that port
:: Or use: netstat -ano | findstr :<port>
```

### "Frontend blank/not loading"
```cmd
:: Clear browser cache: Ctrl+Shift+Del
:: Refresh page: F5 or Ctrl+R
```

### "Database connection failed"
```cmd
:: Check database is running
docker compose -f infra\docker-compose.yml logs user-db
```

---

## 📞 QUICK REFERENCE

| What | Where | URL |
|------|-------|-----|
| **E-commerce** | Browser | http://localhost:3001 |
| **Admin Panel** | Browser | http://localhost:3000 |
| **API Gateway Health** | Browser | http://localhost:8080/actuator/health |
| **Check All Services** | cmd | `docker compose -f infra\docker-compose.yml ps` |
| **View Logs** | cmd | `docker compose -f infra\docker-compose.yml logs -f` |
| **Stop Everything** | cmd | `docker compose -f infra\docker-compose.yml down` |

---

## 🎯 REMEMBER FOR YOUR PRESENTATION

✅ **What Makes This Project Special:**
- AI-powered intelligent rate limiting
- Real-time ML predictions
- Microservices architecture
- Event-driven with Kafka
- Complete monitoring dashboard
- Production-ready setup

✅ **Show These:**
1. System is fully containerized
2. 11 services running smoothly
3. Real-time AI predictions working
4. Beautiful admin dashboard
5. Working e-commerce platform

✅ **Say These:**
1. "This system has 11 containerized services"
2. "Uses AI/ML for intelligent rate limiting"
3. "Event-driven architecture with Kafka"
4. "Independent microservices that scale separately"
5. "Real-time monitoring and analytics"

---

**🚀 YOU'RE READY! GO PRESENT YOUR PROJECT WITH CONFIDENCE!**

*All 11 services. All working. All automatically started with one command.*

