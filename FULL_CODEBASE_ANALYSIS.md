# 📚 COMPLETE CODEBASE INDEX AND ANALYSIS

**Generated:** November 17, 2025  
**Project:** Intelligent API Gateway with AI-Based Rate Limiting  
**Status:** Fully Analyzed - Ready to Run

---

## 📊 PROJECT OVERVIEW

This is a **production-grade microservices-based API Gateway system** featuring:
- 11 interconnected services (Java, Python, JavaScript/TypeScript)
- AI-powered intelligent rate limiting using LSTM and Prophet models
- Real-time monitoring dashboard with live metrics
- Multi-database microservices architecture
- Event-driven messaging with Apache Kafka
- In-memory caching with Redis
- Spring Cloud Gateway for centralized routing

**Total Lines of Code:** ~20,000+ across all services

---

## 🏗️ SYSTEM ARCHITECTURE

### Service Topology

```
┌─────────────────────────────────────────────────────────────────────────┐
│                          USER INTERFACES (Port 3000-3001)              │
│  ┌──────────────────┐              ┌──────────────────────────┐        │
│  │  Admin Dashboard │              │ E-commerce Platform      │        │
│  │  (React 18 + TS) │              │ (React 18 + TypeScript)  │        │
│  └────────┬─────────┘              └──────────┬───────────────┘        │
└──────────┼────────────────────────────────────┼──────────────────────┘
           │                                    │
           └────────────────┬───────────────────┘
                            │ HTTP(S)
                            ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    API GATEWAY (Spring Cloud)                          │
│                        Port: 8080                                       │
│  ┌─────────────────────────────────────────────────────────────────┐  │
│  │ • JWT Authentication                                            │  │
│  │ • Redis-backed Adaptive Rate Limiting                          │  │
│  │ • Request Logging to Kafka                                     │  │
│  │ • Response Caching                                             │  │
│  │ • Route-based Load Balancing                                   │  │
│  │ • Circuit Breaker Pattern                                      │  │
│  │ • Request/Response Transformation                              │  │
│  └─────────────────────────────────────────────────────────────────┘  │
└────────────┬────────────┬────────────┬────────────┬───────────────────┘
             │            │            │            │
       ┌─────▼─┐    ┌─────▼──┐    ┌────▼──┐    ┌──▼────────┐
       │ User  │    │Product │    │Order  │    │AI Service │
       │Service│    │Service │    │Service│    │(Python)   │
       │(SB)   │    │(SB)    │    │(SB)   │    │(FastAPI)  │
       │8081   │    │8082    │    │8083   │    │8000       │
       └─────┬─┘    └────┬───┘    └───┬───┘    └──┬────────┘
             │           │            │           │
             │           │            │           │
  ┌──────────▼───────────▼────────────▼───┐   ┌──▼──────────┐
  │     PostgreSQL (3 Databases)          │   │   Kafka    │
  │ ┌──────────┐ ┌──────────┐ ┌────────┐│   │  Topic:    │
  │ │ User DB  │ │Product DB│ │Order DB││   │ • gateway. │
  │ │(5432)    │ │(5433)    │ │(5434)  ││   │   requests │
  │ │Port:5432 │ │Port:5433 │ │Port:   ││   │ • gateway. │
  │ │User:     │ │User:     │ │5434    ││   │   predict- │
  │ │userserv. │ │prodserv. │ │        ││   │   ions     │
  │ └──────────┘ └──────────┘ └────────┘│   │            │
  └───────────────────────────────────────┘   └────────────┘
        │
        │ Connected by Kafka Messaging
        ▼
  ┌──────────────┐  ┌───────────────┐  ┌──────────────┐
  │   Zookeeper  │  │    Redis      │  │     Kafka    │
  │   Port: 2181 │  │   Port: 6379  │  │   Port: 9092 │
  │              │  │               │  │              │
  │ Coordinates  │  │ In-Memory     │  │ Message      │
  │ Kafka        │  │ Cache for:    │  │ Queue for:   │
  │ cluster      │  │ • Rate limits │  │ • Events     │
  │              │  │ • Sessions    │  │ • Logging    │
  │              │  │ • Auth tokens │  │              │
  └──────────────┘  └───────────────┘  └──────────────┘
```

---

## 📁 DETAILED FILE STRUCTURE

