# Installation Scripts Guide

This directory contains automated installation scripts that will install ALL dependencies required for the Intelligent API Gateway & E-commerce Platform project in one go.

## 📋 Available Scripts

### 1. PowerShell Script (Recommended for Windows)
**File**: `install-all-dependencies.ps1`

**Features**:
- ✅ Comprehensive prerequisite checking
- ✅ Colored output for better readability
- ✅ Detailed error messages and warnings
- ✅ Verification of installed components
- ✅ Automatic environment file creation
- ✅ Installation summary and next steps

**Usage**:
```powershell
# Run with default settings
.\install-all-dependencies.ps1

# Run with verbose output
.\install-all-dependencies.ps1 -Verbose

# Skip specific checks
.\install-all-dependencies.ps1 -SkipJavaCheck
.\install-all-dependencies.ps1 -SkipPythonCheck
```

### 2. Bash Script (Linux/macOS)
**File**: `install-all-dependencies.sh`

**Features**:
- ✅ Unix/Linux compatible
- ✅ Colored terminal output
- ✅ Automatic permission handling
- ✅ Error handling and recovery
- ✅ Environment file creation

**Usage**:
```bash
# Make the script executable
chmod +x install-all-dependencies.sh

# Run the script
./install-all-dependencies.sh
```

### 3. Batch Script (Windows CMD)
**File**: `install-all-dependencies.bat`

**Features**:
- ✅ Simple Windows CMD compatibility
- ✅ No PowerShell required
- ✅ Basic error handling
- ✅ Step-by-step progress

**Usage**:
```cmd
# Double-click the file or run from CMD
install-all-dependencies.bat
```

## 🚀 What Gets Installed

### Root Dependencies
- Express.js (for mock API server)
- CORS middleware
- Concurrently (for running multiple processes)

### Frontend Dependencies (Admin Dashboard)
- React 18
- TypeScript
- Vite
- Tailwind CSS
- React Router
- Axios
- Recharts (for charts)
- Framer Motion (for animations)
- All development dependencies

### Frontend Dependencies (User E-commerce)
- React 18
- TypeScript
- Vite
- Tailwind CSS
- React Router
- Axios
- Framer Motion
- React Hot Toast
- Lucide React (icons)
- All development dependencies

### Backend Dependencies (Spring Boot Services)
- User Service (Spring Boot 3, Spring Security, JWT, PostgreSQL, H2)
- Product Service (Spring Boot 2.7, Spring Data JPA, Kafka)
- Order Service (Spring Boot, Spring Data JPA)
- All Maven dependencies compiled

### Python Dependencies (AI Service)
- FastAPI
- Uvicorn
- NumPy
- Pandas
- Scikit-learn
- TensorFlow (optional)
- Prophet (optional)
- All requirements from requirements.txt

### Environment Files
- `.env` (root configuration)
- `frontend/.env` (admin dashboard configuration)
- `user-frontend/.env` (e-commerce configuration)

## 📋 Prerequisites

Before running any installation script, ensure you have:

