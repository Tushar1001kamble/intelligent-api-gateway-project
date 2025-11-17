# 🚀 COMPLETE START GUIDE - FROM SCRATCH

## ✅ PREREQUISITES VERIFIED
- ✅ Node.js v22.17.0 installed
- ✅ npm installed
- ✅ All code is correct (no fixes needed!)

---

## 📋 STEP-BY-STEP INSTRUCTIONS

You need **3 TERMINALS** running at the same time.

---

### **TERMINAL 1️⃣ - MOCK API SERVER**

**Open CMD/PowerShell #1 and run:**

```cmd
d:
```

```cmd
cd "Final year project\API Gateway_project\API Gateway project\API Gateway project code"
```

```cmd
node mock-api-server.js
```

**✅ SUCCESS WHEN YOU SEE:**
```
Mock API servers started on ports 8080, 8081, 8082, 8083
Main API available at http://localhost:8080

Demo credentials:
  Email: admin@gmail.com
  Password: admin123
```

**🔴 LEAVE THIS TERMINAL RUNNING! Do NOT close it.**

---

### **TERMINAL 2️⃣ - E-COMMERCE USER FRONTEND**

**Open CMD/PowerShell #2 and run:**

```cmd
d:
```

```cmd
cd "Final year project\API Gateway_project\API Gateway project\API Gateway project code\user-frontend"
```

```cmd
npm run dev
```

**✅ SUCCESS WHEN YOU SEE:**
```
  VITE v5.4.21  ready in 1523 ms

  ➜  Local:   http://localhost:3001/
  ➜  Network: http://192.168.1.96:3001/
  ➜  press h + enter to show help
```

**🔴 LEAVE THIS TERMINAL RUNNING! Do NOT close it.**

---

### **TERMINAL 3️⃣ - ADMIN DASHBOARD**

**Open CMD/PowerShell #3 and run ONE BY ONE:**

#### Step 1: Navigate to frontend folder
```cmd
d:
```

```cmd
cd "Final year project\API Gateway_project\API Gateway project\API Gateway project code\frontend"
```

#### Step 2: Clean up (if needed)
```cmd
rmdir /s /q node_modules
```
*(Press Y if asked - ignore if folder doesn't exist)*

```cmd
del package-lock.json
```
*(Ignore "Could Not Find" message - that's OK)*

#### Step 3: Install dependencies
```cmd
npm cache clean --force
```

```cmd
npm install --legacy-peer-deps
```
**⏳ WAIT** - This will take 1-2 minutes. You should see packages being installed.

#### Step 4: Start the server
```cmd
npm run dev
```

**✅ SUCCESS WHEN YOU SEE:**
```
  VITE v5.0.0  ready in 2000ms

  ➜  Local:   http://localhost:3000/
  ➜  Network: use --host to expose
```

**🔴 LEAVE THIS TERMINAL RUNNING! Do NOT close it.**

---

## 🌐 OPEN YOUR BROWSER

Now all 3 terminals should be running. Open your browser:

### 1️⃣ **E-Commerce User Interface**
🔗 **URL:** http://localhost:3001

**Login Credentials:**
- Email: `admin@gmail.com`
- Password: `admin123`

### 2️⃣ **Admin Dashboard**
🔗 **URL:** http://localhost:3000

**Login Credentials:**
- Email: `admin@apigateway.com`
- Password: `admin123`

---

## 🎯 SUMMARY

**You should have 3 windows running:**

| Terminal | Service | Port | Status |
|----------|---------|------|--------|
| Terminal 1 | Mock API Server | 8080-8083 | ✅ Running |
| Terminal 2 | User Frontend (Vite) | 3001 | ✅ Running |
| Terminal 3 | Admin Dashboard (Vite) | 3000 | ✅ Running |

---

## ⚠️ TROUBLESHOOTING

### If Terminal 3 shows npm install error:

**Try this alternative:**

```cmd
npm install --force
```

If that fails too, share the **EXACT error message** with me.

### If you see "Port already in use":

**Kill the process:**
```cmd
netstat -ano | findstr :3000
taskkill /PID [NUMBER] /F
```
*(Replace [NUMBER] with the PID from previous command)*

---

## 🛑 TO STOP EVERYTHING

Press `Ctrl + C` in each terminal, then type `Y` when asked.

---

## 📝 NOTES

- ✅ No code changes were made
- ✅ All original files preserved
- ✅ Project runs as-is
- ✅ Both frontends use mock APIs (no real backend needed)

---

**🎉 START WITH TERMINAL 1, THEN 2, THEN 3!**

Let me know when you see all 3 servers running! 🚀