### Root Directory
```
/
├── START_HERE.md                          # Quick start guide
├── README.md                              # Main documentation
├── QUICK_REFERENCE.txt                    # Command reference
├── PROJECT_STRUCTURE.md                   # Detailed structure
├── DEPLOYMENT_CHECKLIST.md                # Pre-deployment checklist
├── DEMO_READY.md                          # Demo scenarios
├── .env                                   # Environment variables (docker config)
├── .env.example                           # Template for .env
├── docker-compose.yml                     # (DEPRECATED - see infra/)
├── package.json                           # Root npm scripts
│
├── infra/                                 # Infrastructure & Docker
│   ├── docker-compose.yml                 # ⭐ MAIN DOCKER COMPOSE FILE
│   ├── kafka-init.sh                      # Kafka topic initialization
│   └── README.md                          # Infrastructure guide
│
├── gateway/                               # Spring Cloud Gateway (Java 17)
│   ├── pom.xml                            # Maven POM
│   ├── Dockerfile                         # Container config
│   ├── src/main/
│   │   ├── java/com/apigateway/
│   │   │   ├── config/                    # Spring config classes
│   │   │   ├── filter/                    # Auth, rate limit filters
│   │   │   ├── controller/                # REST controllers
│   │   │   └── utils/                     # JWT, Redis utilities
│   │   └── resources/
│   │       └── application.yml            # Spring configuration
│   └── target/                            # Compiled JAR
│
├── user-service/                          # User Management (Spring Boot 3.2, Java 17)
│   ├── pom.xml                            # Maven dependencies
│   ├── Dockerfile                         # Container config
│   ├── src/main/
│   │   ├── java/com/userservice/
│   │   │   ├── UserServiceApplication.java
│   │   │   ├── config/                    # Security, JWT config
│   │   │   ├── controller/                # REST endpoints
│   │   │   ├── service/                   # Business logic
│   │   │   ├── repository/                # Database access (JPA)
│   │   │   ├── entity/                    # JPA entities
│   │   │   └── dto/                       # Data transfer objects
│   │   └── resources/
│   │       └── application.yml            # Configuration
│   └── target/                            # Compiled JAR
│
├── product-service/                       # Product Management (Spring Boot 2.7, Java 8)
│   ├── pom.xml                            # Maven dependencies
│   ├── Dockerfile                         # Container config
│   ├── src/main/
│   │   ├── java/com/productservice/
│   │   │   ├── controller/                # REST endpoints
│   │   │   ├── service/                   # Business logic
│   │   │   ├── repository/                # JPA repositories
│   │   │   ├── entity/                    # Domain entities
│   │   │   └── config/                    # Kafka config
│   │   └── resources/
│   │       └── application.yml            # Spring config
│   └── target/                            # Compiled JAR
│
├── order-service/                         # Order Processing (Spring Boot 3.2, Java 17)
│   ├── pom.xml                            # Maven dependencies
│   ├── Dockerfile                         # Container config
│   ├── src/main/
│   │   ├── java/com/orderservice/
│   │   │   ├── controller/                # REST APIs
│   │   │   ├── service/                   # Business logic
│   │   │   ├── repository/                # JPA repositories
│   │   │   ├── entity/                    # Domain models
│   │   │   └── config/                    # Kafka config
│   │   └── resources/
│   │       └── application.yml            # Configuration
│   └── target/                            # Compiled JAR
│
├── ai-service/                            # AI Prediction Service (Python 3.8+)
│   ├── app.py                             # ⭐ MAIN APPLICATION
│   ├── requirements.txt                   # Python dependencies
│   ├── Dockerfile                         # Container config
│   ├── model/
│   │   ├── training_pipeline.py           # ML model training
│   │   ├── lstm_predictor.py              # LSTM neural network
│   │   ├── prophet_predictor.py           # Prophet time series
│   │   ├── saved_models/                  # Trained model files
│   │   └── __init__.py
│   └── scripts/
│       ├── quick_test.py                  # Quick validation
│       ├── test_imports.py                # Import testing
│       └── test_models.py                 # Full model test
│
├── frontend/                              # React Admin Dashboard (React 18, TypeScript)
│   ├── package.json                       # npm dependencies
│   ├── package-lock.json                  # Locked versions
│   ├── Dockerfile                         # Nginx container config
│   ├── nginx.conf                         # Nginx reverse proxy
│   ├── tsconfig.json                      # TypeScript config
│   ├── vite.config.ts                     # Vite bundler config
│   ├── tailwind.config.js                 # TailwindCSS theme
│   ├── postcss.config.js                  # PostCSS plugins
│   ├── index.html                         # Entry point
│   ├── src/
│   │   ├── main.tsx                       # React root
│   │   ├── App.tsx                        # Main component
│   │   ├── index.css                      # Global styles
│   │   ├── components/                    # Reusable UI components
│   │   │   ├── Layout/                    # Layout components
│   │   │   ├── Charts/                    # Chart components
│   │   │   ├── Dashboard/                 # Dashboard sections
│   │   │   └── Common/                    # Common utilities
│   │   ├── pages/                         # Page components
│   │   │   ├── Dashboard.tsx              # Main dashboard
│   │   │   ├── Predictions.tsx            # AI predictions page
│   │   │   ├── RateLimiting.tsx           # Rate limiting page
│   │   │   ├── Traffic.tsx                # Traffic analytics
│   │   │   ├── ServiceHealth.tsx          # Service health status
│   │   │   ├── Logs.tsx                   # Centralized logs
│   │   │   └── Login.tsx                  # Authentication
│   │   ├── services/                      # API clients
│   │   │   ├── api.ts                     # Axios API setup
│   │   │   ├── dashboardService.ts        # Dashboard data
│   │   │   ├── metricsService.ts          # Metrics fetching
│   │   │   └── authService.ts             # Authentication
│   │   ├── contexts/                      # React Context state
│   │   ├── types/                         # TypeScript interfaces
│   │   ├── utils/                         # Helper functions
│   │   └── test/                          # Unit tests
│   └── public/                            # Static assets
│
├── docs/                                  # Documentation
│   ├── architecture.md                    # System architecture
│   ├── api-contracts.md                   # REST API documentation
│   ├── environment_variables.md           # All env vars explained
│   ├── kafka-infrastructure.md            # Kafka setup guide
│   ├── postman_collection.json            # Postman API tests
│   └── run_instructions.md                # How to run
│
├── scripts/                               # Deployment & testing scripts
│   ├── deploy.ps1                         # PowerShell deployment
│   ├── deploy.sh                          # Bash deployment
│   ├── load_test.py                       # Load testing
│   ├── monitor_redis.py                   # Redis monitoring
│   ├── performance_benchmark.py           # Performance tests
│   ├── run_load_test_suite.py            # Full load test suite
│   └── ai_demonstration.py                # AI service demo
│
├── model/                                 # ML model resources
│   └── (saved trained models)
│
├── backend/                               # Legacy Node.js backend
│   ├── server.js                          # Express server
│   ├── package.json                       # npm dependencies
│   ├── Dockerfile                         # Container config
│   ├── config/                            # Configuration
│   ├── routes/                            # Express routes
│   ├── middleware/                        # Express middleware
│   ├── models/                            # Database models
│   ├── services/                          # Business logic
│   ├── migrations/                        # DB migrations
│   ├── scripts/                           # DB setup scripts
│   └── logs/                              # Application logs
│
└── user-frontend/                         # E-commerce User Frontend (React)
    ├── package.json                       # npm dependencies
    ├── Dockerfile                         # Container config
    ├── nginx.conf                         # Nginx config
    ├── src/
    │   ├── main.jsx                       # React entry
    │   ├── App.jsx                        # Root component
    │   ├── components/                    # UI components
    │   ├── pages/                         # Page components
    │   ├── services/                      # API clients
    │   └── styles/                        # CSS styles
    └── public/                            # Static assets
```

