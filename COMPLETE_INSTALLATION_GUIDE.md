# Complete Installation Guide - API Manager Dashboard

## 🚀 From Zero to Running Dashboard

This guide will take you from a fresh computer to a fully working API monitoring dashboard.

## Prerequisites

### 1. Install Node.js
```bash
# Download from https://nodejs.org (LTS version recommended)
# Or using package managers:

# Windows (using Chocolatey)
choco install nodejs

# macOS (using Homebrew)
brew install node

# Ubuntu/Debian
curl -fsSL https://deb.nodesource.com/setup_lts.x | sudo -E bash -
sudo apt-get install -y nodejs

# Verify installation
node --version  # Should show v18+ or v20+
npm --version   # Should show 9+ or 10+
```

### 2. Install MySQL Database
```bash
# Windows
# Download MySQL Installer from https://dev.mysql.com/downloads/installer/

# macOS
brew install mysql
brew services start mysql

# Ubuntu/Debian
sudo apt update
sudo apt install mysql-server
sudo systemctl start mysql
sudo systemctl enable mysql

# Set root password (remember this!)
sudo mysql_secure_installation
```

### 3. Install Git (if not already installed)
```bash
# Windows: Download from https://git-scm.com/
# macOS: git --version (will prompt to install if needed)
# Ubuntu/Debian: sudo apt install git
```

## Step-by-Step Installation

### Step 1: Clone or Download the Project
```bash
# If you have the project files, navigate to the directory
cd path/to/api-manager-dashboard

# Or if cloning from repository
git clone <repository-url>
cd api-manager-dashboard
```

### Step 2: Database Setup
```bash
# 1. Login to MySQL
mysql -u root -p
# Enter your MySQL root password

# 2. Create database and user
CREATE DATABASE api_manager;
CREATE USER 'api_user'@'localhost' IDENTIFIED BY 'secure_password123';
GRANT ALL PRIVILEGES ON api_manager.* TO 'api_user'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

### Step 3: Backend Setup
```bash
# Navigate to backend directory
cd backend

# Install dependencies
npm install

# Create environment file
cp .env.example .env

# Edit .env file with your database credentials
# Use notepad, nano, or any text editor
notepad .env  # Windows
nano .env     # Linux/macOS
```

**Edit `.env` file:**
```env
# Database Configuration
DB_HOST=localhost
DB_PORT=3306
DB_NAME=api_manager
DB_USER=api_user
DB_PASSWORD=secure_password123

# Server Configuration
NODE_ENV=development
PORT=5000

# Security
JWT_SECRET=your-super-secret-jwt-key-here-make-it-long-and-random
API_KEY_SECRET=another-secret-for-api-keys

# Optional: External Services
REDIS_URL=redis://localhost:6379
```

### Step 4: Initialize Database
```bash
# Still in backend directory
# Run database migrations and setup
npm run setup-db

# Or manually run the setup script
node scripts/setup-database.js
```

### Step 5: Frontend Setup
```bash
# Open new terminal and navigate to frontend
cd ../frontend

# Install dependencies
npm install

# Create environment file
cp .env.example .env

# Edit frontend .env (usually no changes needed)
notepad .env  # Windows
nano .env     # Linux/macOS
```

**Frontend `.env` should contain:**
```env
# API Configuration - Use proxy path since Vite proxy is configured
VITE_API_BASE_URL=/api

# Application Configuration
VITE_APP_NAME=API Manager Dashboard
VITE_APP_VERSION=1.0.0

# Development Configuration
VITE_ENABLE_DEVTOOLS=true
```

### Step 6: Start the Application

**Option A: Manual Start (Recommended for first time)**
```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend (open new terminal)
cd frontend
npm run dev
```

**Option B: Automated Start**
```bash
# Windows PowerShell
.\start-dev.ps1

# Linux/macOS
./start-dev.sh
```

### Step 7: Verify Installation
```bash
# Test backend
curl http://localhost:5000/health
# Should return: {"status":"OK","timestamp":"..."}

# Test frontend
# Open browser to http://localhost:3000
# Should show the dashboard
```

## Troubleshooting Common Issues

### Issue 1: Database Connection Failed
```bash
# Check MySQL is running
# Windows
net start mysql

# macOS
brew services start mysql

# Linux
sudo systemctl start mysql

# Test connection
mysql -u api_user -p api_manager
```

### Issue 2: Port Already in Use
```bash
# Find what's using the port
# Windows
netstat -ano | findstr :5000
netstat -ano | findstr :3000

# Linux/macOS
lsof -i :5000
lsof -i :3000

# Kill the process or change ports in .env files
```

### Issue 3: npm install fails
```bash
# Clear npm cache
npm cache clean --force

# Delete node_modules and reinstall
rm -rf node_modules package-lock.json
npm install

# Or use yarn instead
npm install -g yarn
yarn install
```

### Issue 4: CORS Errors
```bash
# Make sure both servers are running
# Backend: http://localhost:5000
# Frontend: http://localhost:3000

# Check browser console for specific errors
# Ensure .env files are configured correctly
```

## Production Deployment

### Using Docker (Recommended)
```bash
# Build and run with Docker Compose
docker-compose up -d

# Or build manually
docker build -t api-manager-backend ./backend
docker build -t api-manager-frontend ./frontend
```

### Manual Production Setup
```bash
# Backend
cd backend
npm install --production
npm run build  # if build script exists
NODE_ENV=production npm start

# Frontend
cd frontend
npm install
npm run build
# Serve the dist folder with nginx or similar
```

## Next Steps

### 1. Generate Test Data
```bash
# Create sample APIs and request logs
node generate-test-data.js
```

### 2. Add Real APIs
```bash
# Add popular free APIs for testing
node setup-demo-apis.js
```

### 3. Access the Dashboard
- Open http://localhost:3000
- Navigate through all panels
- Add your own APIs via the API Manager

## File Structure Overview
```
api-manager-dashboard/
├── backend/                 # Node.js API server
│   ├── models/             # Database models
│   ├── routes/             # API endpoints
│   ├── services/           # Background services
│   ├── middleware/         # Express middleware
│   └── scripts/            # Setup and utility scripts
├── frontend/               # React dashboard
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── pages/          # Dashboard pages
│   │   ├── contexts/       # React contexts
│   │   └── utils/          # Utility functions
│   └── public/             # Static assets
├── scripts/                # Deployment scripts
└── docs/                   # Documentation
```

## Support

If you encounter issues:
1. Check the troubleshooting section above
2. Verify all prerequisites are installed
3. Ensure database is running and accessible
4. Check browser console for frontend errors
5. Check terminal output for backend errors

The system should now be fully operational! 🎉