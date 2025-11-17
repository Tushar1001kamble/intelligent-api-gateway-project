# Complete Project Setup Guide - Intelligent API Gateway & E-commerce Platform

## 📋 Table of Contents
1. [Project Overview](#project-overview)
2. [System Architecture](#system-architecture)
3. [Prerequisites & Installation](#prerequisites--installation)
4. [Complete Setup Instructions](#complete-setup-instructions)
5. [Running the Project](#running-the-project)
6. [User Guide](#user-guide)
7. [API Documentation](#api-documentation)
8. [Troubleshooting](#troubleshooting)
9. [Development Guide](#development-guide)

## 🎯 Project Overview

This project is a **comprehensive dual-purpose application** that demonstrates:

### 🛒 E-commerce Platform (User Side)
- Modern React-based shopping platform
- Product catalog with search and filtering
- Shopping cart and checkout functionality
- User authentication and profile management
- Order management and tracking
- Responsive design with Tailwind CSS

### 📊 API Gateway Dashboard (Admin Side)
- Real-time traffic monitoring and analytics
- Rate limiting configuration and management
- Service health monitoring
- Request logs and detailed analytics
- AI-powered predictions and insights
- Performance metrics and optimization

### 🔧 Backend Services
- **User Service**: Authentication and user management
- **Product Service**: Product catalog and inventory
- **Order Service**: Order processing and management
- **AI Service**: Machine learning predictions
- **Mock API Server**: Development and testing support

## 🏗️ System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    DUAL-SIDED SYSTEM                           │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  👨‍💼 ADMIN DASHBOARD (3000)      🛒 USER ECOMMERCE (3001)       │
│  ┌─────────────────────────┐    ┌─────────────────────────┐     │
│  │ • Real-time Monitoring  │    │ • Product Catalog       │     │
│  │ • Traffic Analytics     │    │ • Shopping Cart         │     │
│  │ • Rate Limiting Control │    │ • User Authentication   │     │
│  │ • Service Health        │    │ • Order Management      │     │
│  │ • AI Predictions        │    │ • Checkout Process      │     │
│  │ • Request Logs          │    │ • Profile Management    │     │
│  └─────────────────────────┘    └─────────────────────────┘     │
│              │                            │                     │
│              └────────────┬───────────────┘                     │
│                           │                                     │
├─────────────────────────────────────────────────────────────────┤
│                    BACKEND SERVICES                             │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  🌐 Mock API (8081)       👤 User Service (8081)               │
│  🛍️  Product Service (8082) 📦 Order Service (8083)            │
│  🤖 AI Service (8000)     🗄️  PostgreSQL Database              │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Technology Stack

#### Frontend Technologies
- **React 18** - Modern UI framework with hooks
- **TypeScript** - Type safety and better development experience
- **Vite** - Fast build tool and development server
- **Tailwind CSS** - Utility-first CSS framework
- **Framer Motion** - Smooth animations and transitions
- **React Router** - Client-side routing
- **Axios** - HTTP client for API calls
- **React Hot Toast** - Beautiful notifications

#### Backend Technologies
- **Spring Boot 3** - Java framework for microservices
- **Spring Security** - Authentication and authorization
- **Spring Data JPA** - Database abstraction layer
- **PostgreSQL** - Primary database
- **H2 Database** - In-memory database for development
- **JWT** - Stateless authentication tokens
- **Maven** - Build and dependency management

#### Development & Infrastructure
- **Node.js** - JavaScript runtime for frontend tooling
- **Express.js** - Mock API server
- **Python FastAPI** - AI service framework
- **Docker** - Containerization (optional)
- **PowerShell** - Automation scripts

## 📋 Prerequisites & Installation

### Required Software

#### 1. Java Development Kit (JDK) 17+
```powershell
# Download from: https://adoptium.net/
# Verify installation:
java --version
javac --version
```

#### 2. Node.js 18+ and npm
```powershell
# Download from: https://nodejs.org/
# Verify installation:
node --version
npm --version
```

#### 3. PostgreSQL Database
```powershell
# Download from: https://www.postgresql.org/download/
# Or use Docker:
docker run --name postgres -e POSTGRES_PASSWORD=postgres -p 5432:5432 -d postgres

# Verify installation:
psql --version
```

#### 4. Python 3.8+ (for AI Service)
```powershell
# Download from: https://www.python.org/downloads/
# Verify installation:
python --version
pip --version
```

#### 5. Git (for cloning repository)
```powershell
# Download from: https://git-scm.com/
# Verify installation:
git --version
```

### System Requirements
- **Operating System**: Windows 10+, macOS 10.15+, or Linux
- **RAM**: 8GB minimum, 16GB recommended
- **Storage**: 5GB free space
- **Network**: Internet connection for dependencies

## 🚀 Complete Setup Instructions

### Step 1: Clone the Repository
```powershell
# Clone the project
git clone <repository-url>
cd <project-directory>

# Verify project structure
dir
```

### Step 2: Database Setup

#### Option A: Automated Setup (Recommended)
```powershell
# Run the database setup script
.\setup-user-database.ps1
```

#### Option B: Manual Setup
```powershell
# Connect to PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE userdb;

# Create user (optional)
CREATE USER userservice WITH PASSWORD 'userpass';
GRANT ALL PRIVILEGES ON DATABASE userdb TO userservice;

# Exit PostgreSQL
\q
```

### Step 3: Install Dependencies

#### Install Root Dependencies
```powershell
# Install root package dependencies
npm install
```

#### Install Frontend Dependencies
```powershell
# Install admin dashboard dependencies
cd frontend
npm install
cd ..

# Install user ecommerce dependencies
cd user-frontend
npm install
cd ..
```

#### Install Python Dependencies (AI Service)
```powershell
# Install AI service dependencies
cd ai-service
pip install -r requirements.txt
cd ..
```

### Step 4: Environment Configuration

#### Create Environment Files
```powershell
# Copy example environment files
copy .env.example .env
copy frontend\.env.example frontend\.env
copy user-frontend\.env.example user-frontend\.env
```

#### Configure Environment Variables
Edit `.env` file:
```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=userdb
DB_USERNAME=postgres
DB_PASSWORD=postgres

# JWT Configuration
JWT_SECRET=your-secret-key-here-make-it-long-and-secure
JWT_EXPIRATION=86400000

# Service URLs
VITE_USER_SERVICE_URL=http://localhost:8081
VITE_PRODUCT_SERVICE_URL=http://localhost:8082
VITE_ORDER_SERVICE_URL=http://localhost:8083
VITE_GATEWAY_URL=http://localhost:8080
VITE_AI_SERVICE_URL=http://localhost:8000
```

### Step 5: Build Backend Services

#### Build User Service
```powershell
cd user-service
.\mvnw.cmd clean compile
cd ..
```

#### Build Product Service
```powershell
cd product-service
.\mvnw.cmd clean compile
cd ..
```

#### Build Order Service
```powershell
cd order-service
.\mvnw.cmd clean compile
cd ..
```

## 🏃‍♂️ Running the Project

### Quick Start (Automated)

#### Option 1: Complete System Startup
```powershell
# Start everything with one command
.\start-dual-system.ps1
```

#### Option 2: Simple Startup (Mock API)
```powershell
# Start with mock API server (faster, no database required)
.\start-simple.ps1
```

### Manual Startup (Step by Step)

#### Step 1: Start Mock API Server
```powershell
# Start the mock API server (provides all backend functionality)
node mock-api-server.js
```
✅ **Expected Output**: "Mock User Service running on port 8081"

#### Step 2: Start User Frontend (E-commerce)
```powershell
# In a new terminal window
cd user-frontend
npm run dev
```
✅ **Expected Output**: "Local: http://localhost:3001/"

#### Step 3: Start Admin Frontend (Optional)
```powershell
# In a new terminal window
cd frontend
npm run dev
```
✅ **Expected Output**: "Local: http://localhost:3000/"

### Advanced Startup (Real Backend Services)

#### Start Backend Services
```powershell
# Terminal 1: User Service
cd user-service
.\mvnw.cmd spring-boot:run -Dspring.profiles.active=dev

# Terminal 2: Product Service
cd product-service
.\mvnw.cmd spring-boot:run

# Terminal 3: Order Service
cd order-service
.\mvnw.cmd spring-boot:run

# Terminal 4: AI Service
cd ai-service
python app.py
```

#### Start Frontend Applications
```powershell
# Terminal 5: Admin Dashboard
cd frontend
npm run dev

# Terminal 6: User E-commerce
cd user-frontend
npm run dev
```

## 👥 User Guide

### Accessing the Applications

#### 🛒 E-commerce Platform (Primary Application)
- **URL**: http://localhost:3001
- **Purpose**: Customer shopping experience
- **Features**: Browse products, add to cart, checkout, user registration

#### 📊 Admin Dashboard (Optional)
- **URL**: http://localhost:3000
- **Purpose**: System monitoring and analytics
- **Login**: admin@gmail.com / admin123

### Demo User Accounts

| Role | Email | Password | Access Level |
|------|-------|----------|--------------|
| Admin | `admin@gmail.com` | `admin123` | Full system access |
| User | `user@gmail.com` | `user123` | E-commerce platform |
| Demo | `demo@apigateway.com` | `demo123` | Limited access |

### Using the E-commerce Platform

#### 1. Browse Products
- Visit http://localhost:3001
- Browse the product catalog
- Use search and category filters
- View product details

#### 2. User Registration
- Click "Register" in the header
- Fill in your details:
  - Username (unique)
  - Email address
  - Password (minimum 6 characters)
  - First and Last name
- Submit the form
- You'll be automatically logged in

#### 3. Shopping Cart
- Add products to cart from product pages
- View cart by clicking the cart icon
- Modify quantities or remove items
- Proceed to checkout

#### 4. Checkout Process
- Review your order
- Confirm shipping information
- Place your order
- View order confirmation

#### 5. Account Management
- Click your profile dropdown
- View/edit profile information
- Check order history
- Logout when done

### Using the Admin Dashboard

#### 1. Login as Administrator
- Visit http://localhost:3000
- Login with admin credentials
- Access the dashboard overview

#### 2. Monitor System Metrics
- **Overview**: Real-time system statistics
- **Traffic**: API usage patterns and trends
- **Service Health**: Monitor all services status
- **Rate Limiting**: Configure API rate limits
- **Request Logs**: Detailed API request logs

## 📚 API Documentation

### Authentication Endpoints

#### User Registration
```http
POST /api/users/register
Content-Type: application/json

{
  "username": "newuser",
  "email": "user@example.com",
  "password": "password123",
  "firstName": "John",
  "lastName": "Doe"
}
```

**Response:**
```json
{
  "token": "jwt-token-here",
  "user": {
    "id": 1,
    "username": "newuser",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe"
  }
}
```

#### User Login
```http
POST /api/users/login
Content-Type: application/json

{
  "username": "user@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "token": "jwt-token-here",
  "user": {
    "id": 1,
    "username": "user",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "role": "USER"
  }
}
```

### Product Endpoints

#### Get All Products
```http
GET /api/products?page=1&size=10&search=laptop&category=electronics
```

**Response:**
```json
{
  "content": [
    {
      "id": 1,
      "name": "MacBook Pro 16\"",
      "description": "Powerful laptop for developers",
      "price": 2499.99,
      "stockQuantity": 15,
      "category": {
        "id": 1,
        "name": "Laptops"
      },
      "imageUrl": "https://example.com/image.jpg"
    }
  ],
  "totalElements": 6,
  "totalPages": 1,
  "size": 10,
  "number": 0
}
```

#### Get Product by ID
```http
GET /api/products/{id}
```

### Health Check Endpoints

| Service | Health Check URL |
|---------|------------------|
| Mock API | http://localhost:8081/api/users/health |
| User Service | http://localhost:8081/actuator/health |
| Product Service | http://localhost:8082/actuator/health |
| Order Service | http://localhost:8083/actuator/health |
| AI Service | http://localhost:8000/health |

## 🔧 Troubleshooting

### Common Issues and Solutions

#### 1. "Login Failed" or "Failed to Fetch Products"
**Problem**: Mock API server not running
**Solution**:
```powershell
# Check if server is running
curl http://localhost:8081/api/users/health

# If not running, start it
node mock-api-server.js
```

#### 2. Port Already in Use
**Problem**: Port 3001 or 8081 is already occupied
**Solution**:
```powershell
# Find process using the port
netstat -ano | findstr :3001
netstat -ano | findstr :8081

# Kill the process (replace PID with actual process ID)
taskkill /PID <process-id> /F

# Or change ports in configuration files
```

#### 3. Frontend Not Loading
**Problem**: Dependencies not installed or build errors
**Solution**:
```powershell
# Reinstall dependencies
cd user-frontend
rm -rf node_modules package-lock.json
npm install

# Clear cache if needed
npm cache clean --force
```

#### 4. Database Connection Issues
**Problem**: PostgreSQL not running or wrong credentials
**Solution**:
```powershell
# Check PostgreSQL status
Get-Service postgresql*

# Start PostgreSQL
Start-Service postgresql*

# Verify connection
psql -U postgres -d userdb -c "SELECT 1;"
```

#### 5. Java/Maven Issues
**Problem**: Java version mismatch or Maven not found
**Solution**:
```powershell
# Check Java version (should be 17+)
java --version

# Use Maven wrapper instead of system Maven
cd user-service
.\mvnw.cmd --version
```

#### 6. CORS Errors
**Problem**: Cross-origin requests blocked
**Solution**: The mock server has CORS enabled. Check browser console for specific errors and ensure the API server is running.

### Service Status Verification

#### Quick Health Check
```powershell
# Test all services
curl http://localhost:3001                    # Frontend
curl http://localhost:8081/api/users/health   # Mock API
curl http://localhost:8000/health             # AI Service (if running)
```

#### Detailed Service Check
```powershell
# Check if processes are running
Get-Process | Where-Object {$_.ProcessName -like "*node*"}
Get-Process | Where-Object {$_.ProcessName -like "*java*"}
Get-Process | Where-Object {$_.ProcessName -like "*python*"}
```

### Performance Issues

#### Slow Loading
1. Check network tab in browser dev tools
2. Verify API response times
3. Clear browser cache
4. Restart development servers

#### Memory Issues
1. Close unused browser tabs
2. Restart development servers
3. Check system resources with Task Manager

### Log Analysis

#### Frontend Logs
- Open browser Developer Tools (F12)
- Check Console tab for JavaScript errors
- Check Network tab for failed API calls

#### Backend Logs
- Check terminal windows where services are running
- Look for error messages or stack traces
- Verify database connections

## 💻 Development Guide

### Project Structure Overview

```
project-root/
├── user-frontend/              # React e-commerce application
│   ├── src/
│   │   ├── components/         # Reusable UI components
│   │   ├── pages/              # Page components
│   │   ├── services/           # API service layers
│   │   ├── contexts/           # React contexts (Auth, Cart)
│   │   └── types/              # TypeScript definitions
│   ├── package.json
│   └── vite.config.ts
├── frontend/                   # Admin dashboard (optional)
├── user-service/               # Spring Boot user service
├── product-service/            # Spring Boot product service
├── order-service/              # Spring Boot order service
├── ai-service/                 # Python FastAPI AI service
├── mock-api-server.js          # Development mock server
├── package.json                # Root dependencies
└── *.ps1                       # PowerShell automation scripts
```

### Adding New Features

#### Frontend Development
1. **Create Components**: Add new components in `user-frontend/src/components/`
2. **Add Pages**: Create new pages in `user-frontend/src/pages/`
3. **Update Routing**: Modify `user-frontend/src/App.tsx`
4. **Add API Services**: Create services in `user-frontend/src/services/`
5. **Update Types**: Add TypeScript types in `user-frontend/src/types/`

#### Backend Development
1. **Mock API**: Add endpoints to `mock-api-server.js` for rapid prototyping
2. **Real Services**: Implement in respective Spring Boot services
3. **Database**: Update schema and migrations
4. **Testing**: Add unit and integration tests

### Code Style Guidelines

#### Frontend (TypeScript/React)
- Use functional components with hooks
- Implement proper TypeScript typing
- Follow React best practices
- Use Tailwind CSS for styling
- Implement proper error handling

#### Backend (Java/Spring Boot)
- Follow Spring Boot conventions
- Use proper REST API design
- Implement comprehensive error handling
- Add input validation
- Write unit tests

### Testing

#### Frontend Testing
```powershell
cd user-frontend
npm test
```

#### Backend Testing
```powershell
cd user-service
.\mvnw.cmd test
```

#### API Testing
```powershell
# Test authentication
curl -X POST http://localhost:8081/api/users/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin@gmail.com","password":"admin123"}'

# Test products
curl http://localhost:8081/api/products
```

### Building for Production

#### Frontend Build
```powershell
cd user-frontend
npm run build
# Output will be in user-frontend/dist/
```

#### Backend Build
```powershell
cd user-service
.\mvnw.cmd clean package
# JAR file will be in target/ directory
```

## 🎉 Success Verification

If everything is set up correctly, you should see:

### ✅ Frontend Application (Port 3001)
- E-commerce homepage loads successfully
- Product catalog displays 6 sample products
- User registration and login work
- Shopping cart functionality works
- Responsive design on mobile devices

### ✅ API Services (Port 8081)
- Health check returns success: http://localhost:8081/api/users/health
- Login API works with demo credentials
- Product API returns sample data
- CORS headers are properly configured

### ✅ User Experience
- **Registration**: Create new user accounts
- **Authentication**: Login/logout functionality
- **Shopping**: Browse, search, and add products to cart
- **Checkout**: Complete order placement process
- **Profile**: View and manage user profile

### ✅ Admin Features (Optional - Port 3000)
- Admin dashboard loads and shows metrics
- Real-time monitoring displays data
- Service health checks show status
- Rate limiting controls are functional

## 📞 Getting Help

### Documentation Resources
- [React Documentation](https://react.dev/)
- [Spring Boot Documentation](https://spring.io/projects/spring-boot)
- [Vite Documentation](https://vitejs.dev/)
- [Tailwind CSS Documentation](https://tailwindcss.com/)

### Common Commands Reference
```powershell
# Start the system
node mock-api-server.js          # Backend API
cd user-frontend && npm run dev  # Frontend

# Check running processes
netstat -ano | findstr :3001     # Frontend port
netstat -ano | findstr :8081     # API port

# Stop processes
taskkill /PID <process-id> /F    # Kill by process ID
Ctrl+C                           # Stop in terminal

# Restart everything
.\stop-all.ps1                   # Stop all services
.\start-simple.ps1               # Start everything
```

### Support Checklist
When seeking help, please provide:
1. **Operating System**: Windows version, macOS version, or Linux distribution
2. **Software Versions**: Node.js, Java, npm versions
3. **Error Messages**: Complete error messages from console/terminal
4. **Steps Taken**: What you were trying to do when the error occurred
5. **Browser Console**: Any JavaScript errors in browser dev tools

---

## 🎯 Final Notes

This project demonstrates a complete, production-ready e-commerce platform with:
- **Modern Frontend**: React 18 with TypeScript and Tailwind CSS
- **Robust Backend**: Spring Boot microservices with PostgreSQL
- **Real-time Features**: Live updates and responsive design
- **Security**: JWT authentication and input validation
- **Scalability**: Microservices architecture ready for production

The system is designed to be:
- **Easy to set up**: Automated scripts and clear documentation
- **Developer-friendly**: Hot reload, comprehensive error handling
- **Production-ready**: Proper security, validation, and error handling
- **Extensible**: Clean architecture for adding new features

**Happy coding! 🚀**