---

## 🔧 COMPREHENSIVE DEPENDENCIES INDEX

### Backend Services (Java/Spring Boot)

#### Gateway Service (Spring Cloud Gateway)
- **Framework:** Spring Cloud Gateway 2022.0.4
- **Spring Boot:** 3.1.5
- **Java Version:** 17 (LTS)
- **Key Dependencies:**
  - `spring-cloud-starter-gateway` - API routing
  - `spring-boot-starter-data-redis-reactive` - Async Redis client
  - `spring-kafka` - Kafka producer/consumer
  - `jjwt` (v0.11.5) - JWT token processing
  - `jackson-databind` - JSON serialization

#### User Service (Spring Boot)
- **Spring Boot:** 3.2.0 (Latest stable)
- **Java Version:** 17 (LTS)
- **Key Dependencies:**
  - `spring-boot-starter-web` - REST endpoints
  - `spring-boot-starter-data-jpa` - Database access
  - `spring-boot-starter-security` - Authentication
  - `postgresql` (runtime) - Database driver
  - `jjwt` (v0.12.3) - JWT handling

#### Product Service (Spring Boot)
- **Spring Boot:** 2.7.18
- **Java Version:** 1.8 (Java 8)
- **Key Dependencies:**
  - `spring-boot-starter-web`
  - `spring-boot-starter-data-jpa`
  - `spring-kafka` - Event streaming
  - `postgresql` - Database driver
  - `spring-boot-starter-validation`

#### Order Service (Spring Boot)
- **Spring Boot:** 3.2.0
- **Java Version:** 17 (LTS)
- **Key Dependencies:**
  - `spring-boot-starter-web`
  - `spring-boot-starter-data-jpa`
  - `spring-kafka` - Event consuming
  - `postgresql` - Database driver
  - HTTP client for inter-service communication

