# Complete Project Analysis & Setup Guide

## 📋 Project Overview

This is an **Intelligent API Gateway with AI-Based Rate Limiting** - a comprehensive microservices-based e-commerce and API management platform.

### Dual-Purpose System

1. **Admin Dashboard** (Port 3000)
   - Real-time API traffic monitoring
   - Rate limiting configuration
   - Service health monitoring
   - AI-powered predictions
   - Request logs and analytics

2. **E-commerce Platform** (Port 3001)
   - Product catalog browsing
   - Shopping cart functionality
   - User authentication & registration
   - Order management
   - Checkout process

---

## 🏗️ System Architecture

### Frontend Applications
- **Admin Dashboard**: React 18 + TypeScript + Tailwind CSS (Port 3000)
- **User E-commerce**: React 18 + TypeScript + Tailwind CSS (Port 3001)

### Backend Microservices (Spring Boot 3 + Java 17)
- **API Gateway**: Spring Cloud Gateway (Port 8080)
  - Routing, authentication, rate limiting
  - JWT token validation
  - Redis-based caching
  - Kafka request logging

- **User Service** (Port 8081)
  - User authentication and management
  - JWT token generation
  - PostgreSQL database (Port 5432)

- **Product Service** (Port 8082)
  - Product catalog management
  - Category management
  - PostgreSQL database (Port 5433)

- **Order Service** (Port 8083)
  - Order processing
  - Order history
  - PostgreSQL database (Port 5434)

### AI Service (Python + FastAPI)
- **AI Service** (Port 8000)
  - LSTM-based traffic prediction
  - Prophet time series forecasting
  - Rate limit optimization
  - Kafka integration for predictions

### Infrastructure Services
- **Redis** (Port 6379) - Caching & rate limiting
- **Apache Kafka** (Port 9092) - Event streaming
- **Zookeeper** (Port 2181) - Kafka coordination
- **PostgreSQL** (3 instances) - Data persistence

---

## 📦 Required Software

### 1. Java Development Kit (JDK)
- **Version**: Java 17 or higher
- **Download**: https://adoptium.net/ or https://www.oracle.com/java/
- **Verify**: `java -version` and `javac -version`

### 2. Node.js & npm
- **Version**: Node.js 18+ and npm 8+
- **Download**: https://nodejs.org/ (LTS version)
- **Verify**: `node --version` and `npm --version`

### 3. Python
- **Version**: Python 3.8 or higher
- **Download**: https://www.python.org/downloads/
- **Verify**: `python --version` and `pip --version`

### 4. PostgreSQL (Optional for local deployment)
- **Version**: PostgreSQL 12+
- **Download**: https://www.postgresql.org/download/
- **Verify**: `psql --version`
- **Note**: Can be replaced with Docker or H2 in-memory database for development

### 5. Docker & Docker Compose (Optional for containerized deployment)
- **Docker Desktop**: https://www.docker.com/products/docker-desktop/
- **Verify**: `docker --version` and `docker-compose --version`

### 6. Maven (Included via Maven Wrapper)
- **No separate installation needed** - Project includes `mvnw.cmd` wrapper
- **Verify**: `cd user-service && .\mvnw.cmd --version`

---

## 🔧 Dependencies Breakdown

### Frontend Dependencies (Admin Dashboard - frontend/)

**Production Dependencies:**
```json
{
  "react": "^18.2.0",
  "react-dom": "^18.2.0",
  "react-router-dom": "^6.20.1",
  "axios": "^1.6.2",
  "recharts": "^2.8.0",
  "framer-motion": "^10.16.16",
  "@tanstack/react-query": "^5.8.4",
  "react-hot-toast": "^2.4.1"
}
```

**Development Dependencies:**
```json
{
  "@vitejs/plugin-react": "^4.1.1",
  "vite": "^5.0.0",
  "tailwindcss": "^3.3.6",
  "autoprefixer": "^10.4.16",
  "postcss": "^8.4.32",
  "typescript": "^5.2.2"
}
```

### Frontend Dependencies (E-commerce - user-frontend/)

**Production Dependencies:**
```json
{
  "react": "^18.2.0",
  "react-dom": "^18.2.0",
  "react-router-dom": "^6.8.1",
  "axios": "^1.6.0",
  "framer-motion": "^10.16.0",
  "react-hot-toast": "^2.4.1",
  "lucide-react": "^0.294.0",
  "clsx": "^2.0.0"
}
```

