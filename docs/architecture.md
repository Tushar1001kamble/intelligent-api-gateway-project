# Intelligent API Gateway Architecture Documentation

## Overview

This document provides a comprehensive overview of the Intelligent API Gateway system architecture, a production-grade microservices platform that combines Spring Cloud Gateway, Spring Boot services, Redis caching, Kafka messaging, AI-powered traffic prediction, and a React TypeScript frontend.

## System Architecture

### High-Level Architecture

```mermaid
graph TB
    Client[React TypeScript Frontend<br/>Port: 3000] --> Gateway[Spring Cloud Gateway<br/>Port: 8080]
    Gateway --> UserSvc[User Service<br/>Port: 8081]
    Gateway --> ProductSvc[Product Service<br/>Port: 8082] 
    Gateway --> OrderSvc[Order Service<br/>Port: 8083]
    Gateway --> Redis[(Redis Cache & Rate Limiting<br/>Port: 6379)]
    Gateway --> Kafka[Kafka Message Broker<br/>Port: 9092]
    
    UserSvc --> UserDB[(PostgreSQL - Users<br/>Port: 5432)]
    ProductSvc --> ProductDB[(PostgreSQL - Products<br/>Port: 5433)]
    OrderSvc --> OrderDB[(PostgreSQL - Orders<br/>Port: 5434)]
    
    Kafka --> AISvc[AI Prediction Service<br/>Port: 8000]
    AISvc --> Gateway
    
    subgraph "Infrastructure Layer"
        Redis
        Kafka
        UserDB
        ProductDB
        OrderDB
    end
    
    subgraph "Application Layer"
        Gateway
        UserSvc
        ProductSvc
        OrderSvc
        AISvc
    end
    
    subgraph "Presentation Layer"
        Client
    end
```

### Service Communication Patterns

#### 1. Synchronous Communication (REST/HTTP)
- **Frontend ↔ Gateway**: React app communicates with gateway via REST APIs
- **Gateway ↔ Microservices**: Gateway routes requests to appropriate services
- **Order Service ↔ Product Service**: Stock validation during order creation

#### 2. Asynchronous Communication (Kafka Events)
- **Gateway → AI Service**: Request logs for traffic analysis
- **AI Service → Gateway**: Prediction events for rate limit adjustments
- **Product Service → Gateway**: Cache invalidation events
- **Order Service → Kafka**: Order lifecycle events

#### 3. Caching Layer (Redis)
- **Gateway ↔ Redis**: Response caching and rate limiting
- **Token Bucket Algorithm**: Atomic rate limit operations via Lua scripts

## Component Architecture

### 1. Spring Cloud Gateway

**Purpose**: Central entry point for all client requests, handling routing, authentication, rate limiting, and caching.

**Key Responsibilities**:
- Request routing based on path patterns
- JWT token validation and user authentication
- Redis-backed adaptive rate limiting
- Response caching with intelligent invalidation
- Request logging to Kafka for AI analysis
- Real-time rate limit updates from AI predictions

**Core Components**:
```java
// Authentication Filter
@Component
public class JwtAuthenticationFilter implements GlobalFilter, Ordered {
    // Validates JWT tokens via User Service
    // Returns 401 for invalid/expired tokens
}

// Rate Limiting Filter  
@Component
public class RateLimitingFilter implements GlobalFilter, Ordered {
    // Implements Redis token bucket algorithm
    // Enforces per-IP and per-user rate limits
    // Returns 429 when limits exceeded
}

// Caching Filter
@Component
public class CachingFilter implements GlobalFilter, Ordered {
    // Cache-first strategy for GET requests
    // TTL-based cache expiration
    // Event-driven cache invalidation
}

// Request Logging Filter
@Component
public class RequestLoggingFilter implements GlobalFilter, Ordered {
    // Logs all requests to Kafka
    // Includes timing, user info, and response status
}
```

**Configuration**:
```yaml
spring:
  cloud:
    gateway:
      routes:
        - id: user-service
          uri: lb://user-service
          predicates:
            - Path=/api/users/**
          filters:
            - name: JwtAuthentication
            - name: RateLimiting
            - name: RequestLogging
```

### 2. User Service

**Purpose**: Manages user authentication, registration, and profile management.