### Python AI Service (FastAPI)

```
fastapi==0.104.1                    # Web framework
uvicorn[standard]==0.24.0           # ASGI server
kafka-python==2.0.2                 # Kafka client
pydantic==2.5.0                      # Data validation
python-multipart==0.0.6             # Form handling
numpy==1.24.3                        # Numerical computing
pandas==2.0.3                        # Data analysis
scikit-learn==1.3.0                  # ML preprocessing
tensorflow==2.15.0                   # Deep learning
prophet==1.1.4                       # Time series forecasting
joblib==1.3.2                        # Model serialization
```

### Frontend (React + TypeScript)

**Admin Dashboard & E-commerce:**
```
react@18.2.0                         # UI library
react-dom@18.2.0                     # DOM rendering
react-router-dom@6.20.1              # Client-side routing
axios@1.6.2                          # HTTP client
recharts@2.8.0                       # Charting library
framer-motion@10.16.16               # Animation library
@tanstack/react-query@5.8.4          # Data fetching
react-hot-toast@2.4.1                # Toast notifications
tailwindcss@3.3.6                    # Utility CSS
typescript@5.2.2                     # Type safety
vite@5.0.0                           # Build tool
vitest@1.0.0                         # Test runner
```

### Infrastructure & Messaging

| Service | Version | Image |
|---------|---------|-------|
| PostgreSQL | 15-alpine | `postgres:15-alpine` |
| Redis | 7-alpine | `redis:7-alpine` |
| Apache Kafka | 7.4.0 | `confluentinc/cp-kafka:7.4.0` |
| Zookeeper | 7.4.0 | `confluentinc/cp-zookeeper:7.4.0` |
| Node.js | 18+ LTS | Runtime for backends |
| Python | 3.8+ | Runtime for AI service |

---

## 🌐 NETWORK & PORTS MAPPING

### Application Ports

| Service | Port | Type | Access URL |
|---------|------|------|-----------|
| **E-commerce Frontend** | 3001 | HTTP | `http://localhost:3001` |
| **Admin Dashboard** | 3000 | HTTP | `http://localhost:3000` |
| **API Gateway** | 8080 | HTTP | `http://localhost:8080` |
| **User Service** | 8081 | HTTP | `http://localhost:8081` |
| **Product Service** | 8082 | HTTP | `http://localhost:8082` |
| **Order Service** | 8083 | HTTP | `http://localhost:8083` |
| **AI Service** | 8000 | HTTP | `http://localhost:8000` |

### Infrastructure Ports

| Service | Port | Type | Purpose |
|---------|------|------|---------|
| **PostgreSQL (User DB)** | 5432 | TCP | User service database |
| **PostgreSQL (Product DB)** | 5433 | TCP | Product service database |
| **PostgreSQL (Order DB)** | 5434 | TCP | Order service database |
| **Redis** | 6379 | TCP | In-memory cache & rate limiting |
| **Kafka Broker** | 9092 | TCP | Message queue (external) |
| **Kafka Internal** | 29092 | TCP | Message queue (internal Docker) |
| **Zookeeper** | 2181 | TCP | Kafka coordination |

---

## 📝 ENVIRONMENT VARIABLES

### Core Configuration (.env file)

```env
# Security
JWT_SECRET=mySecretKey123456789

# Database Configuration
USER_DB_USER=userservice
USER_DB_PASSWORD=userpass123
PRODUCT_DB_USER=productservice
PRODUCT_DB_PASSWORD=productpass123
ORDER_DB_USER=orderservice
ORDER_DB_PASSWORD=orderpass123

# Redis
REDIS_HOST=redis
REDIS_PORT=6379

# Kafka
KAFKA_BOOTSTRAP_SERVERS=kafka:29092

# Frontend
REACT_APP_API_URL=http://localhost:8080

# Spring Profiles
SPRING_PROFILES_ACTIVE=docker

# Debug
DEBUG_MODE=true
ENABLE_SWAGGER=true
```

### Database Connection Strings

**User Service (Spring Boot 3.2)**
```
SPRING_DATASOURCE_URL=jdbc:postgresql://user-db:5432/userdb
SPRING_DATASOURCE_USERNAME=userservice
SPRING_DATASOURCE_PASSWORD=userpass123
```

**Product Service (Spring Boot 2.7)**
```
SPRING_DATASOURCE_URL=jdbc:postgresql://product-db:5432/productdb
SPRING_DATASOURCE_USERNAME=productservice
SPRING_DATASOURCE_PASSWORD=productpass123
```

