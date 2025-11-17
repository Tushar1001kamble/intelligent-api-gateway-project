# Intelligent API Gateway - Project Structure

This document describes the project structure for the Intelligent API Gateway with Rate Limiting and AI-Based Request Prediction system.

## Directory Structure

```
/
├── infra/                          # Infrastructure and Docker Compose
│   ├── docker-compose.yml         # Main Docker Compose configuration
│   └── README.md                   # Infrastructure setup guide
├── gateway/                        # Spring Cloud Gateway
│   ├── src/main/java/             # Java source code
│   ├── src/main/resources/        # Configuration files
│   ├── Dockerfile                 # Gateway container configuration
│   └── pom.xml                    # Maven dependencies
├── user-service/                   # User Management Service
│   ├── src/main/java/             # Java source code
│   ├── src/main/resources/        # Configuration files
│   ├── Dockerfile                 # Service container configuration
│   └── pom.xml                    # Maven dependencies
├── product-service/                # Product Management Service
│   ├── src/main/java/             # Java source code
│   ├── src/main/resources/        # Configuration files
│   ├── Dockerfile                 # Service container configuration
│   └── pom.xml                    # Maven dependencies
├── order-service/                  # Order Processing Service
│   ├── src/main/java/             # Java source code
│   ├── src/main/resources/        # Configuration files
│   ├── Dockerfile                 # Service container configuration
│   └── pom.xml                    # Maven dependencies
├── ai-service/                     # AI Prediction Service
│   ├── app.py                     # FastAPI application
│   ├── model/                     # ML models and training scripts
│   ├── requirements.txt           # Python dependencies
│   ├── Dockerfile                 # Service container configuration
│   └── scripts/                   # Utility scripts
├── frontend/                       # React TypeScript Frontend
│   ├── src/                       # React source code
│   ├── public/                    # Static assets
│   ├── Dockerfile                 # Frontend container configuration
│   ├── package.json               # Node.js dependencies
│   └── tsconfig.json              # TypeScript configuration
├── docs/                          # Documentation
│   ├── architecture.md            # System architecture documentation
│   ├── api-contracts.md           # API documentation
│   ├── postman_collection.json    # Postman API collection
│   └── run_instructions.md        # Setup and run instructions
├── .env.example                   # Environment variables template
├── .env                          # Development environment variables
└── PROJECT_STRUCTURE.md          # This file
```

## Service Architecture

### Gateway Service (Port 8080)
- **Technology**: Spring Cloud Gateway
- **Responsibilities**: 
  - Request routing and load balancing
  - JWT authentication and authorization
  - Redis-backed adaptive rate limiting
  - Response caching with invalidation
  - Request logging to Kafka

### User Service (Port 8081)
- **Technology**: Spring Boot
- **Database**: PostgreSQL (user-db)
- **Responsibilities**:
  - User registration and authentication
  - JWT token issuance and validation
  - Role-based access control

### Product Service (Port 8082)
- **Technology**: Spring Boot
- **Database**: PostgreSQL (product-db)
- **Responsibilities**:
  - Product CRUD operations
  - Category management
  - Stock validation
  - Cache invalidation events

### Order Service (Port 8083)
- **Technology**: Spring Boot
- **Database**: PostgreSQL (order-db)
- **Responsibilities**:
  - Order creation and management
  - Stock validation via Product Service
  - Order workflow orchestration

### AI Service (Port 8000)
- **Technology**: Python FastAPI
- **Responsibilities**:
  - Traffic prediction using LSTM/Prophet models
  - Rate limit recommendations
  - Request log analysis

### Frontend (Port 3000)
- **Technology**: React TypeScript
- **Responsibilities**:
  - Real-time dashboard
  - Service health monitoring
  - Rate limiting management
  - Traffic visualization

## Infrastructure Components

### Message Broker
- **Kafka**: Event-driven communication between services
- **Topics**:
  - `gateway.requests`: Request logging
  - `gateway.predictions`: AI predictions
  - `product.cache.invalidation`: Cache invalidation
  - `order.events`: Order processing events

### Cache & Rate Limiting
- **Redis**: Distributed cache and rate limiting storage
- **Features**:
  - Token bucket rate limiting
  - Response caching with TTL
  - Real-time rate limit updates

### Databases
- **PostgreSQL**: Separate database instances per service
- **Instances**:
  - `user-db`: User data and authentication
  - `product-db`: Product catalog and inventory
  - `order-db`: Order processing and history

## Development Workflow

1. **Infrastructure Setup**: Start with `docker-compose up` in `/infra`
2. **Service Development**: Each service can be developed independently
3. **Integration Testing**: Full system testing via Docker Compose
4. **Frontend Development**: React app connects to Gateway API

## Configuration Management

- **Environment Variables**: Centralized in `.env` file
- **Service Configuration**: Spring Boot `application.yml` files
- **Docker Configuration**: Service-specific Dockerfiles
- **Infrastructure**: Docker Compose orchestration

## Next Steps

After setting up the project structure:
1. Implement Spring Cloud Gateway foundation
2. Create individual microservices
3. Implement AI prediction service
4. Build React TypeScript frontend
5. Add comprehensive testing
6. Create documentation and deployment guides