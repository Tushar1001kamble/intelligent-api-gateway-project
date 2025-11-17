# 🚀 QUICK START - 5 SIMPLE STEPS TO RUN THE PROJECT

## FOR YOUR PRESENTATION - DO THIS EXACTLY

---

## 📍 STEP 1: START DOCKER DESKTOP (2 minutes)

### What to do:
1. Click **Windows Start Button** (bottom left)
2. Type **"Docker Desktop"**
3. Press **Enter**
4. **Wait** - Look at bottom right corner for 🐋 icon
5. Verify you see **green checkmark** next to Docker icon

### ✅ Success when:
- Green Docker icon appears in system tray
- Docker application opens (blue window)

### ❌ If doesn't work:
- Try clicking the Windows Start menu again
- Search for "Docker"
- Right-click Docker Desktop and select "Run as administrator"

---

## 📍 STEP 2: OPEN PROJECT FOLDER (30 seconds)

### What to do:
1. Press **Windows Key + E** (opens File Explorer)
2. Navigate to folder: `d:\Final year project\API Gateway_project\API Gateway project\API Gateway project code`

### ✅ Verify you see:
- ✅ `infra` folder
- ✅ `gateway` folder
- ✅ `frontend` folder
- ✅ `start-docker.bat` file
- ✅ `.env` file

---

## 📍 STEP 3: START THE SYSTEM (1 click!)

### EASIEST WAY - Double-click this file:

```
start-docker.bat
```

### OR MANUAL WAY - Run these commands:

```powershell
cd infra
docker-compose up -d --build
```

### What happens:
- Black terminal window appears
- Shows downloading Docker images
- Shows starting containers
- Takes **5-10 minutes** first time
- Takes **1-2 minutes** next time

---

## 📍 STEP 4: WAIT FOR ALL SERVICES TO START (2-3 minutes)

### What to look for:

Terminal should show something like:
```
✔ zookeeper Healthy
✔ kafka Healthy
✔ redis Healthy
✔ user-db Healthy
✔ product-db Healthy
✔ order-db Healthy
✔ user-service Healthy
✔ product-service Healthy
✔ order-service Healthy
✔ gateway Healthy
✔ ai-service Healthy
✔ frontend Healthy
```

### How to verify:
```powershell
cd infra
docker-compose ps
```

Should show all with **"Up (healthy)"** status ✅

---

## 📍 STEP 5: OPEN IN BROWSER

### E-Commerce Platform (Main Demo):
**Go to:** `http://localhost:3001`

✅ You should see: Shopping website with products

**What to show:**
- Browse products
- Click "Register" to create account
- Login with your account
- Add items to cart
- Show checkout page

---

### Admin Dashboard (Analytics):
**Go to:** `http://localhost:3000`

✅ You should see: Login page

**Login credentials:**
```
Email:    admin@apigateway.com
Password: admin123
```

**What to show:**
- Overview: Real-time metrics
- Predictions: AI traffic forecasting
- Rate Limiting: Current limits and effectiveness
- Service Health: All services are healthy
- Traffic: Real-time traffic charts
- Logs: Request logs

---

## ✨ THAT'S IT! 

Your system is now running and ready to present! 🎉

---

## 📱 DEMO FLOW FOR EXAMINER

**Total time: 20 minutes**

### 1. **Show startup process** (2 min)
   - Show Docker terminal starting
   - Explain what each service does
   - Show all services becoming healthy

### 2. **Show E-commerce** (7 min)
   - Explain: "This is what end users see"
   - Register a new account
   - Login with account
   - Browse products
   - Add to cart
   - Show checkout page

### 3. **Show Admin Dashboard** (7 min)
   - Explain: "This is what system admin sees"
   - Login with admin credentials
   - Show Overview page with metrics
   - Show AI Predictions page
   - Show Rate Limiting page
   - Show Service Health page

### 4. **Explain Architecture** (4 min)
   - Point to different services in terminal
   - Explain how they communicate
   - Explain the AI rate limiting

---

## 🛑 STOP EVERYTHING (After presentation)

```powershell
cd infra
docker-compose down
```

---

## ⚡ IF SOMETHING GOES WRONG

### Docker won't start:
- Restart computer
- Try again

### Port already in use:
```powershell
cd infra
docker-compose down
# Wait 10 seconds
docker-compose up -d --build
```

### Service unhealthy:
```powershell
cd infra
docker-compose logs -f
# Look for error messages
```

### Website won't load:
- Wait 30 more seconds
- Refresh browser
- Check if Gateway is running: `curl http://localhost:8080/actuator/health`

---

## ✅ BEFORE PRESENTATION CHECKLIST

- [ ] Docker installed
- [ ] Project folder accessible
- [ ] Tested running system once before
- [ ] Know your demo script
- [ ] Have timings prepared (20-25 minutes total)
- [ ] Backup: print architecture diagram

---

**REMEMBER: Practice once before the real presentation! 💪**