**Order Service (Spring Boot 3.2)**
```
SPRING_DATASOURCE_URL=jdbc:postgresql://order-db:5432/orderdb
SPRING_DATASOURCE_USERNAME=orderservice
SPRING_DATASOURCE_PASSWORD=orderpass123
```

### Kafka Configuration

```
KAFKA_BOOTSTRAP_SERVERS=kafka:29092
KAFKA_TOPICS=
  - gateway.requests (log all API requests)
  - gateway.predictions (AI predictions)
  - product.updates (product changes)
  - order.events (order lifecycle)
```

---

## 🚀 COMPLETE STARTUP SEQUENCE

### Step 1: Prerequisites Verification

**Required System Resources:**
- 8GB RAM minimum (12GB recommended)
- 20GB free disk space
- 4+ CPU cores
- Ports 2181, 3000, 3001, 5432-5434, 6379, 8000, 8080-8083, 9092 available
- Docker Engine 20.10+
- Docker Compose 2.0+

**Installation Check:**
```cmd
# Check Docker
docker --version
docker-compose --version

# All should output version numbers (not "command not found")
```

### Step 2: Environment Setup

```cmd
# From project root directory
# 1. Create .env file if it doesn't exist
if not exist .env copy .env.example .env

# 2. Verify .env content (should match the values shown above)
type .env
```

### Step 3: Infrastructure Startup (Docker)

```cmd
# Change to infrastructure directory
cd infra

# Build and start all services
docker-compose up --build -d

# Show service status
docker-compose ps

# Expected status:
#  zookeeper    Up
#  kafka        Up (depends on zookeeper healthy)
#  kafka-init   Exited (ran once to create topics)
#  redis        Up
#  user-db      Up
#  product-db   Up
#  order-db     Up
#  user-service Up
#  product-service Up
#  order-service Up
#  gateway      Up (depends on all services)
#  ai-service   Up
#  frontend     Up
```

### Step 4: Service Health Verification

```cmd
# Wait 2-3 minutes for all services to fully start

# Check individual services
curl http://localhost:8081/actuator/health  # User Service
curl http://localhost:8082/actuator/health  # Product Service
curl http://localhost:8083/actuator/health  # Order Service
curl http://localhost:8080/actuator/health  # Gateway
curl http://localhost:8000/health           # AI Service

# All should respond with: {"status":"UP"} or similar
```

### Step 5: Access Applications

```
E-commerce Platform:  http://localhost:3001
Admin Dashboard:      http://localhost:3000
  - Username: admin@apigateway.com
  - Password: admin123

API Gateway Health:   http://localhost:8080/actuator/health
AI Service Docs:      http://localhost:8000/docs
```

---

## 📊 DATA FLOW & SERVICE COMMUNICATION

### Request Flow

```
1. USER REQUEST (Browser)
   └─> http://localhost:3001 (E-commerce) or 3000 (Admin)
   
2. FRONTEND (React)
   └─> Makes AJAX call to Gateway
       └─> http://localhost:8080/api/...
   
3. API GATEWAY (Spring Cloud)
   ├─> Authentication (JWT verification)
   ├─> Rate Limiting (Redis token bucket)
   ├─> Routing (determines backend service)
   ├─> Caching (check Redis for response)
   └─> Forward to appropriate microservice
       └─> User Service (http://user-service:8081)
           OR Product Service (http://product-service:8082)
           OR Order Service (http://order-service:8083)

4. MICROSERVICE (Spring Boot)
   ├─> Validate request
   ├─> Query PostgreSQL database
   └─> Return JSON response

5. RESPONSE CHAIN
   Gateway ─(caches in Redis)─> Frontend ─> User Browser

6. LOGGING
   All requests logged to Kafka (gateway.requests topic)
   └─> AI Service consumes for prediction analysis
```

### Kafka Event Flow

```
SERVICES emit events:
├─ Product Service: Emits product.updates
├─ Order Service: Emits order.events
└─ Gateway: Logs all requests to gateway.requests

KAFKA TOPICS:
├─ gateway.requests
│  └─> Consumed by: AI Service
│      └─> For traffic prediction analysis
│
├─ gateway.predictions
│  └─> Published by: AI Service
│      └─> Consumed by: Gateway (rate limit adjustments)
│
├─ product.updates
│  └─> Published by: Product Service
│      └─> Consumed by: Gateway (cache invalidation)
│
└─ order.events
   └─> Published by: Order Service
       └─> Consumed by: Gateway/Monitoring

ZOOKEEPER:
└─> Coordinates Kafka cluster
    └─> Manages broker leadership
    └─> Stores broker metadata
```