### Backend Dependencies (Java/Spring Boot)

**Spring Boot Version**: 3.2.0 (User/Product/Order Services) and 3.1.5 (Gateway)

**Key Dependencies:**
- Spring Boot Starter Web
- Spring Boot Starter Data JPA
- Spring Boot Starter Security
- Spring Boot Starter Actuator
- Spring Cloud Gateway (Gateway service only)
- PostgreSQL Driver
- Redis Reactive (Gateway only)
- Kafka
- JWT (jjwt-api, jjwt-impl, jjwt-jackson)

### AI Service Dependencies (Python)

```txt
fastapi==0.104.1
uvicorn[standard]==0.24.0
kafka-python==2.0.2
pydantic==2.5.0
python-multipart==0.0.6
numpy==1.24.3
pandas==2.0.3
scikit-learn==1.3.0
tensorflow==2.15.0
prophet==1.1.4
joblib==1.3.2
```

### Root Dependencies (mock-api-server.js)

```json
{
  "concurrently": "^8.2.2",
  "cors": "^2.8.5",
  "express": "^5.1.0"
}
```

---

## ⚙️ Environment Variables

### Required Environment Variables (.env file)

```env
# Security Configuration
JWT_SECRET=mySecretKey123456789

# User Service Database
USER_DB_USER=userservice
USER_DB_PASSWORD=userpass123
USER_DB_HOST=user-db (or localhost for local)
USER_DB_PORT=5432
USER_DB_NAME=userdb

# Product Service Database
PRODUCT_DB_USER=productservice
PRODUCT_DB_PASSWORD=productpass123
PRODUCT_DB_HOST=product-db (or localhost for local)
PRODUCT_DB_PORT=5432
PRODUCT_DB_NAME=productdb

# Order Service Database
ORDER_DB_USER=orderservice
ORDER_DB_PASSWORD=orderpass123
ORDER_DB_HOST=order-db (or localhost for local)
ORDER_DB_PORT=5432
ORDER_DB_NAME=orderdb

# Redis Configuration
REDIS_HOST=redis (or localhost for local)
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DATABASE=0

# Rate Limiting
RATE_LIMIT_IP_PER_MINUTE=60
RATE_LIMIT_USER_PER_MINUTE=120

# Kafka Configuration
KAFKA_BOOTSTRAP_SERVERS=kafka:29092 (or localhost:9092 for local)
KAFKA_TOPIC_GATEWAY_REQUESTS=gateway.requests
KAFKA_TOPIC_GATEWAY_PREDICTIONS=gateway.predictions
KAFKA_TOPIC_PRODUCT_CACHE_INVALIDATION=product.cache.invalidation
KAFKA_TOPIC_ORDER_EVENTS=order.events

# Service URLs (Internal Communication)
GATEWAY_URL=http://gateway:8080 (or http://localhost:8080)
USER_SERVICE_URL=http://user-service:8081
PRODUCT_SERVICE_URL=http://product-service:8082
ORDER_SERVICE_URL=http://order-service:8083
AI_SERVICE_URL=http://ai-service:8000

# Frontend Configuration
REACT_APP_API_URL=http://localhost:8080

# Application Configuration
SPRING_PROFILES_ACTIVE=docker (or dev for local)
LOG_LEVEL_ROOT=INFO
LOG_LEVEL_COM_APIGATEWAY=DEBUG

# AI Service Configuration
AI_MODEL_TYPE=LSTM
AI_PREDICTION_WINDOW_MINUTES=5
AI_TRAINING_DATA_DAYS=7
AI_MODEL_RETRAIN_HOURS=24
AI_HIGH_TRAFFIC_THRESHOLD=300
AI_CONFIDENCE_THRESHOLD=0.7

# Cache Configuration
CACHE_TTL_PRODUCTS_SECONDS=300
CACHE_TTL_CATEGORIES_SECONDS=600
CACHE_TTL_USER_PROFILE_SECONDS=900
```

---

## 🚀 Deployment Options

### Option 1: Docker Deployment (Recommended for Production)

**Requirements:**
- Docker Desktop installed
- 8GB RAM minimum
- All ports available (3000, 3001, 8000, 8080-8083, 5432-5434, 6379, 9092, 2181)

**Steps:**
1. Copy environment file:
   ```cmd
   copy .env.example .env
   ```

2. Navigate to infra directory and start all services:
   ```cmd
   cd infra
   docker-compose up --build -d
   ```

