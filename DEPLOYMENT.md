# 🚀 API Manager Dashboard - Complete Deployment Guide

This guide provides **step-by-step instructions** for deploying the API Manager Dashboard. Written for both technical and non-technical users.

## 📋 Table of Contents

1. [🎯 Quick Start (Recommended)](#-quick-start-recommended)
2. [📦 Prerequisites](#-prerequisites)
3. [⚙️ Environment Setup](#️-environment-setup)
4. [🔧 Development Setup](#-development-setup)
5. [🏭 Production Deployment](#-production-deployment)
6. [🐳 Docker Deployment (Easy)](#-docker-deployment-easy)
7. [☁️ Cloud Deployment](#️-cloud-deployment)
8. [📊 Monitoring & Maintenance](#-monitoring--maintenance)
9. [🔧 Troubleshooting](#-troubleshooting)
10. [📞 Getting Help](#-getting-help)

## 🎯 Quick Start (Recommended)

**For non-technical users**: Use Docker - it's the easiest way!

```bash
# 1. Download the project
git clone <your-repository-url>
cd api-manager-dashboard

# 2. Copy environment file
cp .env.example .env

# 3. Start everything with Docker
docker-compose up -d

# 4. Open in browser
# Frontend: http://localhost:3000
# Backend API: http://localhost:5000
```

**That's it!** 🎉 Your API Manager is now running!

---

## 📦 Prerequisites

### 💻 What You Need to Install

#### Option 1: Docker (Easiest - Recommended for beginners)
- **Docker Desktop**: [Download here](https://www.docker.com/products/docker-desktop/)
  - Windows: Download and run installer
  - Mac: Download and run installer  
  - Linux: Follow [installation guide](https://docs.docker.com/engine/install/)

#### Option 2: Manual Installation (For developers)
- **Node.js**: [Download v18+](https://nodejs.org/en/download/)
- **MySQL**: [Download v8.0+](https://dev.mysql.com/downloads/mysql/)
- **Git**: [Download here](https://git-scm.com/downloads)

### 🖥️ System Requirements

| Component | Minimum | Recommended |
|-----------|---------|-------------|
| **CPU** | 2 cores | 4+ cores |
| **RAM** | 4GB | 8GB+ |
| **Storage** | 10GB free | 50GB+ SSD |
| **OS** | Windows 10, macOS 10.15, Ubuntu 18.04+ | Latest versions |

### ✅ Quick System Check

**Windows Users:**
```powershell
# Check if you have the requirements
node --version    # Should show v18+
npm --version     # Should show v9+
mysql --version   # Should show v8.0+
docker --version  # Should show v20+
```

**Mac/Linux Users:**
```bash
# Check if you have the requirements
node --version    # Should show v18+
npm --version     # Should show v9+
mysql --version   # Should show v8.0+
docker --version  # Should show v20+
```

## ⚙️ Environment Setup

### 📥 Step 1: Download the Project

**Using Git (Recommended):**
```bash
git clone <your-repository-url>
cd api-manager-dashboard
```

**Or Download ZIP:**
1. Go to your repository page
2. Click "Code" → "Download ZIP"
3. Extract the ZIP file
4. Open terminal/command prompt in the extracted folder

### 📦 Step 2: Install Dependencies

**If using Docker (Skip to Docker section):**
```bash
# Just copy the environment file
cp .env.example .env
```

**If installing manually:**
```bash
# Install everything at once
npm install

# Or install step by step
cd backend && npm install
cd ../frontend && npm install
```

### 🔧 Step 3: Configuration Files

#### 📄 Main Environment File (`.env`)

Copy and edit the main environment file:

```bash
# Copy the template
cp .env.example .env

# Edit with your settings (use any text editor)
nano .env  # Linux/Mac
notepad .env  # Windows
```

**Example `.env` file:**
```env
# 🗄️ Database Settings
MYSQL_ROOT_PASSWORD=your_root_password_here
MYSQL_DATABASE=api_manager_db
MYSQL_USER=api_user
MYSQL_PASSWORD=your_secure_password_here

# 🌐 Application URLs
FRONTEND_URL=http://localhost:3000
BACKEND_URL=http://localhost:5000

# 🔐 Security (Generate random strings)
JWT_SECRET=your_super_secret_jwt_key_here_make_it_long
API_KEY_SECRET=another_super_secret_key_for_api_keys

# 📊 Features
ENABLE_MONITORING=true
ENABLE_RATE_LIMITING=true
LOG_LEVEL=info
```

#### 🔑 How to Generate Secure Keys

**Online Generator (Easy):**
- Visit: https://www.uuidgenerator.net/
- Copy the generated UUID for JWT_SECRET and API_KEY_SECRET

**Command Line:**
```bash
# Generate random keys
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

#### 📁 Backend Configuration (`backend/.env`)

```env
# Database
DB_HOST=mysql
DB_PORT=3306
DB_NAME=api_manager_db
DB_USER=api_user
DB_PASSWORD=your_secure_password_here

# Server
PORT=5000
NODE_ENV=production

# Security
JWT_SECRET=your_jwt_secret_from_main_env
API_KEY_SECRET=your_api_key_secret_from_main_env

# Features
HEALTH_CHECK_INTERVAL=30000
RATE_LIMIT_ENABLED=true
```

#### 🎨 Frontend Configuration (`frontend/.env`)

```env
# API Connection
VITE_API_BASE_URL=http://localhost:5000
VITE_API_TIMEOUT=10000

# App Info
VITE_APP_NAME=API Manager Dashboard
VITE_APP_VERSION=1.0.0

# Features
VITE_ENABLE_REAL_TIME=true
VITE_ENABLE_ANALYTICS=true
VITE_ENABLE_EXPORT=true
```

## 🔧 Development Setup

### 🗄️ Step 1: Database Setup

#### Option A: Using Docker (Recommended)
```bash
# Start MySQL with Docker
docker run --name mysql-api-manager \
  -e MYSQL_ROOT_PASSWORD=your_root_password \
  -e MYSQL_DATABASE=api_manager_db \
  -e MYSQL_USER=api_user \
  -e MYSQL_PASSWORD=your_password \
  -p 3306:3306 \
  -d mysql:8.0
```

#### Option B: Local MySQL Installation

**Windows:**
1. Download MySQL from [official site](https://dev.mysql.com/downloads/mysql/)
2. Run installer and follow setup wizard
3. Remember your root password!

**Mac:**
```bash
# Using Homebrew
brew install mysql
brew services start mysql
```

**Linux (Ubuntu/Debian):**
```bash
sudo apt update
sudo apt install mysql-server
sudo systemctl start mysql
```

#### 🔧 Create Database and User

```bash
# Connect to MySQL
mysql -u root -p

# Run these commands in MySQL
```

```sql
-- Create database
CREATE DATABASE api_manager_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Create user
CREATE USER 'api_user'@'localhost' IDENTIFIED BY 'your_secure_password';
CREATE USER 'api_user'@'%' IDENTIFIED BY 'your_secure_password';

-- Grant permissions
GRANT ALL PRIVILEGES ON api_manager_db.* TO 'api_user'@'localhost';
GRANT ALL PRIVILEGES ON api_manager_db.* TO 'api_user'@'%';

-- Apply changes
FLUSH PRIVILEGES;

-- Exit MySQL
EXIT;
```

### 📊 Step 2: Initialize Database Schema

```bash
# Import the database schema
mysql -u api_user -p api_manager_db < database_schema.sql

# Or if you prefer step by step:
cd backend
node scripts/setup-database.js
```

### 🚀 Step 3: Start Development Servers

#### Option A: Start Everything at Once
```bash
# Start both frontend and backend
npm run dev
```

#### Option B: Start Individually (for debugging)

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
# Backend will start on http://localhost:5000
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
# Frontend will start on http://localhost:3000
```

### ✅ Step 4: Verify Everything Works

#### 🌐 Check in Browser
1. **Frontend**: Open http://localhost:3000
2. **Backend API**: Open http://localhost:5000/health

#### 🔍 Quick Health Check
```bash
# Test backend
curl http://localhost:5000/health

# Test frontend (should return HTML)
curl http://localhost:3000

# Test API endpoints
curl http://localhost:5000/api/external-apis
```

#### 🎯 Expected Results
- ✅ Frontend loads without errors
- ✅ Backend returns `{"status": "ok"}` 
- ✅ Database connection works
- ✅ You can add APIs in the dashboard

### 🐛 Common Development Issues

**Port already in use:**
```bash
# Find what's using the port
lsof -i :5000  # Mac/Linux
netstat -ano | findstr :5000  # Windows

# Kill the process or use different port
export PORT=5001  # Mac/Linux
set PORT=5001     # Windows
```

**Database connection failed:**
```bash
# Check MySQL is running
sudo systemctl status mysql  # Linux
brew services list | grep mysql  # Mac

# Test connection manually
mysql -u api_user -p -h localhost api_manager_db
```

## 🏭 Production Deployment

**For live websites and business use**

### 🎯 Production Checklist

Before deploying to production, ensure you have:

- [ ] **Domain name** (e.g., api-manager.yourcompany.com)
- [ ] **SSL certificate** (Let's Encrypt is free)
- [ ] **Production server** (VPS, AWS, etc.)
- [ ] **Backup strategy** planned
- [ ] **Monitoring** set up
- [ ] **Strong passwords** for all services

### 🖥️ Server Requirements

| Component | Minimum | Recommended |
|-----------|---------|-------------|
| **CPU** | 2 cores | 4+ cores |
| **RAM** | 4GB | 8GB+ |
| **Storage** | 20GB SSD | 50GB+ SSD |
| **Bandwidth** | 100GB/month | Unlimited |

### 🚀 Production Setup Options

#### Option 1: Docker Production (Recommended)

**Step 1: Prepare Production Environment**
```bash
# On your production server
git clone <your-repository-url>
cd api-manager-dashboard

# Copy and edit production environment
cp .env.example .env.production
nano .env.production
```

**Step 2: Production Environment Variables**
```env
# .env.production
NODE_ENV=production

# Database (use strong passwords!)
MYSQL_ROOT_PASSWORD=super_secure_root_password_here
MYSQL_DATABASE=api_manager_prod
MYSQL_USER=api_user_prod
MYSQL_PASSWORD=very_secure_production_password

# URLs (use your domain)
FRONTEND_URL=https://your-domain.com
BACKEND_URL=https://api.your-domain.com

# Security (generate new keys for production!)
JWT_SECRET=production_jwt_secret_64_characters_long_random_string_here
API_KEY_SECRET=production_api_key_secret_64_characters_long_random_string

# SSL/Security
SSL_ENABLED=true
SECURE_COOKIES=true

# Monitoring
LOG_LEVEL=warn
ENABLE_MONITORING=true
```

**Step 3: Start Production Services**
```bash
# Use production docker-compose file
docker-compose -f docker-compose.prod.yml up -d

# Or with environment file
docker-compose --env-file .env.production up -d
```

#### Option 2: Manual Production Setup

**Step 1: Build Applications**
```bash
# Build frontend for production
cd frontend
npm run build

# Build backend (if needed)
cd ../backend
npm run build
```

**Step 2: Set up Process Manager (PM2)**
```bash
# Install PM2 globally
npm install -g pm2

# Create PM2 configuration
```

Create `ecosystem.config.js`:
```javascript
module.exports = {
  apps: [{
    name: 'api-manager-backend',
    script: './backend/server.js',
    instances: 'max',
    exec_mode: 'cluster',
    env_production: {
      NODE_ENV: 'production',
      PORT: 5000,
      DB_HOST: 'localhost',
      DB_NAME: 'api_manager_prod'
    },
    error_file: './logs/backend-error.log',
    out_file: './logs/backend-out.log',
    log_file: './logs/backend-combined.log',
    time: true,
    max_memory_restart: '1G'
  }]
};
```

```bash
# Start with PM2
pm2 start ecosystem.config.js --env production

# Save PM2 configuration
pm2 save

# Set up PM2 to start on boot
pm2 startup
```

### 🌐 Web Server Setup (Nginx)

**Step 1: Install Nginx**
```bash
# Ubuntu/Debian
sudo apt update
sudo apt install nginx

# CentOS/RHEL
sudo yum install nginx

# Start Nginx
sudo systemctl start nginx
sudo systemctl enable nginx
```

**Step 2: Configure Nginx**

Create `/etc/nginx/sites-available/api-manager`:
```nginx
# Redirect HTTP to HTTPS
server {
    listen 80;
    server_name your-domain.com www.your-domain.com;
    return 301 https://$server_name$request_uri;
}

# Main HTTPS server
server {
    listen 443 ssl http2;
    server_name your-domain.com www.your-domain.com;
    
    # SSL Configuration
    ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-RSA-AES256-GCM-SHA512:DHE-RSA-AES256-GCM-SHA512;
    ssl_prefer_server_ciphers off;
    
    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Strict-Transport-Security "max-age=63072000" always;
    
    # Frontend (React build)
    location / {
        root /path/to/api-manager-dashboard/frontend/dist;
        try_files $uri $uri/ /index.html;
        
        # Cache static assets
        location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2)$ {
            expires 1y;
            add_header Cache-Control "public, immutable";
        }
    }
    
    # Backend API
    location /api/ {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        
        # Timeouts
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
    
    # Health check
    location /health {
        proxy_pass http://localhost:5000;
        access_log off;
    }
}
```

**Step 3: Enable Site**
```bash
# Enable the site
sudo ln -s /etc/nginx/sites-available/api-manager /etc/nginx/sites-enabled/

# Test configuration
sudo nginx -t

# Reload Nginx
sudo systemctl reload nginx
```

### 🔒 SSL Certificate Setup

**Using Let's Encrypt (Free SSL):**
```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx

# Get SSL certificate
sudo certbot --nginx -d your-domain.com -d www.your-domain.com

# Test auto-renewal
sudo certbot renew --dry-run
```

### 🗄️ Production Database Setup

**Step 1: Secure MySQL Installation**
```bash
# Run security script
sudo mysql_secure_installation

# Follow prompts:
# - Set root password
# - Remove anonymous users
# - Disallow root login remotely
# - Remove test database
```

**Step 2: Create Production Database**
```sql
-- Connect as root
mysql -u root -p

-- Create production database
CREATE DATABASE api_manager_prod CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Create production user
CREATE USER 'api_user_prod'@'localhost' IDENTIFIED BY 'very_secure_production_password';
GRANT ALL PRIVILEGES ON api_manager_prod.* TO 'api_user_prod'@'localhost';

-- Import schema
USE api_manager_prod;
SOURCE /path/to/database_schema.sql;

FLUSH PRIVILEGES;
EXIT;
```

### 🔥 Firewall Configuration

```bash
# Configure UFW (Ubuntu Firewall)
sudo ufw default deny incoming
sudo ufw default allow outgoing

# Allow necessary ports
sudo ufw allow ssh
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# Enable firewall
sudo ufw enable

# Check status
sudo ufw status
```

### 1. Build Applications

```bash
# Build frontend for production
npm run build:frontend

# Build backend (if applicable)
npm run build:backend
```

### 2. Database Configuration

#### Production Database Setup

```sql
-- Create production database
CREATE DATABASE api_manager_prod;
CREATE USER 'api_user_prod'@'%' IDENTIFIED BY 'very_secure_production_password';
GRANT ALL PRIVILEGES ON api_manager_prod.* TO 'api_user_prod'@'%';

-- Create indexes for performance
USE api_manager_prod;
CREATE INDEX idx_request_logs_timestamp ON request_logs(timestamp);
CREATE INDEX idx_request_logs_endpoint ON request_logs(endpoint);
CREATE INDEX idx_request_logs_status ON request_logs(status);
CREATE INDEX idx_api_keys_key ON api_keys(api_key);
```

### 3. Production Environment Variables

Update production environment files with secure values:

```env
# backend/.env.production
NODE_ENV=production
DB_HOST=your-production-db-host
DB_NAME=api_manager_prod
DB_USER=api_user_prod
DB_PASSWORD=very_secure_production_password
FRONTEND_URL=https://your-domain.com
LOG_LEVEL=warn
```

### 4. Process Management

#### Using PM2 (Recommended)

```bash
# Install PM2 globally
npm install -g pm2

# Create PM2 ecosystem file
```

Create `ecosystem.config.js`:

```javascript
module.exports = {
  apps: [{
    name: 'api-manager-backend',
    script: './backend/server.js',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 5000
    },
    error_file: './logs/backend-error.log',
    out_file: './logs/backend-out.log',
    log_file: './logs/backend-combined.log',
    time: true
  }]
};
```

```bash
# Start with PM2
pm2 start ecosystem.config.js

# Save PM2 configuration
pm2 save

# Setup PM2 startup script
pm2 startup
```

### 5. Web Server Configuration

#### Nginx Configuration

Create `/etc/nginx/sites-available/api-manager`:

```nginx
server {
    listen 80;
    server_name your-domain.com;
    
    # Redirect HTTP to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;
    
    # SSL Configuration
    ssl_certificate /path/to/your/certificate.crt;
    ssl_certificate_key /path/to/your/private.key;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-RSA-AES256-GCM-SHA512:DHE-RSA-AES256-GCM-SHA512;
    
    # Frontend (React build)
    location / {
        root /path/to/intelligent-api-manager-dashboard/frontend/dist;
        try_files $uri $uri/ /index.html;
        
        # Cache static assets
        location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
            expires 1y;
            add_header Cache-Control "public, immutable";
        }
    }
    
    # Backend API
    location /api/ {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        
        # Timeouts
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
    
    # Health check endpoint
    location /health {
        proxy_pass http://localhost:5000;
        access_log off;
    }
    
    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "no-referrer-when-downgrade" always;
    add_header Content-Security-Policy "default-src 'self' http: https: data: blob: 'unsafe-inline'" always;
}
```

Enable the site:

```bash
sudo ln -s /etc/nginx/sites-available/api-manager /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

## 🐳 Docker Deployment (Easy)

**This is the easiest way to deploy!** Docker handles everything for you.

### 🚀 Quick Docker Setup

#### Step 1: Install Docker
- **Windows/Mac**: Download [Docker Desktop](https://www.docker.com/products/docker-desktop/)
- **Linux**: Follow [installation guide](https://docs.docker.com/engine/install/)

#### Step 2: Prepare Environment
```bash
# Copy environment template
cp .env.example .env

# Edit the file with your settings
# Windows: notepad .env
# Mac/Linux: nano .env
```

#### Step 3: Start Everything
```bash
# Start all services (MySQL, Backend, Frontend)
docker-compose up -d

# This will:
# ✅ Download required images
# ✅ Create MySQL database
# ✅ Start backend server
# ✅ Start frontend server
# ✅ Set up networking between services
```

#### Step 4: Access Your Application
- **Frontend Dashboard**: http://localhost:3000
- **Backend API**: http://localhost:5000
- **Database**: localhost:3306 (if you need direct access)

### 📊 Docker Management Commands

```bash
# 👀 View running containers
docker-compose ps

# 📋 View logs
docker-compose logs -f

# 📋 View logs for specific service
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f mysql

# 🔄 Restart services
docker-compose restart

# 🛑 Stop everything
docker-compose down

# 🗑️ Stop and remove everything (including data)
docker-compose down -v

# 🔄 Update and restart
docker-compose pull
docker-compose up -d
```

### 🔧 Docker Troubleshooting

**Port conflicts:**
```bash
# Check what's using ports
docker ps
netstat -tulpn | grep :3000

# Change ports in docker-compose.yml if needed
```

**Out of disk space:**
```bash
# Clean up Docker
docker system prune -a
docker volume prune
```

**Container won't start:**
```bash
# Check logs for errors
docker-compose logs backend
docker-compose logs mysql

# Restart specific service
docker-compose restart mysql
```

### 2. Individual Docker Containers

#### Backend Container

```bash
cd backend
docker build -t api-manager-backend .
docker run -d \
  --name api-manager-backend \
  -p 5000:5000 \
  --env-file .env \
  api-manager-backend
```

#### Frontend Container

```bash
cd frontend
docker build -t api-manager-frontend .
docker run -d \
  --name api-manager-frontend \
  -p 3000:80 \
  api-manager-frontend
```

### 3. Docker Compose Production Configuration

Create `docker-compose.prod.yml`:

```yaml
version: '3.8'

services:
  mysql:
    image: mysql:8.0
    restart: unless-stopped
    environment:
      MYSQL_ROOT_PASSWORD: ${MYSQL_ROOT_PASSWORD}
      MYSQL_DATABASE: ${MYSQL_DATABASE}
      MYSQL_USER: ${MYSQL_USER}
      MYSQL_PASSWORD: ${MYSQL_PASSWORD}
    volumes:
      - mysql_data:/var/lib/mysql
      - ./backend/config/mysql.cnf:/etc/mysql/conf.d/custom.cnf:ro
    networks:
      - api-manager-network

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile.prod
    restart: unless-stopped
    environment:
      NODE_ENV: production
    depends_on:
      - mysql
    networks:
      - api-manager-network

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile.prod
    restart: unless-stopped
    depends_on:
      - backend
    networks:
      - api-manager-network

  nginx:
    image: nginx:alpine
    restart: unless-stopped
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx/nginx.conf:/etc/nginx/nginx.conf:ro
      - ./nginx/ssl:/etc/nginx/ssl:ro
    depends_on:
      - frontend
      - backend
    networks:
      - api-manager-network

volumes:
  mysql_data:

networks:
  api-manager-network:
    driver: bridge
```

## Cloud Deployment

### AWS Deployment

#### Using AWS ECS

1. **Create ECR repositories**:
```bash
aws ecr create-repository --repository-name api-manager-backend
aws ecr create-repository --repository-name api-manager-frontend
```

2. **Build and push images**:
```bash
# Get login token
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin <account-id>.dkr.ecr.us-east-1.amazonaws.com

# Build and push backend
docker build -t api-manager-backend ./backend
docker tag api-manager-backend:latest <account-id>.dkr.ecr.us-east-1.amazonaws.com/api-manager-backend:latest
docker push <account-id>.dkr.ecr.us-east-1.amazonaws.com/api-manager-backend:latest

# Build and push frontend
docker build -t api-manager-frontend ./frontend
docker tag api-manager-frontend:latest <account-id>.dkr.ecr.us-east-1.amazonaws.com/api-manager-frontend:latest
docker push <account-id>.dkr.ecr.us-east-1.amazonaws.com/api-manager-frontend:latest
```

3. **Create ECS task definition** and **service**.

#### Using AWS Elastic Beanstalk

```bash
# Install EB CLI
pip install awsebcli

# Initialize Elastic Beanstalk
eb init

# Create environment
eb create production

# Deploy
eb deploy
```

### Google Cloud Platform

#### Using Google Cloud Run

```bash
# Build and deploy backend
gcloud builds submit --tag gcr.io/PROJECT-ID/api-manager-backend ./backend
gcloud run deploy api-manager-backend --image gcr.io/PROJECT-ID/api-manager-backend --platform managed

# Build and deploy frontend
gcloud builds submit --tag gcr.io/PROJECT-ID/api-manager-frontend ./frontend
gcloud run deploy api-manager-frontend --image gcr.io/PROJECT-ID/api-manager-frontend --platform managed
```

### Azure Deployment

#### Using Azure Container Instances

```bash
# Create resource group
az group create --name api-manager-rg --location eastus

# Create container instances
az container create \
  --resource-group api-manager-rg \
  --name api-manager-backend \
  --image your-registry/api-manager-backend:latest \
  --ports 5000

az container create \
  --resource-group api-manager-rg \
  --name api-manager-frontend \
  --image your-registry/api-manager-frontend:latest \
  --ports 80
```

## 📊 Monitoring & Maintenance

### 🔍 Health Monitoring

#### Built-in Health Checks

The application includes built-in health monitoring:

```bash
# Check application health
curl http://localhost:5000/health

# Expected response:
{
  "status": "ok",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "uptime": 3600,
  "database": "connected",
  "services": {
    "api": "healthy",
    "monitoring": "active"
  }
}
```

#### System Monitoring

**Check System Resources:**
```bash
# CPU and Memory usage
htop
# or
top

# Disk usage
df -h

# Check specific processes
ps aux | grep node
ps aux | grep mysql
```

**Docker Monitoring:**
```bash
# Container resource usage
docker stats

# Container health
docker-compose ps
```

### 📋 Log Management

#### Application Logs

**Backend Logs:**
```bash
# View live logs
tail -f backend/logs/combined.log
tail -f backend/logs/error.log

# Docker logs
docker-compose logs -f backend
```

**Frontend Logs:**
```bash
# Browser console (F12 → Console)
# Or check web server logs
tail -f /var/log/nginx/access.log
tail -f /var/log/nginx/error.log
```

#### Log Rotation Setup

Create `/etc/logrotate.d/api-manager`:
```
/path/to/api-manager-dashboard/backend/logs/*.log {
    daily
    missingok
    rotate 30
    compress
    delaycompress
    notifempty
    create 644 www-data www-data
    postrotate
        pm2 reload api-manager-backend
    endscript
}
```

### 💾 Backup Strategy

#### Automated Database Backup

Create `backup-database.sh`:
```bash
#!/bin/bash
# Daily database backup script

DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups/mysql"
DB_NAME="api_manager_prod"
DB_USER="api_user_prod"
DB_PASSWORD="your_production_password"

# Create backup directory
mkdir -p $BACKUP_DIR

# Create backup
mysqldump -u $DB_USER -p$DB_PASSWORD $DB_NAME > $BACKUP_DIR/api_manager_$DATE.sql

# Compress backup
gzip $BACKUP_DIR/api_manager_$DATE.sql

# Keep only last 7 days
find $BACKUP_DIR -name "api_manager_*.sql.gz" -mtime +7 -delete

echo "Backup completed: api_manager_$DATE.sql.gz"
```

**Set up daily backup:**
```bash
# Make script executable
chmod +x backup-database.sh

# Add to crontab (runs daily at 2 AM)
crontab -e
# Add this line:
0 2 * * * /path/to/backup-database.sh
```

#### Application Backup

```bash
#!/bin/bash
# backup-application.sh

DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups/application"
APP_DIR="/path/to/api-manager-dashboard"

mkdir -p $BACKUP_DIR

# Backup application files (excluding node_modules)
tar -czf $BACKUP_DIR/api_manager_app_$DATE.tar.gz \
  --exclude=node_modules \
  --exclude=.git \
  --exclude=logs \
  --exclude=frontend/dist \
  $APP_DIR

# Keep only last 30 days
find $BACKUP_DIR -name "api_manager_app_*.tar.gz" -mtime +30 -delete
```

### 📈 Performance Monitoring

#### Key Metrics to Monitor

1. **Response Time**: < 500ms average
2. **Error Rate**: < 1%
3. **CPU Usage**: < 80%
4. **Memory Usage**: < 80%
5. **Disk Usage**: < 90%
6. **Database Connections**: Monitor pool usage

#### Simple Monitoring Script

Create `monitor.sh`:
```bash
#!/bin/bash
# Simple monitoring script

# Check if services are running
if ! curl -f http://localhost:5000/health > /dev/null 2>&1; then
    echo "ALERT: Backend is down!" | mail -s "API Manager Alert" admin@yourcompany.com
fi

if ! curl -f http://localhost:3000 > /dev/null 2>&1; then
    echo "ALERT: Frontend is down!" | mail -s "API Manager Alert" admin@yourcompany.com
fi

# Check disk space
DISK_USAGE=$(df / | tail -1 | awk '{print $5}' | sed 's/%//')
if [ $DISK_USAGE -gt 90 ]; then
    echo "ALERT: Disk usage is ${DISK_USAGE}%" | mail -s "Disk Space Alert" admin@yourcompany.com
fi
```

### 🔄 Update Process

#### Application Updates

```bash
# 1. Backup current version
cp -r api-manager-dashboard api-manager-dashboard-backup

# 2. Pull latest changes
cd api-manager-dashboard
git pull origin main

# 3. Update dependencies
npm install
cd backend && npm install
cd ../frontend && npm install

# 4. Rebuild frontend
cd frontend && npm run build

# 5. Restart services
pm2 restart api-manager-backend
# or for Docker:
docker-compose restart
```

#### Database Updates

```bash
# 1. Backup database first
./backup-database.sh

# 2. Apply schema changes
mysql -u api_user_prod -p api_manager_prod < database_updates.sql

# 3. Verify changes
mysql -u api_user_prod -p api_manager_prod -e "SHOW TABLES;"
```

### 🚨 Alerting Setup

#### Email Alerts

**Install mail utility:**
```bash
# Ubuntu/Debian
sudo apt install mailutils

# Configure postfix when prompted
```

**Test email:**
```bash
echo "Test alert" | mail -s "Test Subject" admin@yourcompany.com
```

#### Webhook Alerts (Slack, Discord, etc.)

Create `alert.sh`:
```bash
#!/bin/bash
# Send alert to Slack webhook

WEBHOOK_URL="https://hooks.slack.com/services/YOUR/SLACK/WEBHOOK"
MESSAGE="$1"

curl -X POST -H 'Content-type: application/json' \
  --data "{\"text\":\"🚨 API Manager Alert: $MESSAGE\"}" \
  $WEBHOOK_URL
```

### 1. Health Monitoring

#### Application Health Checks

```bash
# Backend health check
curl -f http://localhost:5000/health || exit 1

# Frontend health check
curl -f http://localhost:3000 || exit 1
```

#### Database Health Check

```bash
# MySQL health check
mysqladmin ping -h localhost -u api_user -p
```

### 2. Log Management

#### Log Rotation

Create `/etc/logrotate.d/api-manager`:

```
/path/to/intelligent-api-manager-dashboard/backend/logs/*.log {
    daily
    missingok
    rotate 30
    compress
    delaycompress
    notifempty
    create 644 www-data www-data
    postrotate
        pm2 reload api-manager-backend
    endscript
}
```

### 3. Backup Strategy

#### Database Backup

```bash
#!/bin/bash
# backup-database.sh

DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups/mysql"
DB_NAME="api_manager"

mkdir -p $BACKUP_DIR

mysqldump -u api_user -p$DB_PASSWORD $DB_NAME > $BACKUP_DIR/api_manager_$DATE.sql

# Keep only last 7 days of backups
find $BACKUP_DIR -name "api_manager_*.sql" -mtime +7 -delete
```

#### Application Backup

```bash
#!/bin/bash
# backup-application.sh

DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups/application"
APP_DIR="/path/to/intelligent-api-manager-dashboard"

mkdir -p $BACKUP_DIR

tar -czf $BACKUP_DIR/api_manager_app_$DATE.tar.gz \
  --exclude=node_modules \
  --exclude=.git \
  --exclude=logs \
  $APP_DIR

# Keep only last 30 days of backups
find $BACKUP_DIR -name "api_manager_app_*.tar.gz" -mtime +30 -delete
```

### 4. Performance Monitoring

#### System Monitoring

```bash
# Install monitoring tools
npm install -g pm2-logrotate
pm2 install pm2-server-monit
```

#### Application Metrics

Monitor key metrics:
- Response time
- Request rate
- Error rate
- Database connection pool
- Memory usage
- CPU usage

## 🔧 Troubleshooting

### 🚨 Common Issues & Solutions

#### 1. "Cannot connect to database"

**Symptoms:**
- Backend won't start
- Error: "ECONNREFUSED" or "Access denied"

**Solutions:**
```bash
# Check if MySQL is running
sudo systemctl status mysql
# or for Docker:
docker-compose ps mysql

# Test database connection
mysql -u api_user -p -h localhost api_manager_db

# Check credentials in .env file
cat backend/.env | grep DB_

# Reset MySQL password if needed
sudo mysql
ALTER USER 'api_user'@'localhost' IDENTIFIED BY 'new_password';
FLUSH PRIVILEGES;
```

#### 2. "Port already in use"

**Symptoms:**
- Error: "EADDRINUSE :::5000"
- Cannot start backend/frontend

**Solutions:**
```bash
# Find what's using the port
lsof -i :5000  # Mac/Linux
netstat -ano | findstr :5000  # Windows

# Kill the process
kill -9 <PID>  # Mac/Linux
taskkill /PID <PID> /F  # Windows

# Or use different port
export PORT=5001  # Mac/Linux
set PORT=5001     # Windows
```

#### 3. "Frontend shows blank page"

**Symptoms:**
- White screen in browser
- Console errors about API connection

**Solutions:**
```bash
# Check if backend is running
curl http://localhost:5000/health

# Check frontend environment
cat frontend/.env | grep VITE_API_BASE_URL

# Rebuild frontend
cd frontend
rm -rf dist node_modules
npm install
npm run build

# Check browser console (F12) for errors
```

#### 4. "Docker containers won't start"

**Symptoms:**
- `docker-compose up` fails
- Containers exit immediately

**Solutions:**
```bash
# Check Docker logs
docker-compose logs

# Check specific service
docker-compose logs mysql
docker-compose logs backend

# Remove and recreate containers
docker-compose down -v
docker-compose up -d

# Check Docker disk space
docker system df
docker system prune -a  # Clean up if needed
```

#### 5. "SSL certificate errors"

**Symptoms:**
- "Not secure" in browser
- SSL certificate warnings

**Solutions:**
```bash
# Check certificate validity
openssl x509 -in /etc/letsencrypt/live/your-domain.com/fullchain.pem -text -noout

# Renew Let's Encrypt certificate
sudo certbot renew

# Test SSL configuration
openssl s_client -connect your-domain.com:443

# Check Nginx configuration
sudo nginx -t
```

#### 6. "High memory usage"

**Symptoms:**
- Server becomes slow
- Out of memory errors

**Solutions:**
```bash
# Check memory usage
free -h
htop

# Restart services to free memory
pm2 restart all
# or
docker-compose restart

# Check for memory leaks in logs
tail -f backend/logs/error.log

# Add swap space if needed (Linux)
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
```

### 🔍 Diagnostic Commands

#### System Health Check
```bash
# Complete system check script
#!/bin/bash
echo "=== API Manager Health Check ==="

# Check services
echo "1. Checking services..."
systemctl is-active mysql nginx
pm2 status

# Check ports
echo "2. Checking ports..."
netstat -tulpn | grep -E ':3000|:5000|:3306'

# Check disk space
echo "3. Checking disk space..."
df -h

# Check memory
echo "4. Checking memory..."
free -h

# Check API health
echo "5. Checking API health..."
curl -s http://localhost:5000/health | jq .

# Check database
echo "6. Checking database..."
mysql -u api_user -p -e "SELECT 1" api_manager_db

echo "=== Health check complete ==="
```

#### Log Analysis
```bash
# Check for errors in logs
grep -i error backend/logs/combined.log | tail -20

# Check API response times
grep "Request completed" backend/logs/combined.log | grep -o '"durationMs":[0-9]*' | sort -n

# Check most accessed endpoints
grep "Request started" backend/logs/combined.log | grep -o '"path":"[^"]*"' | sort | uniq -c | sort -nr
```

### 🆘 Emergency Procedures

#### Service Recovery
```bash
# Quick service restart
sudo systemctl restart mysql nginx
pm2 restart all

# Or for Docker
docker-compose restart

# If that doesn't work, full restart
sudo reboot
```

#### Database Recovery
```bash
# If database is corrupted
sudo systemctl stop mysql

# Check and repair tables
sudo myisamchk --recover /var/lib/mysql/api_manager_db/*.MYI

# Or restore from backup
mysql -u root -p api_manager_db < /backups/mysql/latest_backup.sql

sudo systemctl start mysql
```

#### Rollback Procedure
```bash
# Rollback to previous version
cd api-manager-dashboard-backup
pm2 stop all
cp -r * ../api-manager-dashboard/
cd ../api-manager-dashboard
pm2 start all
```

### Common Issues

#### 1. Database Connection Issues

**Problem**: Cannot connect to MySQL database

**Solutions**:
```bash
# Check MySQL service status
sudo systemctl status mysql

# Check database credentials
mysql -u api_user -p -h localhost api_manager

# Check firewall settings
sudo ufw status
sudo ufw allow 3306
```

#### 2. Port Already in Use

**Problem**: EADDRINUSE error

**Solutions**:
```bash
# Find process using port
lsof -i :5000
netstat -tulpn | grep :5000

# Kill process
kill -9 <PID>

# Or use different port
export PORT=5001
```

#### 3. Frontend Build Issues

**Problem**: Frontend build fails

**Solutions**:
```bash
# Clear cache
npm cache clean --force
rm -rf node_modules package-lock.json
npm install

# Check Node.js version
node --version
npm --version

# Update dependencies
npm update
```

#### 4. SSL Certificate Issues

**Problem**: HTTPS not working

**Solutions**:
```bash
# Check certificate validity
openssl x509 -in certificate.crt -text -noout

# Test SSL configuration
openssl s_client -connect your-domain.com:443

# Renew Let's Encrypt certificate
certbot renew
```

### Performance Optimization

#### Database Optimization

```sql
-- Add indexes for better performance
CREATE INDEX idx_request_logs_composite ON request_logs(timestamp, endpoint, status);
CREATE INDEX idx_api_keys_client ON api_keys(client_name);

-- Optimize MySQL configuration
SET GLOBAL innodb_buffer_pool_size = 1073741824; -- 1GB
SET GLOBAL query_cache_size = 268435456; -- 256MB
```

#### Application Optimization

```bash
# Enable gzip compression in Nginx
gzip on;
gzip_vary on;
gzip_min_length 1024;
gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;

# Enable caching
location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
    expires 1y;
    add_header Cache-Control "public, immutable";
}
```

### Security Hardening

#### 1. Firewall Configuration

```bash
# Configure UFW
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow ssh
sudo ufw allow 80
sudo ufw allow 443
sudo ufw enable
```

#### 2. SSL/TLS Configuration

```bash
# Generate strong DH parameters
openssl dhparam -out /etc/nginx/dhparam.pem 2048

# Update Nginx SSL configuration
ssl_dhparam /etc/nginx/dhparam.pem;
ssl_protocols TLSv1.2 TLSv1.3;
ssl_prefer_server_ciphers off;
```

#### 3. Application Security

```bash
# Update dependencies regularly
npm audit
npm audit fix

# Use security headers
helmet.contentSecurityPolicy({
  directives: {
    defaultSrc: ["'self'"],
    styleSrc: ["'self'", "'unsafe-inline'"],
    scriptSrc: ["'self'"],
    imgSrc: ["'self'", "data:", "https:"]
  }
});
```

## Support and Maintenance

### Regular Maintenance Tasks

1. **Weekly**:
   - Review application logs
   - Check system resources
   - Verify backups

2. **Monthly**:
   - Update dependencies
   - Review security patches
   - Optimize database

3. **Quarterly**:
   - Performance review
   - Security audit
   - Disaster recovery test

## 📞 Getting Help

### 🔍 Self-Diagnosis Steps

Before asking for help, try these steps:

1. **Check the logs:**
   ```bash
   # Backend logs
   tail -f backend/logs/combined.log
   tail -f backend/logs/error.log
   
   # Docker logs
   docker-compose logs -f
   
   # System logs
   sudo journalctl -u mysql -f
   sudo journalctl -u nginx -f
   ```

2. **Check system resources:**
   ```bash
   # Memory and CPU
   htop
   free -h
   
   # Disk space
   df -h
   
   # Network connections
   netstat -tulpn | grep -E ':3000|:5000|:3306'
   ```

3. **Test connectivity:**
   ```bash
   # Test backend
   curl http://localhost:5000/health
   
   # Test database
   mysql -u api_user -p -e "SELECT 1" api_manager_db
   
   # Test frontend
   curl http://localhost:3000
   ```

### 📚 Documentation Resources

- **Installation Guide**: `COMPLETE_INSTALLATION_GUIDE.md`
- **API Documentation**: `HOW_TO_ADD_REAL_APIS.md`
- **Architecture Overview**: `PROJECT_ARCHITECTURE.md`
- **Production Guide**: `PRODUCTION_READY_GUIDE.md`

### 🐛 Reporting Issues

When reporting issues, please include:

1. **Environment Information:**
   ```bash
   # System info
   uname -a
   node --version
   npm --version
   docker --version
   mysql --version
   
   # Application info
   git log -1 --oneline
   ```

2. **Error Details:**
   - Exact error message
   - Steps to reproduce
   - Expected vs actual behavior
   - Screenshots if applicable

3. **Log Files:**
   - Backend logs (last 50 lines)
   - Browser console errors
   - System logs if relevant

### 💬 Community Support

- **GitHub Issues**: Create detailed bug reports
- **Documentation**: Check existing guides first
- **Stack Overflow**: Tag with `api-manager-dashboard`

### 🚀 Professional Support

For business-critical deployments:

- **Deployment Assistance**: Professional setup service
- **Custom Configuration**: Tailored to your infrastructure
- **24/7 Monitoring**: Proactive issue detection
- **Performance Optimization**: Custom tuning for your workload

### 📋 Support Checklist

Before contacting support:

- [ ] Checked logs for error messages
- [ ] Verified system requirements
- [ ] Tested with minimal configuration
- [ ] Searched existing documentation
- [ ] Tried basic troubleshooting steps
- [ ] Gathered system information
- [ ] Can reproduce the issue consistently

---

## 🎉 Congratulations!

If you've made it this far, you should have a fully functional API Manager Dashboard! 

### 🚀 Next Steps

1. **Add your first API** in the dashboard
2. **Set up monitoring** for your critical APIs
3. **Configure alerts** for important events
4. **Customize** the dashboard for your needs
5. **Set up backups** for peace of mind

### 📈 Growing Your Setup

As your needs grow, consider:

- **Load balancing** for high traffic
- **Database clustering** for reliability
- **CDN integration** for global performance
- **Advanced monitoring** with tools like Grafana
- **Automated scaling** with Kubernetes

**Happy monitoring!** 🎯