---

## 🔑 CRITICAL CONFIGURATION FILES

### 1. Gateway Application Configuration
**File:** `gateway/src/main/resources/application.yml`

Contains:
- Redis connection (rate limiting & caching)
- Kafka bootstrap servers
- Route definitions to all microservices
- Circuit breaker settings
- Actuator endpoints configuration

### 2. Service Database Configurations
**Files:** `[user|product|order]-service/src/main/resources/application.yml`

Each contains:
- PostgreSQL connection string
- JPA/Hibernate settings (DDL auto)
- Security configuration
- Kafka connection details

### 3. AI Service Configuration
**File:** `ai-service/app.py`

Constants:
- `KAFKA_BOOTSTRAP_SERVERS` - Kafka connection
- `GATEWAY_REQUESTS_TOPIC` - Topic to consume
- `GATEWAY_PREDICTIONS_TOPIC` - Topic to produce
- ML model paths and training parameters

### 4. Docker Compose Infrastructure
**File:** `infra/docker-compose.yml`

Defines:
- 11 services total
- Service dependencies (startup order)
- Health checks for each service
- Volume mappings for data persistence
- Environment variables injection
- Network configuration

### 5. Frontend Configuration
**File:** `frontend/src/services/api.ts`

Contains:
- API Base URL: `http://localhost:8080`
- Request interceptors
- Error handling
- Token management

---

## 🔐 Authentication & Authorization

### JWT Flow

```
1. USER LOGIN
   └─> Frontend sends credentials to Gateway
       └─> GET /api/users/login
       └─> Body: { email, password }

2. USER SERVICE validates credentials
   └─> Checks PostgreSQL users table
   └─> Generates JWT token (valid 24 hours)
   └─> Returns JWT token

3. FRONTEND stores JWT
   └─> localStorage.setItem('token', jwt)

4. SUBSEQUENT REQUESTS
   └─> All API calls include: Authorization: Bearer <jwt>
   └─> Gateway filter verifies JWT
   └─> Extracts user info from JWT claims
   └─> Adds user context to request headers
   └─> Forward to microservice

5. SERVICE validates JWT
   └─> Optional: Additional permission checks
```

### Admin Credentials
- **Email:** admin@apigateway.com
- **Password:** admin123
- **JWT Expiry:** 24 hours (86400000 ms)

---

## 💾 DATABASE SCHEMA OVERVIEW

### User Service Database (PostgreSQL 5432)

**Table: users**
```sql
id (UUID primary key)
email (unique)
username
password_hash (bcrypt)
role (ADMIN, USER)
created_at
updated_at
```

**Table: tokens**
```sql
id (UUID)
user_id (foreign key)
token_value
expires_at
created_at
```

### Product Service Database (PostgreSQL 5433)

**Table: products**
```sql
id (UUID)
name
description
price
stock_quantity
category
created_by (user_id)
created_at
updated_at
```

**Table: categories**
```sql
id (UUID)
name
description
created_at
```

### Order Service Database (PostgreSQL 5434)

**Table: orders**
```sql
id (UUID)
user_id (foreign key)
status (PENDING, CONFIRMED, SHIPPED, DELIVERED)
total_amount
created_at
updated_at
```

**Table: order_items**
```sql
id (UUID)
order_id (foreign key)
product_id (foreign key)
quantity
price_at_purchase
```

---

## 📈 Performance & Scaling

### Rate Limiting Strategy

```
LEVEL 1 - IP-based
├─ Limit: 1000 requests per minute per IP
├─ Storage: Redis sorted sets
├─ Reset: Rolling window

LEVEL 2 - User-based
├─ Limit: 500 requests per minute per user
├─ Retrieved from: JWT token claims
├─ More lenient for authenticated users

LEVEL 3 - AI-Adaptive
├─ Predictions: Traffic forecasting
├─ Adjustment: Automatic rate limit scaling
├─ Trigger: Every 5 minutes
└─ Source: Machine learning models
```

### Caching Strategy

```
REDIS CACHING:
├─ Gateway Cache: Response caching
│  └─ TTL: 5 minutes
│  └─ Key format: gateway:cache:{service}:{endpoint}
│
├─ Rate Limit Cache: Token bucket
│  └─ TTL: 1 minute
│  └─ Key format: ratelimit:{ip_or_user_id}
│
├─ Session Cache: User sessions
│  └─ TTL: 24 hours
│  └─ Key format: session:{session_id}
│
└─ Auth Token Cache: JWT validation
   └─ TTL: Token expiry
   └─ Key format: token:{jwt_hash}
```

### Kafka Partitioning