3. Wait for services to be healthy (2-3 minutes)

4. Access applications:
   - Admin Dashboard: http://localhost:3000
   - E-commerce: http://localhost:3001

**Stop Services:**
```cmd
cd infra
docker-compose down
```

### Option 2: Local Development (Without Docker)

**Requirements:**
- Java 17+
- Node.js 18+
- Python 3.8+
- PostgreSQL (or use H2 in-memory database)

**Quick Start (Simplified with Mock API):**

This uses a mock API server instead of real Spring Boot services for rapid testing.

1. Install root dependencies:
   ```cmd
   npm install
   ```

2. Install frontend dependencies:
   ```cmd
   cd frontend
   npm install
   cd ..

   cd user-frontend
   npm install
   cd ..
   ```

3. Start mock API server:
   ```cmd
   node mock-api-server.js
   ```
   - Mock API runs on port 8081
   - Provides all backend functionality for testing

4. Start Admin Dashboard (in new terminal):
   ```cmd
   cd frontend
   npm run dev
   ```
   - Admin Dashboard: http://localhost:3000

5. Start E-commerce Frontend (in new terminal):
   ```cmd
   cd user-frontend
   npm run dev
   ```
   - E-commerce: http://localhost:3001

**Full Local Development (Real Microservices):**

1. Setup PostgreSQL database:
   ```cmd
   # Create database
   psql -U postgres
   CREATE DATABASE userdb;
   CREATE DATABASE productdb;
   CREATE DATABASE orderdb;
   \q
   ```

2. Install Python dependencies (AI Service):
   ```cmd
   cd ai-service
   pip install -r requirements.txt
   cd ..
   ```

3. Build Java services (one-time):
   ```cmd
   cd user-service
   .\mvnw.cmd clean compile
   cd ..

   cd product-service
   .\mvnw.cmd clean compile
   cd ..

   cd order-service
   .\mvnw.cmd clean compile
   cd ..

   cd gateway
   .\mvnw.cmd clean compile
   cd ..
   ```

4. Start services (each in separate terminal):

   **Terminal 1 - User Service:**
   ```cmd
   cd user-service
   .\mvnw.cmd spring-boot:run -Dspring.profiles.active=dev
   ```

   **Terminal 2 - Product Service:**
   ```cmd
   cd product-service
   .\mvnw.cmd spring-boot:run -Dspring.profiles.active=dev
   ```

   **Terminal 3 - Order Service:**
   ```cmd
   cd order-service
   .\mvnw.cmd spring-boot:run -Dspring.profiles.active=dev
   ```

   **Terminal 4 - Gateway:**
   ```cmd
   cd gateway
   .\mvnw.cmd spring-boot:run -Dspring.profiles.active=dev
   ```

   **Terminal 5 - AI Service:**
   ```cmd
   cd ai-service
   python app.py
   ```

   **Terminal 6 - Admin Dashboard:**
   ```cmd
   cd frontend
   npm run dev
   ```

   **Terminal 7 - E-commerce:**
   ```cmd
   cd user-frontend
   npm run dev
   ```

---

## 📝 Available PowerShell Scripts

**Note**: These scripts require PowerShell Core (pwsh), not Windows PowerShell.

- `start-dual-system.ps1` - Start complete system with all services
- `start-simple.ps1` - Start with mock API server (no database)
- `setup-user-database.ps1` - Setup PostgreSQL databases
- `stop-all.ps1` - Stop all running services
- `validate-system.ps1` - Verify system health
- `test-ai-integration.ps1` - Test AI prediction pipeline
- `install-all-dependencies.ps1` - Install all dependencies

---

## 🔍 Service Verification

### Health Check URLs

After starting services, verify they are running:

**Backend Services:**
- Gateway: http://localhost:8080/actuator/health
- User Service: http://localhost:8081/actuator/health
- Product Service: http://localhost:8082/actuator/health
- Order Service: http://localhost:8083/actuator/health
- AI Service: http://localhost:8000/health

**Frontend Applications:**
- Admin Dashboard: http://localhost:3000
- E-commerce: http://localhost:3001

**Mock API:**
- Health: http://localhost:8081/api/users/health

### Expected Response
All health endpoints should return HTTP 200 with:
```json
{
  "status": "UP"
}
```

---

## 👥 Demo Credentials

### Admin Dashboard
- **Email**: admin@apigateway.com
- **Password**: admin123

