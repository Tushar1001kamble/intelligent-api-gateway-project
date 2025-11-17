# 🔍 COMPLETE CODEBASE INDEX & ANALYSIS
## Intelligent API Gateway with AI-Based Rate Limiting

**Generated:** November 17, 2025  
**Analysis Status:** ✅ COMPLETE (No code modifications)

---

## 📋 TABLE OF CONTENTS

1. [System Overview](#system-overview)
2. [Project Structure](#project-structure)
3. [Microservices Inventory](#microservices-inventory)
4. [Technology Stack](#technology-stack)
5. [All Dependencies](#all-dependencies)
6. [External Services & Ports](#external-services--ports)
7. [Environment Variables](#environment-variables)
8. [Database Configuration](#database-configuration)
9. [Dockerfiles Analysis](#dockerfiles-analysis)
10. [Kafka Topics & Configuration](#kafka-topics--configuration)
11. [Startup Sequence](#startup-sequence)
12. [Exact Run Commands](#exact-run-commands)
13. [Health Check Endpoints](#health-check-endpoints)
14. [Troubleshooting Reference](#troubleshooting-reference)

---

## 🎯 SYSTEM OVERVIEW

### Purpose
An **Intelligent API Gateway** with:
- **AI-powered adaptive rate limiting** using machine learning
- **Event-driven architecture** using Kafka
- **Multi-service microservices** backend
- **Dual-frontend** system (E-commerce user + Admin dashboard)
- **Real-time monitoring & analytics**

### Architecture Layers

```
┌─────────────────────────────────────────────────┐
│         PRESENTATION LAYER (Frontend)          │
├──────────────────┬──────────────────────────────┤
│  Admin Dashboard │   E-commerce Platform       │
│  (React/3000)    │   (React/3001)              │
├─────────────────────────────────────────────────┤
│         API GATEWAY LAYER (Port 8080)          │
│  - Spring Cloud Gateway                        │
│  - JWT Authentication                          │
│  - Rate Limiting (Redis + AI predictions)      │
│  - Request logging to Kafka                    │
├─────────────────────────────────────────────────┤
│      MICROSERVICES LAYER (Ports 8081-8083)    │
│  - User Service (8081) - Spring Boot 3.2      │
│  - Product Service (8082) - Spring Boot 2.7   │
│  - Order Service (8083) - Spring Boot 3.2     │
├─────────────────────────────────────────────────┤
│         AI SERVICE LAYER (Port 8000)           │
│  - FastAPI (Python)                            │
│  - TensorFlow LSTM models                      │
│  - Prophet forecasting                         │
│  - Kafka consumer for request logs             │
├─────────────────────────────────────────────────┤
│       INFRASTRUCTURE LAYER (Docker)            │
│  ├─ PostgreSQL x3 (5432, 5433, 5434)          │
│  ├─ Redis (6379)                              │
│  ├─ Kafka (9092)                              │
│  └─ Zookeeper (2181)                          │
└─────────────────────────────────────────────────┘
```

---

## 📁 PROJECT STRUCTURE

### Directory Layout

```
project-root/
│
├── 📄 CONFIGURATION FILES
│   ├── .env (Environment variables)
│   ├── .env.example
│   ├── docker-compose.yml (MAIN INFRASTRUCTURE)
│   ├── package.json (Root Node dependencies)
│   └── Makefile (Build tasks)
│
├── 📦 MICROSERVICES (Java/Spring Boot)
│   ├── gateway/
│   │   ├── pom.xml (Spring Cloud Gateway 2022.0.4, Java 17)
│   │   ├── Dockerfile
│   │   ├── src/main/resources/
│   │   │   ├── application.yml
│   │   │   └── bootstrap.yml
│   │   └── src/main/java/
│   │
│   ├── user-service/
│   │   ├── pom.xml (Spring Boot 3.2.0, Java 17)
│   │   ├── Dockerfile
│   │   ├── src/main/resources/application-docker.yml
│   │   └── src/main/java/
│   │
│   ├── product-service/
│   │   ├── pom.xml (Spring Boot 2.7.18, Java 8)
│   │   ├── Dockerfile
│   │   └── src/main/resources/
│   │
│   └── order-service/
│       ├── pom.xml (Spring Boot 3.2.0, Java 17)
│       ├── Dockerfile
│       └── src/main/resources/
│
├── 🐍 AI SERVICE (Python/FastAPI)
│   ├── ai-service/
│   │   ├── app.py (FastAPI main application)
│   │   ├── requirements.txt (Python dependencies)
│   │   ├── Dockerfile
│   │   ├── model/
│   │   │   ├── lstm_predictor.py (TensorFlow LSTM)
│   │   │   └── prophet_predictor.py (Prophet forecasting)
│   │   └── scripts/
│   │       ├── quick_test.py
│   │       ├── test_imports.py
│   │       └── test_models.py
│
├── ⚛️  FRONTENDS (React/TypeScript)
│   ├── frontend/
│   │   ├── package.json (Admin Dashboard)
│   │   ├── vite.config.ts
│   │   ├── tailwind.config.js
│   │   ├── tsconfig.json
│   │   ├── Dockerfile
│   │   └── src/
│   │       ├── pages/
│   │       ├── components/
│   │       └── services/
│   │
│   └── user-frontend/
│       ├── package.json (E-commerce Platform)
│       ├── vite.config.ts
│       ├── tailwind.config.js
│       ├── tsconfig.json
│       ├── Dockerfile
│       └── src/
│           ├── pages/
│           ├── components/
│           └── services/
│
├── 🐳 INFRASTRUCTURE
│   ├── infra/
│   │   ├── docker-compose.yml (MAIN: defines all containers)
│   │   └── kafka-init.sh (Initialize Kafka topics)
│   │
│   └── scripts/ (Automation)
│       ├── start-docker.bat
│       ├── stop-docker.bat
│       ├── start-system.ps1
│       ├── setup-dependencies.ps1
│       └── [15+ other automation scripts]
│
├── 📚 DOCUMENTATION
│   ├── README.md
│   ├── START_HERE.md
│   ├── COMPLETE_PROJECT_SETUP_GUIDE.md
│   ├── FULL_CODEBASE_ANALYSIS.md
│   ├── PRESENTATION_GUIDE.md
│   ├── DEMO_STEPS.md
│   └── [20+ more documentation files]
│
├── 📊 DATABASE
│   ├── database_schema.sql
│   └── database.sqlite
│
├── 🧪 TESTING
│   ├── test-login.ps1
│   ├── test-complete-workflow.ps1
│   └── test-ai-integration.ps1
│
└── 🎨 OTHER
    ├── mock-api-server.js (For development)
    ├── docs/
    ├── model/ (ML models)
    └── backend/ (Additional backend code)
```

---

## 🔧 MICROSERVICES INVENTORY

### 1️⃣ API GATEWAY
**Port:** `8080`  
**Language:** Java  
**Framework:** Spring Cloud Gateway 2022.0.4  
**JDK:** Java 17  
**Spring Boot:** 3.1.5  

**Key Responsibilities:**
- Central routing point for all requests
- JWT authentication & validation
- Rate limiting (Redis + AI predictions)
- Request logging to Kafka
- Service discovery & load balancing

**Key Dependencies:**
- `spring-cloud-starter-gateway`
- `spring-boot-starter-data-redis-reactive`
- `spring-kafka`
- `spring-boot-starter-actuator`
- `io.jsonwebtoken:jjwt`

**Configuration Files:**
- `gateway/src/main/resources/application.yml`
- `gateway/src/main/resources/bootstrap.yml`

**Dockerfile:** `gateway/Dockerfile`  
**Build:** Maven (uses `mvnw`)

---

### 2️⃣ USER SERVICE
**Port:** `8081`  
**Database:** PostgreSQL (userdb) at port 5432  
**Language:** Java  
**Framework:** Spring Boot 3.2.0  
**JDK:** Java 17  

**Key Responsibilities:**
- User registration & authentication
- User profile management
- JWT token generation
- User data persistence

**Key Dependencies:**
- `spring-boot-starter-web`
- `spring-boot-starter-data-jpa`
- `spring-boot-starter-security`
- `postgresql` (JDBC driver)
- `spring-boot-starter-validation`

**Configuration Files:**
- `user-service/src/main/resources/application-docker.yml`
- Database: `userdb`

**Dockerfile:** `user-service/Dockerfile`

---

### 3️⃣ PRODUCT SERVICE
**Port:** `8082`  
**Database:** PostgreSQL (productdb) at port 5433  
**Language:** Java  
**Framework:** Spring Boot 2.7.18 (LTS)  
**JDK:** Java 8  

**Key Responsibilities:**
- Product catalog management
- Product search & filtering
- Inventory management
- Stock tracking

**Key Dependencies:**
- `spring-boot-starter-web`
- `spring-boot-starter-data-jpa`
- `postgresql` (JDBC driver)
- `spring-kafka`

**Configuration Files:**
- `product-service/src/main/resources/application.yml`

**Dockerfile:** `product-service/Dockerfile`

---

### 4️⃣ ORDER SERVICE
**Port:** `8083`  
**Database:** PostgreSQL (orderdb) at port 5434  
**Language:** Java  
**Framework:** Spring Boot 3.2.0  
**JDK:** Java 17  

**Key Responsibilities:**
- Order creation & management
- Order payment processing
- Order status tracking
- Inventory coordination with Product Service

**Key Dependencies:**
- `spring-boot-starter-web`
- `spring-boot-starter-data-jpa`
- `postgresql` (JDBC driver)
- `spring-kafka`
- REST client for Product Service calls

**Configuration Files:**
- `order-service/src/main/resources/application-docker.yml`

**Dockerfile:** `order-service/Dockerfile`

---

### 5️⃣ AI SERVICE
**Port:** `8000`  
**Language:** Python 3.8+  
**Framework:** FastAPI 0.104.1  
**Runtime:** Uvicorn  

**Key Responsibilities:**
- Consume request logs from Kafka
- Analyze traffic patterns using ML models
- Predict future load/traffic
- Recommend rate limiting adjustments
- Publish predictions to Kafka

**ML Models:**
- **LSTM Predictor:** TensorFlow LSTM neural network for short-term predictions
- **Prophet Predictor:** Facebook Prophet for time-series forecasting

**Key Dependencies:**
```
fastapi==0.104.1
uvicorn[standard]==0.24.0
kafka-python==2.0.2
pydantic==2.5.0
numpy==1.24.3
pandas==2.0.3
scikit-learn==1.3.0
tensorflow==2.15.0
prophet==1.1.4
joblib==1.3.2
```

**Configuration Files:**
- `ai-service/app.py` (745 lines, complete implementation)
- `ai-service/model/lstm_predictor.py`
- `ai-service/model/prophet_predictor.py`

**Dockerfile:** `ai-service/Dockerfile`

---

### 6️⃣ FRONTEND - ADMIN DASHBOARD
**Port:** `3000`  
**Language:** TypeScript + React  
**Build Tool:** Vite  
**React Version:** 18.2.0  

**Key Responsibilities:**
- System monitoring & analytics
- Real-time metrics display
- Rate limiting configuration
- Service health status
- Request logs viewing

**Key Dependencies:**
```
react@^18.2.0
react-dom@^18.2.0
react-router-dom@^6.20.1
axios@^1.6.2
recharts@^2.8.0 (charts)
framer-motion@^10.16.16 (animations)
@tanstack/react-query@^5.8.4 (data fetching)
react-hot-toast@^2.4.1 (notifications)
tailwindcss@^3.3.6 (styling)
```

**Dev Dependencies:** Vite, TypeScript, Tailwind, ESLint, Vitest  
**Build Output:** `frontend/dist/`

---

### 7️⃣ FRONTEND - E-COMMERCE PLATFORM
**Port:** `3001`  
**Language:** TypeScript + React  
**Build Tool:** Vite  
**React Version:** 18.2.0  

**Key Responsibilities:**
- Product browsing & search
- Shopping cart management
- User authentication
- Checkout process
- Order management

**Key Dependencies:**
```
react@^18.2.0
react-dom@^18.2.0
react-router-dom@^6.8.1
axios@^1.6.0
framer-motion@^10.16.0
react-hot-toast@^2.4.1
lucide-react@^0.294.0 (icons)
clsx@^2.0.0 (class names)
tailwindcss@^3.3.6
```

**Build Output:** `user-frontend/dist/`

---

## 🛠️ TECHNOLOGY STACK

### Backend Technologies
| Component | Version | Purpose |
|-----------|---------|---------|
| Java | 8, 17 | Programming language |
| Spring Boot | 2.7.18, 3.1.5, 3.2.0 | Application framework |
| Spring Cloud Gateway | 2022.0.4 | API Gateway |
| Spring Security | Latest | Authentication |
| Spring Data JPA | Latest | Database abstraction |
| Spring Kafka | Latest | Message streaming |
| PostgreSQL | 15-alpine | Primary database |
| Redis | 7-alpine | Caching & rate limiting |
| Kafka | 7.4.0 | Event streaming |
| Zookeeper | 7.4.0 | Kafka coordination |
| Maven | Latest | Build system |
| JWT | jjwt 0.11+ | Token authentication |

### Frontend Technologies
| Component | Version | Purpose |
|-----------|---------|---------|
| React | 18.2.0 | UI framework |
| TypeScript | 5.2.2 | Type safety |
| Vite | 5.0+ | Build tool & dev server |
| React Router | 6.8.1 - 6.20.1 | Client-side routing |
| Axios | 1.6.0+ | HTTP client |
| Tailwind CSS | 3.3.6 | Styling |
| Framer Motion | 10.16+ | Animations |
| Recharts | 2.8.0 | Charts & graphs |
| Vitest | 1.0+ | Testing framework |

### AI/ML Technologies
| Component | Version | Purpose |
|-----------|---------|---------|
| Python | 3.8+ | Programming language |
| FastAPI | 0.104.1 | Web framework |
| Uvicorn | 0.24.0 | ASGI server |
| TensorFlow | 2.15.0 | Deep learning |
| Prophet | 1.1.4 | Time-series forecasting |
| scikit-learn | 1.3.0 | ML utilities |
| Kafka Python | 2.0.2 | Kafka consumer |
| NumPy | 1.24.3 | Numerical computing |
| Pandas | 2.0.3 | Data manipulation |

### DevOps & Infrastructure
| Component | Version | Purpose |
|-----------|---------|---------|
| Docker | 28.5.2 | Containerization |
| Docker Compose | 2.40.3 | Orchestration |
| Git | Latest | Version control |
| PowerShell | 5.1+ | Scripting (Windows) |
| Node.js | 16+ | JavaScript runtime |
| npm | 8+ | Package manager |

---

## 📦 ALL DEPENDENCIES

### Root Level (package.json)
```json
{
  "name": "intelligent-api-gateway",
  "version": "1.0.0",
  
  "scripts": {
    "docker:up": "docker-compose -f infra/docker-compose.yml up -d",
    "docker:down": "docker-compose -f infra/docker-compose.yml down",
    "docker:logs": "docker-compose -f infra/docker-compose.yml logs -f",
    "health-check:ai": "curl http://localhost:8000/health",
    "health-check:frontend": "curl http://localhost:3000"
  },
  
  "dependencies": {
    "cors": "^2.8.5",
    "express": "^5.1.0"
  },
  
  "devDependencies": {
    "concurrently": "^8.2.2"
  }
}
```

### Java Microservices (Maven Dependencies)

#### gateway/pom.xml
- Spring Cloud Gateway
- Spring Boot Actuator
- Spring Data Redis Reactive
- Spring Kafka
- JWT (jjwt)
- Spring Web
- Lombok
- Validation

#### user-service/pom.xml
- Spring Boot Web
- Spring Data JPA
- Spring Security
- Spring Validation
- Spring Actuator
- PostgreSQL JDBC
- JWT
- Lombok

#### product-service/pom.xml
- Spring Boot Web (2.7.18)
- Spring Data JPA
- PostgreSQL JDBC
- Spring Kafka
- Lombok

#### order-service/pom.xml
- Spring Boot Web
- Spring Data JPA
- PostgreSQL JDBC
- Spring Kafka
- REST Template
- Lombok

### AI Service (Python - requirements.txt)
```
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

### Frontend (package.json)
```
react@^18.2.0
react-dom@^18.2.0
react-router-dom@^6.20.1
axios@^1.6.2
recharts@^2.8.0
framer-motion@^10.16.16
@tanstack/react-query@^5.8.4
react-hot-toast@^2.4.1
tailwindcss@^3.3.6
autoprefixer@^10.4.16
postcss@^8.4.32
vite@^5.0.0
typescript@^5.2.2
```

### User Frontend (package.json)
```
react@^18.2.0
react-dom@^18.2.0
react-router-dom@^6.8.1
axios@^1.6.0
framer-motion@^10.16.0
react-hot-toast@^2.4.1
lucide-react@^0.294.0
clsx@^2.0.0
tailwindcss@^3.3.6
vite@^5.0.8
typescript@^5.2.2
```

---

## 🌐 EXTERNAL SERVICES & PORTS

### All Services & Port Mapping

| Service | Port | Protocol | Purpose | Container Name | Status |
|---------|------|----------|---------|-----------------|--------|
| **Zookeeper** | 2181 | TCP | Kafka coordination | zookeeper | Required |
| **Kafka** | 9092 | TCP | Event streaming | kafka | Required |
| **Redis** | 6379 | TCP | Caching & rate limiting | redis | Required |
| **User DB** | 5432 | TCP | User service database | user-db | Required |
| **Product DB** | 5433 | TCP | Product service database | product-db | Required |
| **Order DB** | 5434 | TCP | Order service database | order-db | Required |
| **API Gateway** | 8080 | HTTP | Main routing endpoint | gateway | Required |
| **User Service** | 8081 | HTTP | User management | user-service | Required |
| **Product Service** | 8082 | HTTP | Product catalog | product-service | Required |
| **Order Service** | 8083 | HTTP | Order processing | order-service | Required |
| **AI Service** | 8000 | HTTP | ML predictions | ai-service | Required |
| **Admin Dashboard** | 3000 | HTTP | Admin interface | frontend | Optional |
| **E-commerce** | 3001 | HTTP | User interface | user-frontend | Required |

### Important Notes on Ports

**Infrastructure Ports:**
- Zookeeper (2181): Internal to Kafka, no external access needed
- Kafka (9092): For external clients; 29092 for internal Docker connections
- Redis (6379): For caching and rate limiting

**Database Ports:**
- All databases are accessible for debugging/admin tasks
- Default credentials in `.env` file

**Service Ports:**
- All microservices have health checks on `/actuator/health`
- AI Service health check at `/health`

---

## 🔐 ENVIRONMENT VARIABLES

### .env File (Complete)

```env
# ================================
# Security Configuration
# ================================
JWT_SECRET=mySecretKey123456789

# ================================
# Database Configuration
# ================================
USER_DB_USER=userservice
USER_DB_PASSWORD=userpass123

PRODUCT_DB_USER=productservice
PRODUCT_DB_PASSWORD=productpass123

ORDER_DB_USER=orderservice
ORDER_DB_PASSWORD=orderpass123

# ================================
# Redis Configuration
# ================================
REDIS_HOST=redis
REDIS_PORT=6379

# ================================
# Kafka Configuration
# ================================
KAFKA_BOOTSTRAP_SERVERS=kafka:29092

# ================================
# Service URLs
# ================================
REACT_APP_API_URL=http://localhost:8080

# ================================
# Application Configuration
# ================================
SPRING_PROFILES_ACTIVE=docker
DEBUG_MODE=true
ENABLE_SWAGGER=true
```

### Environment Variable Usage

**Gateway Service:**
- `JWT_SECRET` - Token signing key
- `REDIS_HOST`, `REDIS_PORT` - Cache connection
- `KAFKA_BOOTSTRAP_SERVERS` - Kafka connection
- `USER_SERVICE_URL`, `PRODUCT_SERVICE_URL`, `ORDER_SERVICE_URL` - Service routing

**Microservices:**
- `SPRING_PROFILES_ACTIVE=docker` - Activates Docker configuration
- `SPRING_DATASOURCE_URL` - Database connection string
- `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD` - DB credentials
- `KAFKA_BOOTSTRAP_SERVERS` - Kafka connection

**Frontends:**
- `REACT_APP_API_URL=http://localhost:8080` - Gateway URL

---

## 💾 DATABASE CONFIGURATION

### PostgreSQL Databases

#### User Database (userdb)
- **Host:** localhost or user-db (in Docker)
- **Port:** 5432
- **Database Name:** userdb
- **Username:** userservice
- **Password:** userpass123
- **Tables:** users, user_profiles, user_roles
- **Purpose:** User authentication and profile data

#### Product Database (productdb)
- **Host:** localhost or product-db (in Docker)
- **Port:** 5433
- **Database Name:** productdb
- **Username:** productservice
- **Password:** productpass123
- **Tables:** products, product_categories, product_inventory
- **Purpose:** Product catalog and inventory

#### Order Database (orderdb)
- **Host:** localhost or order-db (in Docker)
- **Port:** 5434
- **Database Name:** orderdb
- **Username:** orderservice
- **Password:** orderpass123
- **Tables:** orders, order_items, order_status
- **Purpose:** Order management and history

### Database Schema
Location: `database_schema.sql` (in root directory)

### Redis Cache
- **Host:** localhost or redis (in Docker)
- **Port:** 6379
- **Purpose:** 
  - Rate limiting token bucket storage
  - Session caching
  - Response caching

---

## 🐳 DOCKERFILES ANALYSIS

### gateway/Dockerfile
```dockerfile
# Multi-stage build
FROM maven:3.9.0-eclipse-temurin-17-focal AS builder
# ... builds Spring Boot JAR

FROM eclipse-temurin:17-jre-alpine
# ... runs JAR on port 8080
```

### user-service/Dockerfile
```dockerfile
FROM maven:3.9.0-eclipse-temurin-17 AS builder
FROM eclipse-temurin:17-jre-alpine
EXPOSE 8081
```

### product-service/Dockerfile
```dockerfile
FROM maven:3.8.1-eclipse-temurin-8 AS builder
FROM eclipse-temurin:8-jre-alpine
EXPOSE 8082
```

### order-service/Dockerfile
```dockerfile
FROM maven:3.9.0-eclipse-temurin-17 AS builder
FROM eclipse-temurin:17-jre-alpine
EXPOSE 8083
```

### ai-service/Dockerfile
```dockerfile
FROM python:3.8-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY . .
EXPOSE 8000
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8000"]
```

### frontend/Dockerfile
```dockerfile
FROM node:18-alpine AS builder
WORKDIR /app
COPY package.json .
RUN npm install
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 3000
```

### user-frontend/Dockerfile
```dockerfile
FROM node:18-alpine AS builder
WORKDIR /app
COPY package.json .
RUN npm install
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 3001
```

---

## 📨 KAFKA TOPICS & CONFIGURATION

### Kafka Configuration (Docker Compose)
- **Image:** confluentinc/cp-kafka:7.4.0
- **Auto-create Topics:** Enabled (`KAFKA_AUTO_CREATE_TOPICS_ENABLE=true`)
- **Bootstrap Server (external):** localhost:9092
- **Bootstrap Server (internal Docker):** kafka:29092

### Kafka Topics (Auto-created or pre-initialized)
```bash
# Initialization script: infra/kafka-init.sh
# These topics are created during startup:

kafka-topics --bootstrap-server kafka:29092 --create --topic gateway.requests \
  --partitions 3 --replication-factor 1 --if-not-exists

kafka-topics --bootstrap-server kafka:29092 --create --topic gateway.predictions \
  --partitions 3 --replication-factor 1 --if-not-exists

kafka-topics --bootstrap-server kafka:29092 --create --topic service.events \
  --partitions 3 --replication-factor 1 --if-not-exists

kafka-topics --bootstrap-server kafka:29092 --create --topic order.events \
  --partitions 3 --replication-factor 1 --if-not-exists
```

### Topic Details

| Topic | Producer | Consumer | Purpose |
|-------|----------|----------|---------|
| `gateway.requests` | API Gateway | AI Service | Request logs for analysis |
| `gateway.predictions` | AI Service | API Gateway | Rate limit predictions |
| `service.events` | Microservices | All Services | System-wide events |
| `order.events` | Order Service | Product Service | Order notifications |

---

## 🚀 STARTUP SEQUENCE

### Initialization Order (Managed by Docker Compose)

```
1. ZOOKEEPER (Port 2181)
   ├─ Wait for: health check (echo 'ruok' | nc localhost 2181)
   └─ Startup time: ~5-10 seconds

2. KAFKA (Port 9092)
   ├─ Depends on: Zookeeper (healthy)
   ├─ Wait for: health check (kafka-topics --list)
   ├─ Startup time: ~10-15 seconds
   └─ Topics: auto-created via kafka-init service

3. REDIS (Port 6379)
   ├─ Wait for: redis-cli ping
   ├─ Startup time: ~5 seconds
   └─ Data persisted to redis_data volume

4. USER-DB (Port 5432)
   ├─ Image: postgres:15-alpine
   ├─ Wait for: pg_isready
   ├─ Startup time: ~10-15 seconds
   └─ Database: userdb

5. PRODUCT-DB (Port 5433)
   ├─ Image: postgres:15-alpine
   ├─ Startup time: ~10-15 seconds
   └─ Database: productdb

6. ORDER-DB (Port 5434)
   ├─ Image: postgres:15-alpine
   ├─ Startup time: ~10-15 seconds
   └─ Database: orderdb

7. USER-SERVICE (Port 8081)
   ├─ Depends on: user-db (healthy)
   ├─ Builds: Maven multi-stage build (~2-3 minutes first time)
   ├─ Spring Boot startup: ~10-20 seconds
   └─ Health: curl http://localhost:8081/actuator/health

8. PRODUCT-SERVICE (Port 8082)
   ├─ Depends on: product-db (healthy), kafka (healthy)
   ├─ Builds: Maven with Java 8 (~1-2 minutes first time)
   ├─ Spring Boot startup: ~10-20 seconds
   └─ Health: curl http://localhost:8082/actuator/health

9. ORDER-SERVICE (Port 8083)
   ├─ Depends on: order-db (healthy), kafka (healthy), product-service (healthy)
   ├─ Builds: Maven (~2-3 minutes first time)
   ├─ Spring Boot startup: ~10-20 seconds
   └─ Health: curl http://localhost:8083/actuator/health

10. GATEWAY (Port 8080)
    ├─ Depends on: redis (healthy), kafka (healthy), all microservices (healthy)
    ├─ Builds: Maven (~2-3 minutes first time)
    ├─ Spring Boot startup: ~10-20 seconds
    └─ Health: curl http://localhost:8080/actuator/health

11. AI-SERVICE (Port 8000)
    ├─ Depends on: kafka (healthy)
    ├─ Python FastAPI startup: ~15-30 seconds
    ├─ Model loading: ~30-60 seconds (first time)
    └─ Health: curl http://localhost:8000/health

12. FRONTEND (Port 3000)
    ├─ Depends on: gateway (healthy)
    ├─ Nginx startup: ~5 seconds
    └─ Access: http://localhost:3000

13. USER-FRONTEND (Port 3001)
    ├─ Depends on: gateway (healthy)
    ├─ Nginx startup: ~5 seconds
    └─ Access: http://localhost:3001

TOTAL STARTUP TIME:
├─ First run: ~5-10 minutes (includes Maven builds)
├─ Subsequent runs: ~2-3 minutes (only Docker container startup)
└─ All services healthy: Monitored via health checks
```

---

## ⚡ EXACT RUN COMMANDS

### Step 1: Verify Prerequisites
```cmd
:: Check Docker installation
docker --version
docker compose --version

:: Output should show: Docker version 28.5.2+, Docker Compose v2.40.3+
```

### Step 2: Start All Services (MAIN COMMAND)
```cmd
:: Navigate to project root (in cmd)
cd /d "D:\Final year project\API Gateway_project\API Gateway project\API Gateway project code"

:: Start all services with Docker Compose
docker compose -f infra\docker-compose.yml up -d --build
```

**Expected Output:**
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

### Step 3: Monitor Services Startup
```cmd
:: Check all services status
docker compose -f infra\docker-compose.yml ps

:: Expected: All services show "Up" or "Up (healthy)"
```

**Expected Output:**
```
NAME            SERVICE           STATUS              PORTS
zookeeper       zookeeper         Up (healthy)        2181/tcp
kafka           kafka             Up (healthy)        9092/tcp
redis           redis             Up (healthy)        6379/tcp
user-db         user-db           Up (healthy)        5432/tcp
product-db      product-db        Up (healthy)        5433/tcp
order-db        order-db          Up (healthy)        5434/tcp
user-service    user-service      Up (healthy)        8081/tcp
product-service product-service   Up (healthy)        8082/tcp
order-service   order-service     Up (healthy)        8083/tcp
gateway         gateway           Up (healthy)        8080/tcp
ai-service      ai-service        Up (healthy)        8000/tcp
frontend        frontend          Up                  3000/tcp
user-frontend   user-frontend     Up                  3001/tcp
```

### Step 4: View Live Logs (for debugging)
```cmd
:: All services logs
docker compose -f infra\docker-compose.yml logs -f --tail 50

:: Specific service logs (e.g., gateway)
docker compose -f infra\docker-compose.yml logs -f gateway

:: Specific service logs (e.g., ai-service)
docker compose -f infra\docker-compose.yml logs -f ai-service
```

### Step 5: Verify All Endpoints
```cmd
:: Gateway health
curl http://localhost:8080/actuator/health

:: User Service health
curl http://localhost:8081/actuator/health

:: Product Service health
curl http://localhost:8082/actuator/health

:: Order Service health
curl http://localhost:8083/actuator/health

:: AI Service health
curl http://localhost:8000/health

:: Frontend (Admin Dashboard)
start http://localhost:3000

:: Frontend (E-commerce)
start http://localhost:3001
```

### Step 6: Stop All Services
```cmd
:: Graceful shutdown
docker compose -f infra\docker-compose.yml down

:: Remove volumes too (clean slate)
docker compose -f infra\docker-compose.yml down -v
```

---

## ✅ HEALTH CHECK ENDPOINTS

### Java Microservices (Spring Boot)

| Service | Health Endpoint | Expected Response |
|---------|-----------------|-------------------|
| Gateway | `GET http://localhost:8080/actuator/health` | `{"status":"UP"}` |
| User Service | `GET http://localhost:8081/actuator/health` | `{"status":"UP"}` |
| Product Service | `GET http://localhost:8082/actuator/health` | `{"status":"UP"}` |
| Order Service | `GET http://localhost:8083/actuator/health` | `{"status":"UP"}` |

### AI Service (FastAPI)

| Service | Health Endpoint | Expected Response |
|---------|-----------------|-------------------|
| AI Service | `GET http://localhost:8000/health` | `{"status":"healthy"}` |

### Database Health Checks

```bash
# Check User Database
psql -h localhost -p 5432 -U userservice -d userdb -c "SELECT 1"

# Check Product Database
psql -h localhost -p 5433 -U productservice -d productdb -c "SELECT 1"

# Check Order Database
psql -h localhost -p 5434 -U orderservice -d orderdb -c "SELECT 1"

# Check Redis
redis-cli -h localhost -p 6379 ping
# Expected response: PONG

# Check Kafka
kafka-topics --bootstrap-server localhost:9092 --list
```

---

## 🔧 TROUBLESHOOTING REFERENCE

### Issue: "Docker daemon not running"
**Solution:**
```cmd
:: Start Docker Desktop
start "" "C:\Program Files\Docker\Docker\Docker Desktop.exe"

:: Wait 90 seconds then verify
docker ps
```

### Issue: "Port already in use"
**Solution:**
```cmd
:: Find process using port (e.g., 3001)
netstat -ano | findstr :3001

:: Kill the process (replace PID with actual)
taskkill /PID <PID> /F

:: Or change port in docker-compose.yml
```

### Issue: "Service unhealthy or not starting"
**Solution:**
```cmd
:: Check service logs
docker compose -f infra\docker-compose.yml logs <service-name>

:: Restart specific service
docker compose -f infra\docker-compose.yml restart <service-name>

:: Rebuild and restart
docker compose -f infra\docker-compose.yml up -d --build <service-name>
```

### Issue: "Cannot connect to database"
**Solution:**
```cmd
:: Check if database container is running
docker compose -f infra\docker-compose.yml ps

:: Check database logs
docker compose -f infra\docker-compose.yml logs user-db

:: Restart database
docker compose -f infra\docker-compose.yml restart user-db
```

### Issue: "Kafka topics not created"
**Solution:**
```cmd
:: Check kafka-init container logs
docker compose -f infra\docker-compose.yml logs kafka-init

:: Manually create topics
docker compose -f infra\docker-compose.yml exec kafka kafka-topics \
  --bootstrap-server kafka:29092 --create --topic gateway.requests \
  --partitions 3 --replication-factor 1
```

### Issue: "Frontend not loading (blank page)"
**Solution:**
```cmd
:: Clear browser cache (Ctrl+Shift+Del in browser)
:: Then refresh (F5 or Ctrl+R)

:: Check if frontend container is running
docker ps | grep frontend

:: Check frontend logs
docker compose -f infra\docker-compose.yml logs frontend

:: Rebuild frontend
docker compose -f infra\docker-compose.yml build --no-cache frontend
docker compose -f infra\docker-compose.yml up -d frontend
```

### Issue: "AI Service crashing or not learning"
**Solution:**
```cmd
:: Check AI service logs
docker compose -f infra\docker-compose.yml logs -f ai-service

:: Verify Kafka is sending messages
docker compose -f infra\docker-compose.yml exec kafka \
  kafka-console-consumer --bootstrap-server localhost:29092 \
  --topic gateway.requests --from-beginning --max-messages 5

:: Restart AI service
docker compose -f infra\docker-compose.yml restart ai-service
```

---

## 📊 QUICK REFERENCE TABLE

### Services at a Glance

| Service | Port | Status | Health Check | Rebuild Time |
|---------|------|--------|--------------|--------------|
| Zookeeper | 2181 | Infrastructure | nc localhost 2181 | - |
| Kafka | 9092 | Infrastructure | kafka-topics --list | - |
| Redis | 6379 | Infrastructure | redis-cli ping | - |
| User DB | 5432 | Database | pg_isready | - |
| Product DB | 5433 | Database | pg_isready | - |
| Order DB | 5434 | Database | pg_isready | - |
| User Service | 8081 | Java Spring Boot | /actuator/health | 2-3 min |
| Product Service | 8082 | Java Spring Boot | /actuator/health | 1-2 min |
| Order Service | 8083 | Java Spring Boot | /actuator/health | 2-3 min |
| Gateway | 8080 | Java Spring Boot | /actuator/health | 2-3 min |
| AI Service | 8000 | Python FastAPI | /health | 1-2 min |
| Frontend (Admin) | 3000 | React + Nginx | / | 30 sec |
| User Frontend | 3001 | React + Nginx | / | 30 sec |

---

## 📝 SUMMARY FOR EXAMINER PRESENTATION

### System Highlights
✅ **11 Containerized Services**
✅ **3 Independent Microservices** (User, Product, Order)
✅ **API Gateway** with JWT auth and rate limiting
✅ **AI-Powered Rate Limiting** using ML models
✅ **Real-time Dashboard** for monitoring
✅ **Event-Driven Architecture** with Kafka
✅ **Dual Frontend** (Admin + E-commerce)

### Single Command to Run Everything
```cmd
cd /d "D:\Final year project\API Gateway_project\API Gateway project\API Gateway project code"
docker compose -f infra\docker-compose.yml up -d --build
```

### Access Points for Demo
- **E-commerce Platform:** http://localhost:3001
- **Admin Dashboard:** http://localhost:3000
- **API Gateway:** http://localhost:8080
- **AI Service:** http://localhost:8000

### Demo Credentials
- **Admin:** admin@apigateway.com / admin123
- **User:** demo@test.com / Demo123!

---

**Analysis Complete ✅**
*Generated: November 17, 2025*
*Status: Ready for production demo*