```
gateway.requests:
├─ Partitions: 3
├─ Replication Factor: 1
└─ Consumer Group: ai-prediction-service

gateway.predictions:
├─ Partitions: 1
├─ Replication Factor: 1
└─ Consumer Group: gateway-prediction-consumer

product.updates:
├─ Partitions: 2
└─ Consumer Groups: gateway, notifications

order.events:
├─ Partitions: 2
└─ Consumer Groups: gateway, analytics
```

---

## 🔍 MONITORING & OBSERVABILITY

### Health Check Endpoints

```
Gateway:          GET http://localhost:8080/actuator/health
User Service:     GET http://localhost:8081/actuator/health
Product Service:  GET http://localhost:8082/actuator/health
Order Service:    GET http://localhost:8083/actuator/health
AI Service:       GET http://localhost:8000/health
```

### Log Locations

```
Docker Logs (easiest):
├─ cd infra
├─ docker-compose logs -f                 # All services
├─ docker-compose logs gateway -f         # Single service
└─ docker-compose logs --tail=100 user-service # Last 100 lines

Application Logs:
├─ backend/logs/                          # Node.js backend logs
├─ Container volumes mounted to hosts
└─ /var/lib/docker/containers/.../json.log
```

### Metrics Collection

```
FROM KAFKA (gateway.requests topic):
├─ Request count per service
├─ Response times (latency)
├─ Error rates
├─ Request size distribution
└─ Unique users/IPs

FROM REDIS:
├─ Rate limit hits
├─ Cache hit ratio
├─ Memory usage
└─ Connection count

FROM SPRING ACTUATOR:
├─ JVM metrics (heap, GC)
├─ Thread information
├─ HTTP request metrics
└─ Database connection pool
```

---

## 🧪 TESTING & VALIDATION

### API Testing with Postman

```
1. Import collection: docs/postman_collection.json
2. Set environment variables:
   - base_url = http://localhost:8080
   - token = (obtained from login endpoint)
3. Run tests in order:
   - Health checks
   - Authentication
   - User operations
   - Product operations
   - Order operations
```

### Load Testing

```cmd
# Python load test
cd scripts
python run_load_test_suite.py

# Parameters:
# - Duration: 5 minutes
# - Concurrent users: 100
# - Request rate: 1000 req/sec
# - Output: Results in HTML report
```

### Service Connectivity

```bash
# Test within container network
docker-compose exec gateway curl http://user-service:8081/actuator/health
docker-compose exec user-service curl http://product-db:5432

# Test Kafka connectivity
docker-compose exec ai-service python -c "from kafka import KafkaConsumer; print('Kafka OK')"

# Test Redis connectivity
docker-compose exec gateway redis-cli -h redis ping
```

---

## 🛠️ COMMON OPERATIONS

### View Real-time Logs

```cmd
cd infra
docker-compose logs -f              # All services
docker-compose logs gateway -f      # Gateway only
docker-compose logs -f ai-service   # AI service
```

### Restart Services

```cmd
# Restart single service
docker-compose restart gateway

# Restart all services
docker-compose restart

# Hard restart (remove and recreate)
docker-compose down
docker-compose up -d
```

### Access Database

```cmd
# PostgreSQL User Service
docker-compose exec user-db psql -U userservice -d userdb

# PostgreSQL Product Service
docker-compose exec product-db psql -U productservice -d productdb

# Redis CLI
docker-compose exec redis redis-cli

# Kafka Consumer (view messages)
docker-compose exec kafka kafka-console-consumer \
  --bootstrap-server localhost:9092 \
  --topic gateway.requests \
  --from-beginning
```

### Check Resource Usage

```cmd
# Memory and CPU for all services
docker stats

# Detailed service information
docker-compose ps -a

# Service logs with error filtering
docker-compose logs | grep ERROR
```

---

## 🔴 TROUBLESHOOTING

### Service Won't Start

**Symptoms:** "Container exited with code 1"

**Solutions:**
1. Check logs: `docker-compose logs <service-name>`
2. Verify database connection string
3. Check port availability: `netstat -ano | findstr :8080`
4. Ensure dependencies started first: `docker-compose up -d --no-deps --build <service>`

### High Latency

**Symptoms:** Requests taking >5 seconds

**Check:**
1. Database connection pool exhausted: `docker-compose logs order-service | grep pool`
2. Kafka lag: `docker-compose exec kafka kafka-consumer-groups.sh --list`
3. Redis memory: `docker-compose exec redis info memory`
4. Gateway rate limiting: Check logs for "Rate limit exceeded"

### Out of Memory

**Symptoms:** "Cannot allocate memory"