**Database Schema**:
```sql
CREATE TABLE users (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) DEFAULT 'USER',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Key Endpoints**:
- `POST /api/users/register` - User registration
- `POST /api/users/login` - User authentication
- `GET /api/users/profile` - User profile retrieval
- `POST /api/users/validate-token` - JWT token validation

### 3. Product Service

**Purpose**: Manages product catalog, inventory, and category operations.

**Database Schema**:
```sql
CREATE TABLE categories (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE products (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    stock_quantity INTEGER DEFAULT 0,
    category_id BIGINT REFERENCES categories(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Key Features**:
- CRUD operations for products and categories
- Stock validation for order processing
- Cache invalidation event publishing
- Automatic data seeding for development

### 4. Order Service

**Purpose**: Handles order creation, management, and workflow orchestration.

**Database Schema**:
```sql
CREATE TABLE orders (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL,
    total_amount DECIMAL(10,2) NOT NULL,
    status VARCHAR(20) DEFAULT 'PENDING',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE order_items (
    id BIGSERIAL PRIMARY KEY,
    order_id BIGINT REFERENCES orders(id),
    product_id BIGINT NOT NULL,
    quantity INTEGER NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL
);
```

**Order Processing Flow**:
1. Validate user authentication
2. Check product stock via Product Service
3. Create order and order items
4. Update inventory (via Product Service)
5. Publish order events to Kafka

### 5. AI Prediction Service

**Purpose**: Analyzes traffic patterns and provides intelligent rate limiting recommendations.

**Machine Learning Models**:
- **LSTM (Long Short-Term Memory)**: Deep learning model for time series prediction
- **Prophet**: Facebook's time series forecasting tool for trend analysis

**Key Components**:
```python
class TrafficPredictor:
    def __init__(self):
        self.lstm_model = LSTMPredictor()
        self.prophet_model = ProphetPredictor()
    
    def train_models(self, historical_data):
        # Train both LSTM and Prophet models
        
    def generate_predictions(self, current_data):
        # Generate traffic predictions and rate limit recommendations
```

**Prediction Output Format**:
```json
{
  "window_start": "2025-11-02T14:00:00Z",
  "window_end": "2025-11-02T14:05:00Z",
  "service": "product-service",
  "predicted_rps": 420,
  "confidence": 0.87,
  "scale_flag": true,
  "new_rate_limit": 600
}
```

### 6. React TypeScript Frontend

**Purpose**: Provides a comprehensive dashboard for system monitoring and management.

**Page Structure**:
- **Overview**: System-wide metrics and health summary
- **Service Health**: Individual service status monitoring
- **Rate Limiting**: Current limits and adjustment controls
- **Traffic**: Request volume and pattern analysis
- **Requests Log**: Detailed request history and filtering
- **Predictions**: AI prediction visualization and trends

**Key Features**:
- Real-time data updates via polling
- Responsive design with Tailwind CSS
- TypeScript for type safety
- Error boundaries for graceful error handling
- Context-based state management

## Data Flow Architecture

### 1. Request Processing Flow

```mermaid
sequenceDiagram
    participant Client
    participant Gateway
    participant UserSvc
    participant ProductSvc
    participant Redis
    participant Kafka
    
    Client->>Gateway: HTTP Request
    Gateway->>Redis: Check Rate Limit
    Redis-->>Gateway: Rate Limit Status
    Gateway->>UserSvc: Validate JWT
    UserSvc-->>Gateway: User Info
    Gateway->>Redis: Check Cache
    alt Cache Hit
        Redis-->>Gateway: Cached Response
    else Cache Miss
        Gateway->>ProductSvc: Forward Request
        ProductSvc-->>Gateway: Response
        Gateway->>Redis: Store in Cache
    end
    Gateway->>Kafka: Log Request
    Gateway-->>Client: HTTP Response
```

### 2. AI Prediction Flow

```mermaid
sequenceDiagram
    participant Gateway
    participant Kafka
    participant AISvc
    participant Redis
    
    Gateway->>Kafka: Request Logs
    Kafka->>AISvc: Consume Logs
    AISvc->>AISvc: Analyze Traffic
    AISvc->>AISvc: Generate Predictions
    AISvc->>Kafka: Publish Predictions
    Kafka->>Gateway: Consume Predictions
    Gateway->>Redis: Update Rate Limits
```

### 3. Cache Invalidation Flow

```mermaid
sequenceDiagram
    participant ProductSvc
    participant Kafka
    participant Gateway
    participant Redis
    
    ProductSvc->>ProductSvc: Update Product
    ProductSvc->>Kafka: Cache Invalidation Event
    Kafka->>Gateway: Consume Event
    Gateway->>Redis: Remove Cache Keys
```

## Security Architecture

### Authentication & Authorization
- **JWT Tokens**: Stateless authentication with configurable expiration
- **Role-Based Access Control**: USER and ADMIN roles
- **Password Security**: BCrypt hashing with salt rounds
- **Token Validation**: Gateway-level verification with User Service

### Network Security
- **Service Isolation**: Each service runs in separate Docker containers
- **Internal Communication**: Services communicate via Docker network
- **Rate Limiting**: Protection against DDoS and abuse
- **Input Validation**: Comprehensive request validation at service level

### Data Protection
- **Environment Variables**: Sensitive configuration via .env files
- **Database Security**: Connection pooling with credential management
- **Audit Logging**: Comprehensive request and action logging

## Performance Architecture

### Caching Strategy
- **Multi-Level Caching**: Gateway-level Redis + service-level application cache
- **Cache-First Pattern**: Check cache before forwarding requests
- **TTL Management**: Configurable time-to-live for different data types
- **Event-Driven Invalidation**: Real-time cache updates via Kafka

### Rate Limiting Performance
- **Redis Lua Scripts**: Atomic token bucket operations
- **Connection Pooling**: Efficient Redis connection management
- **Async Processing**: Non-blocking rate limit checks
- **Adaptive Limits**: AI-driven rate limit adjustments

### Database Optimization
- **Connection Pooling**: HikariCP for efficient database connections
- **Service Isolation**: Separate databases per microservice
- **Indexing Strategy**: Optimized queries with proper indexes
- **Health Monitoring**: Actuator endpoints for database health

## Monitoring & Observability

### Health Checks
- **Service Health**: Spring Boot Actuator endpoints
- **Database Health**: Connection and query validation
- **Infrastructure Health**: Redis and Kafka connectivity
- **Custom Health Indicators**: Business logic validation

### Metrics Collection
- **Request Metrics**: Volume, latency, error rates
- **System Metrics**: CPU, memory, disk usage
- **Business Metrics**: User registrations, order volume
- **AI Metrics**: Prediction accuracy, model performance

### Logging Strategy
- **Structured Logging**: JSON format for log aggregation
- **Request Tracing**: Correlation IDs across services
- **Error Logging**: Comprehensive error capture and reporting
- **Audit Logging**: Security and business event tracking

## Deployment Architecture

### Container Strategy
- **Docker Containers**: Each service packaged as Docker image
- **Multi-Stage Builds**: Optimized image sizes
- **Health Checks**: Container-level health validation
- **Resource Limits**: CPU and memory constraints

### Orchestration
- **Docker Compose**: Development and testing environments
- **Service Dependencies**: Proper startup order and health checks
- **Network Isolation**: Services communicate via Docker networks
- **Volume Management**: Persistent data storage

### Environment Management
- **Environment Variables**: Configuration via .env files
- **Secrets Management**: Sensitive data protection
- **Configuration Profiles**: Development, testing, production configs
- **Feature Flags**: Runtime feature toggling

## Scalability Considerations

### Horizontal Scaling
- **Stateless Services**: Services can be scaled independently
- **Load Balancing**: Gateway handles service discovery and load balancing
- **Database Scaling**: Read replicas and connection pooling
- **Cache Scaling**: Redis cluster for high availability

### Vertical Scaling
- **Resource Optimization**: JVM tuning and memory management
- **Connection Pooling**: Efficient resource utilization
- **Async Processing**: Non-blocking I/O operations
- **Batch Processing**: Efficient data processing patterns

### Auto-Scaling Triggers
- **CPU Utilization**: Scale based on processor usage
- **Memory Usage**: Scale based on memory consumption
- **Request Volume**: Scale based on traffic patterns
- **AI Predictions**: Proactive scaling based on forecasts

## Disaster Recovery

### Backup Strategy
- **Database Backups**: Automated PostgreSQL backups
- **Configuration Backups**: Environment and configuration files
- **Model Backups**: AI model persistence and versioning
- **Log Retention**: Structured log storage and rotation

### High Availability
- **Service Redundancy**: Multiple instances of critical services
- **Database Replication**: Master-slave PostgreSQL setup
- **Cache Replication**: Redis cluster with failover
- **Message Queue Durability**: Kafka partition replication

### Recovery Procedures
- **Service Recovery**: Automated container restart policies
- **Data Recovery**: Point-in-time database restoration
- **Configuration Recovery**: Infrastructure as code deployment
- **Monitoring Recovery**: Health check and alerting restoration

## Future Enhancements

### Planned Improvements
- **Service Mesh**: Istio for advanced traffic management
- **Advanced Monitoring**: Prometheus and Grafana integration
- **CI/CD Pipeline**: Automated testing and deployment
- **API Versioning**: Backward compatibility management

### Scalability Roadmap
- **Kubernetes Migration**: Container orchestration platform
- **Multi-Region Deployment**: Geographic distribution
- **Advanced Caching**: Distributed cache with CDN integration
- **Machine Learning Pipeline**: MLOps for model management

This architecture provides a solid foundation for a production-grade intelligent API gateway system with built-in scalability, security, and observability features.