### Required Software
1. **Java 17+** - [Download from Adoptium](https://adoptium.net/)
2. **Node.js 18+** - [Download from nodejs.org](https://nodejs.org/)
3. **npm** (comes with Node.js)
4. **Git** - [Download from git-scm.com](https://git-scm.com/)

### Optional Software
5. **Python 3.8+** - [Download from python.org](https://www.python.org/downloads/)
6. **PostgreSQL** - [Download from postgresql.org](https://www.postgresql.org/download/)

### System Requirements
- **RAM**: 8GB minimum, 16GB recommended
- **Storage**: 5GB free space
- **Network**: Internet connection for downloading dependencies

## 🔍 Installation Process

The scripts perform the following steps:

### Step 1: Prerequisite Check
- Verifies Java installation (version 17+)
- Verifies Node.js and npm installation
- Verifies Python installation (optional)
- Verifies PostgreSQL installation (optional)
- Verifies Git installation
- Reports any missing prerequisites

### Step 2: Root Dependencies
- Installs Express.js and other root packages
- Sets up the mock API server dependencies

### Step 3: Frontend Dependencies
- Installs Admin Dashboard (frontend) dependencies
- Installs User E-commerce (user-frontend) dependencies
- Downloads all npm packages (~500MB)

### Step 4: Backend Dependencies
- Compiles User Service with Maven
- Compiles Product Service with Maven
- Compiles Order Service with Maven
- Downloads all Maven dependencies (~200MB)

### Step 5: Python Dependencies
- Installs AI Service dependencies
- Downloads Python packages (~300MB if TensorFlow included)

### Step 6: Environment Setup
- Creates `.env` files with default configuration
- Sets up service URLs
- Configures database connections

### Step 7: Verification
- Checks that all components installed successfully
- Reports any failures or warnings
- Provides next steps

## ⏱️ Installation Time

Expected installation times (with good internet connection):

| Component | Time | Size |
|-----------|------|------|
| Root Dependencies | 1-2 min | ~50MB |
| Frontend Dependencies | 3-5 min | ~500MB |
| Backend Dependencies | 5-10 min | ~200MB |
| Python Dependencies | 2-5 min | ~300MB |
| **Total** | **15-25 min** | **~1GB** |

## ✅ Verification

After installation completes, verify everything is installed:

### Check Node Modules
```bash
# Should exist and contain packages
ls node_modules
ls frontend/node_modules
ls user-frontend/node_modules
```

### Check Maven Builds
```bash
# Should exist and contain compiled classes
ls user-service/target
ls product-service/target
ls order-service/target
```

### Check Python Packages
```bash
# Should list installed packages
pip list | grep fastapi
pip list | grep uvicorn
```

### Check Environment Files
```bash
# Should exist
cat .env
cat frontend/.env
cat user-frontend/.env
```

## 🔧 Troubleshooting

### Issue: "Java not found"
**Solution**: Install Java 17+ from [Adoptium](https://adoptium.net/) and ensure it's in your PATH

### Issue: "Node.js not found"
**Solution**: Install Node.js 18+ from [nodejs.org](https://nodejs.org/) and restart your terminal

### Issue: "npm install failed"
**Solution**: 
```bash
# Clear npm cache
npm cache clean --force

# Delete node_modules and try again
rm -rf node_modules
npm install
```

### Issue: "Maven build failed"
**Solution**:
```bash
# Use Maven wrapper instead
cd user-service
./mvnw clean compile -DskipTests

# Or install Maven separately
```

### Issue: "pip install failed"
**Solution**:
```bash
# Upgrade pip
python -m pip install --upgrade pip

# Try installing again
pip install -r ai-service/requirements.txt
```

### Issue: "Permission denied" (Linux/Mac)
**Solution**:
```bash
# Make script executable
chmod +x install-all-dependencies.sh

# Run with sudo if needed (not recommended)
sudo ./install-all-dependencies.sh
```

### Issue: "Execution policy" error (Windows PowerShell)
**Solution**:
```powershell
# Allow script execution for current session
Set-ExecutionPolicy -ExecutionPolicy Bypass -Scope Process

# Then run the script
.\install-all-dependencies.ps1
```

## 📊 What to Do After Installation

### 1. Start the Mock API Server
```bash
node mock-api-server.js
```
Expected output: "Mock User Service running on port 8081"

### 2. Start the Frontend
```bash
cd user-frontend
npm run dev
```
Expected output: "Local: http://localhost:3001/"

### 3. Access the Application
Open your browser and navigate to: http://localhost:3001

### 4. Test the Application
- Register a new user account
- Browse products
- Add items to cart
- Complete checkout process

## 🎯 Quick Start Commands

After installation, use these commands:

```bash
# Start everything (automated)
./start-simple.ps1          # Windows PowerShell
./start-simple.sh           # Linux/Mac

# Start manually
node mock-api-server.js     # Terminal 1
cd user-frontend && npm run dev  # Terminal 2

# Stop all services
./stop-all.ps1              # Windows
./stop-all.sh               # Linux/Mac
```

## 📚 Additional Resources

- **Complete Setup Guide**: `COMPLETE_PROJECT_SETUP_GUIDE.md`
- **Project Structure**: `PROJECT_STRUCTURE.md`
- **Dual System README**: `DUAL_SYSTEM_README.md`
- **Login Setup**: `LOGIN_SETUP_README.md`

## 🆘 Getting Help

If you encounter issues:

1. **Check the logs**: Look for error messages in the terminal output
2. **Verify prerequisites**: Ensure all required software is installed
3. **Check versions**: Make sure you have the correct versions (Java 17+, Node 18+)
4. **Clear caches**: Try clearing npm cache and node_modules
5. **Read documentation**: Check the COMPLETE_PROJECT_SETUP_GUIDE.md
6. **Check network**: Ensure you have a stable internet connection

## 🎉 Success Indicators

You'll know the installation was successful when:

- ✅ All prerequisite checks pass
- ✅ No error messages during installation
- ✅ `node_modules` directories exist in frontend folders
- ✅ `target` directories exist in backend services
- ✅ `.env` files are created
- ✅ Mock API server starts without errors
- ✅ Frontend application loads at http://localhost:3001
- ✅ You can register and login to the application

---

**Note**: The installation scripts are idempotent, meaning you can run them multiple times safely. They will skip already installed components and only install what's missing.

**Happy coding! 🚀**