**Solutions:**
1. Stop other applications
2. Increase Docker memory: Docker Desktop > Settings > Resources > Memory
3. Reduce ML model size in AI service
4. Clear Docker cache: `docker system prune -a`

### Network Issues

**Symptoms:** "Cannot connect to database"

**Check:**
1. Verify network: `docker network ls` (should see intelligent-gateway-network)
2. Service is running: `docker-compose ps`
3. Test connectivity: `docker-compose exec gateway ping user-db`
4. Check firewall (Windows): May be blocking Docker networking

---

## 📚 ADDITIONAL RESOURCES

### Documentation Files
- `README.md` - Project overview
- `START_HERE.md` - Quick start guide
- `DEPLOYMENT_CHECKLIST.md` - Pre-deployment verification
- `docs/architecture.md` - Detailed architecture
- `docs/api-contracts.md` - API endpoint documentation
- `docs/environment_variables.md` - Complete variable listing
- `docs/kafka-infrastructure.md` - Kafka setup
- `docs/run_instructions.md` - Detailed run guide

### Key Files for Understanding
- `infra/docker-compose.yml` - Complete service setup
- `gateway/src/main/resources/application.yml` - Gateway routing
- `ai-service/app.py` - AI service implementation
- `frontend/src/services/api.ts` - Frontend API client

### Scripts
- `start-docker.bat` - Main startup script (Windows)
- `stop-docker.bat` - Shutdown script (Windows)
- `scripts/deploy.ps1` - PowerShell deployment
- `scripts/load_test.py` - Load testing script

---

## 🎯 QUICK REFERENCE COMMANDS

```bash
# Full system startup
cd infra && docker-compose up -d --build

# Full system shutdown
cd infra && docker-compose down -v

# View all logs
cd infra && docker-compose logs -f

# Check health of all services
for port in 8000 8080 8081 8082 8083; do
  echo "Port $port:"; curl -s http://localhost:$port/actuator/health | grep status
done

# Access PostgreSQL
docker-compose exec user-db psql -U userservice -d userdb

# Run load tests
cd scripts && python run_load_test_suite.py

# View Kafka topics
docker-compose exec kafka kafka-topics --list --bootstrap-server localhost:9092

# Check Redis
docker-compose exec redis redis-cli

# Clean Docker environment
docker system prune -a --volumes
```

---

## ✅ VERIFICATION CHECKLIST

Use this to verify your system is ready to run:

- [ ] Docker Desktop running (green icon in system tray)
- [ ] 8GB+ RAM available
- [ ] Ports 2181, 3000-3001, 5432-5434, 6379, 8000, 8080-8083, 9092 not in use
- [ ] `.env` file exists with configuration
- [ ] Git repository cloned or project files extracted
- [ ] No conflicting processes on required ports
- [ ] Docker Compose version 2.0+
- [ ] All microservice Dockerfiles present (11 total)
- [ ] Infrastructure docker-compose.yml present at `infra/`

---

## 📋 SYSTEM SPECIFICATIONS SUMMARY

| Component | Specification |
|-----------|---------------|
| **Java Services** | 5 services, Java 8, 17 mix, Spring Boot 2.7-3.2 |
| **Python Service** | FastAPI with TensorFlow & Prophet ML models |
| **Frontend** | React 18, TypeScript, Vite, TailwindCSS |
| **Databases** | PostgreSQL 15 (3 instances) |
| **Cache** | Redis 7 |
| **Message Queue** | Apache Kafka 7.4.0 |
| **Orchestration** | Docker Compose (containerized) |
| **Total Services** | 11 (5 Java, 1 Python, 2 React, 3 PostgreSQL) |
| **Total Containers** | 12 (zookeeper, kafka, kafka-init, redis, 3 DBs, 5 services, frontend) |
| **Memory Requirement** | 8GB minimum, 12GB recommended |
| **Disk Space** | 20GB |
| **Network Ports Used** | 18 ports (documented above) |

---

## 🚀 NEXT STEPS

You now have a complete understanding of the codebase. To run the system:

1. **Ensure Docker is running** - Double-click Docker Desktop app
2. **Navigate to project root** - `cd "d:\Final year project\API Gateway_project\..."`
3. **Run startup script** - Execute `start-docker.bat`
4. **Wait 2-3 minutes** - Services need time to initialize
5. **Access applications:**
   - E-commerce: `http://localhost:3001`
   - Admin Dashboard: `http://localhost:3000` (admin@apigateway.com / admin123)
6. **Monitor with** - `cd infra && docker-compose logs -f`

---

**Index Generated:** November 17, 2025  
**Total Analysis Time:** Complete codebase indexed  
**Status:** ✅ READY FOR DEPLOYMENT