### E-commerce Platform
- **Registration**: Create new account at http://localhost:3001
- **Demo User**: user@gmail.com / user123
- **Demo Admin**: admin@gmail.com / admin123

---

## 🔌 Ports Used

| Service | Port | Protocol |
|---------|------|----------|
| Admin Dashboard | 3000 | HTTP |
| E-commerce Frontend | 3001 | HTTP |
| AI Service | 8000 | HTTP |
| API Gateway | 8080 | HTTP |
| User Service | 8081 | HTTP |
| Product Service | 8082 | HTTP |
| Order Service | 8083 | HTTP |
| User Database | 5432 | PostgreSQL |
| Product Database | 5433 | PostgreSQL |
| Order Database | 5434 | PostgreSQL |
| Redis | 6379 | Redis |
| Kafka | 9092 | Kafka |
| Zookeeper | 2181 | Zookeeper |

---

## 📊 Project Statistics

- **Total Services**: 11 (3 frontend, 5 backend, 3 infrastructure)
- **Languages**: Java, TypeScript, Python, JavaScript
- **Frameworks**: Spring Boot, React, FastAPI
- **Databases**: PostgreSQL (3 instances), Redis
- **Message Queue**: Apache Kafka
- **Total Lines of Code**: ~50,000+ lines

---

## 🎯 Key Features

### Admin Dashboard
- Real-time traffic monitoring
- Service health status
- Rate limiting configuration
- Request logs with filtering
- AI-powered predictions
- Performance analytics

### E-commerce Platform
- Product catalog with search
- Shopping cart
- User authentication
- Order management
- Checkout process
- Responsive design

### Backend Services
- Microservices architecture
- JWT authentication
- Redis caching
- Kafka event streaming
- Rate limiting
- Health monitoring

### AI Service
- LSTM traffic prediction
- Prophet time series forecasting
- Automatic rate limit adjustment
- Confidence scoring
- Kafka integration

---

## 🛠️ Technology Stack Summary

### Frontend
- React 18
- TypeScript
- Vite
- Tailwind CSS
- Framer Motion
- React Router
- Axios
- React Hot Toast

### Backend
- Spring Boot 3
- Spring Cloud Gateway
- Spring Security
- Spring Data JPA
- Java 17
- Maven

### AI/ML
- Python 3.8+
- FastAPI
- TensorFlow
- Prophet
- scikit-learn
- Pandas/NumPy

### Infrastructure
- PostgreSQL 15
- Redis 7
- Apache Kafka
- Zookeeper
- Docker & Docker Compose

---

## 📚 Documentation Files

- `README.md` - Main project documentation
- `COMPLETE_PROJECT_SETUP_GUIDE.md` - Comprehensive setup guide
- `COMPLETE_INSTALLATION_GUIDE.md` - Installation instructions
- `PROJECT_ARCHITECTURE.md` - Architecture details
- `PROJECT_STRUCTURE.md` - Directory structure
- `DEPLOYMENT.md` - Deployment guide
- `TROUBLESHOOTING_GUIDE.md` - Common issues and solutions
- `DUAL_SYSTEM_README.md` - Dual-sided system explanation

---

## ⚠️ Important Notes

1. **PowerShell Scripts**: Many automation scripts require PowerShell Core (pwsh), not Windows PowerShell
2. **Port Conflicts**: Ensure all required ports are available before starting services
3. **RAM Requirements**: Minimum 8GB RAM recommended when running all services
4. **Startup Time**: Services may take 2-3 minutes to fully start
5. **Database**: PostgreSQL can be replaced with H2 in-memory database for development
6. **Mock API**: Fastest way to test frontend is using `node mock-api-server.js`

---

## 🎉 Success Criteria

Your system is fully running when:

✅ All health checks return HTTP 200
✅ Admin dashboard loads at http://localhost:3000
✅ E-commerce platform loads at http://localhost:3001
✅ User registration and login work
✅ Products display correctly
✅ Shopping cart functionality works
✅ No errors in browser console
✅ Backend services respond to API calls

---

## 📞 Next Steps

1. Choose deployment option (Docker or Local)
2. Install required software
3. Copy and configure .env file
4. Install dependencies
5. Start services
6. Verify health checks
7. Access applications
8. Test functionality

For detailed step-by-step instructions, refer to `COMPLETE_PROJECT_SETUP_GUIDE.md`.
