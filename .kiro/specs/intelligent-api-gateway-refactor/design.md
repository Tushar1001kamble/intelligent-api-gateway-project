# Design Document

## Overview

This design document outlines the transformation of the existing Node.js API Manager Dashboard into a production-grade "Intelligent API Gateway with Rate Limiting and AI-Based Request Prediction" system. The refactor will migrate from a monolithic Node.js/MySQL architecture to a distributed microservices architecture using Spring Cloud Gateway, Spring Boot services, Redis, Kafka, Python ML services, and React TypeScript frontend.

## Architecture

### High-Level System Architecture

```mermaid
graph TB
    Client[React TypeScript Frontend] --> Gateway[Spring Cloud Gateway]
    Gateway --> UserSvc[User Service]
    Gateway --> ProductSvc[Product Service] 
    Gateway --> OrderSvc[Order Service]
    Gateway --> Redis[(Redis Cache & Rate Limiting)]
    Gateway --> Kafka[Kafka Message Broker]
    
    UserSvc --> UserDB[(PostgreSQL - Users)]
    ProductSvc --> ProductDB[(PostgreSQL - Products)]
    OrderSvc --> OrderDB[(PostgreSQL - Orders)]
    
    Kafka --> AISvc[AI Prediction Service]
    AISvc --> Gateway
    
    subgraph "Infrastructure"
        Redis
        Kafka
        UserDB
        ProductDB
        OrderDB
    end
```

### Service Communication Patterns

1. **Synchronous Communication**: Gateway ↔ Microservices (REST/HTTP)
2. **Asynchronous Communication**: Services ↔ Kafka (Event-driven)
3. **Caching Layer**: Gateway ↔ Redis (Cache & Rate Limiting)
4. **AI Feedback Loop**: Kafka → AI Service → Gateway (Predictions)

### Directory Structure

```
/
├── infra/
│   ├── docker-compose.yml
│   ├── kafka/
│   ├── redis/
│   └── postgres/
├── gateway/
│   ├── src/main/java/com/apigateway/
│   ├── src/main/resources/
│   ├── Dockerfile
│   └── gateway-config.yml
├── user-service/
│   ├── src/main/java/com/userservice/
│   ├── src/main/resources/
│   ├── Dockerfile
│   └── application.yml
├── product-service/
│   ├── src/main/java/com/productservice/
│   ├── src/main/resources/
│   ├── Dockerfile
│   └── application.yml
├── order-service/
│   ├── src/main/java/com/orderservice/
│   ├── src/main/resources/
│   ├── Dockerfile
│   └── application.yml
├── ai-service/
│   ├── app.py
│   ├── model/
│   ├── requirements.txt
│   ├── Dockerfile
│   └── scripts/
├── frontend/
│   ├── src/
│   ├── public/
│   ├── Dockerfile
│   └── package.json
└── docs/
    ├── architecture.md
    ├── api-contracts.md
    ├── postman_collection.json
    └── run_instructions.md
```

## Components and Interfaces

### 1. Spring Cloud Gateway

**Responsibilities:**
- Request routing and load balancing
- JWT authentication and authorization
- Redis-backed adaptive rate limiting
- Response caching with invalidation
- Request logging to Kafka
- Real-time rate limit updates from AI predictions

**Key Components:**
```java
@Component
public class JwtAuthenticationFilter implements GlobalFilter {
    // JWT validation logic
}

@Component  
public class RateLimitingFilter implements GlobalFilter {
    // Redis token bucket implementation
}

@Component
public class RequestLoggingFilter implements GlobalFilter {
    // Kafka request logging
}

@RestController
public class AdminController {
    @PostMapping("/admin/rate-limits")
    // Rate limit update endpoint for AI service
}
```

**Configuration:**
```yaml
spring:
  cloud:
    gateway:
      routes:
        - id: user-service
          uri: lb://user-service
          predicates:
            - Path=/api/users/**
        - id: product-service
          uri: lb://product-service
          predicates:
            - Path=/api/products/**
        - id: order-service
          uri: lb://order-service
          predicates:
            - Path=/api/orders/**
```

### 2. User Service (Spring Boot)

**Responsibilities:**
- User registration and authentication
- JWT token issuance and validation
- Role-based access control (USER, ADMIN)
- Password hashing and security

**Key Endpoints:**
```java
@RestController
@RequestMapping("/api/users")
public class UserController {
    @PostMapping("/register")
    @PostMapping("/login") 
    @GetMapping("/profile")
    @PostMapping("/validate-token")
}
```

**Database Schema:**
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

### 3. Product Service (Spring Boot)

**Responsibilities:**
- Product CRUD operations
- Category management
- Stock validation for orders
- Cache invalidation event publishing

**Key Endpoints:**
```java
@RestController
@RequestMapping("/api/products")
public class ProductController {
    @GetMapping
    @GetMapping("/{id}")
    @PostMapping
    @PutMapping("/{id}")
    @DeleteMapping("/{id}")
    @GetMapping("/{id}/stock")
}
```

**Event Publishing:**
```java
@EventListener
public void handleProductUpdate(ProductUpdatedEvent event) {
    kafkaTemplate.send("product.cache.invalidation", event);
}
```

### 4. Order Service (Spring Boot)

**Responsibilities:**
- Order creation and management
- Stock validation via Product Service
- Order workflow orchestration
- Order event publishing

**Key Endpoints:**
```java
@RestController
@RequestMapping("/api/orders")
public class OrderController {
    @PostMapping
    @GetMapping("/{id}")
    @GetMapping("/user/{userId}")
    @PutMapping("/{id}/status")
}
```

**Order Processing Flow:**
```java
@Transactional
public Order createOrder(CreateOrderRequest request) {
    // 1. Validate stock via Product Service
    // 2. Create order record
    // 3. Update inventory
    // 4. Publish order events
}
```

### 5. AI Prediction Service (Python FastAPI)

**Responsibilities:**
- Consume gateway request logs from Kafka
- Train LSTM/Prophet models for traffic prediction
- Generate rate limit recommendations
- Publish predictions back to gateway

**Key Components:**
```python
# FastAPI application
app = FastAPI()

# Kafka consumer for request logs
@app.on_event("startup")
async def start_kafka_consumer():
    consumer = KafkaConsumer('gateway.requests')
    
# ML model training
class TrafficPredictor:
    def train_lstm_model(self, data):
        # LSTM implementation
        
    def train_prophet_model(self, data):
        # Prophet implementation
        
# Prediction endpoints
@app.get("/predictions/latest")
@app.post("/predictions/retrain")
```

**Prediction Output Format:**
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

**Key Components:**
```typescript
// Layout components
interface LayoutProps {
  children: React.ReactNode;
}

// Service health monitoring
interface ServiceHealthCard {
  name: string;
  status: 'healthy' | 'warning' | 'critical';
  uptime: number;
  responseTime: number;
  instances: number;
}

// Rate limiting management
interface RateLimitConfig {
  service: string;
  ipLimit: number;
  userLimit: number;
  windowSize: string;
}
```

**Pages Structure:**
- Overview: System-wide metrics and alerts
- Rate Limiting: Current limits and adjustment controls
- Traffic: Request volume and pattern analysis
- Requests Log: Detailed request history and filtering
- Service Health: Individual service status and metrics

## Data Models

### Gateway Request Log
```json
{
  "timestamp": "2025-11-02T14:05:12.345Z",
  "ip": "203.0.113.5", 
  "userId": "user-123",
  "route": "/api/products",
  "method": "GET",
  "status": 200,
  "latency_ms": 26,
  "userAgent": "Mozilla/5.0...",
  "requestId": "req-abc123"
}
```

### Rate Limit State (Redis)
```json
{
  "rate:user:user-123": {
    "tokens": 115,
    "last_refill_ts": 1699012345678,
    "refill_rate_per_sec": 2.0,
    "capacity": 120
  },
  "rate:ip:203.0.113.5": {
    "tokens": 58,
    "last_refill_ts": 1699012345678, 
    "refill_rate_per_sec": 1.0,
    "capacity": 60
  }
}
```

### Cache Keys (Redis)
```
cache:products:list -> JSON array of products
cache:products:123 -> Individual product JSON
cache:categories:list -> JSON array of categories
```

### Database Schemas

**User Service:**
```sql
CREATE TABLE users (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL, 
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) DEFAULT 'USER',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Product Service:**
```sql
CREATE TABLE products (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    stock_quantity INTEGER DEFAULT 0,
    category_id BIGINT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE categories (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT
);
```

**Order Service:**
```sql
CREATE TABLE orders (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL,
    total_amount DECIMAL(10,2) NOT NULL,
    status VARCHAR(20) DEFAULT 'PENDING',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE order_items (
    id BIGSERIAL PRIMARY KEY,
    order_id BIGINT REFERENCES orders(id),
    product_id BIGINT NOT NULL,
    quantity INTEGER NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL
);
```

## Error Handling

### Gateway Error Responses
```java
@Component
public class GlobalErrorHandler {
    
    @ExceptionHandler(JwtAuthenticationException.class)
    public ResponseEntity<ErrorResponse> handleAuthError() {
        return ResponseEntity.status(401)
            .body(new ErrorResponse("UNAUTHORIZED", "Invalid JWT token"));
    }
    
    @ExceptionHandler(RateLimitExceededException.class) 
    public ResponseEntity<ErrorResponse> handleRateLimit() {
        return ResponseEntity.status(429)
            .body(new ErrorResponse("RATE_LIMIT_EXCEEDED", "Too many requests"));
    }
}
```

### Service Circuit Breakers
```java
@Component
public class ProductServiceClient {
    
    @CircuitBreaker(name = "product-service", fallbackMethod = "fallbackGetProduct")
    public Product getProduct(Long id) {
        // Call to product service
    }
    
    public Product fallbackGetProduct(Long id, Exception ex) {
        return Product.builder().id(id).name("Product Unavailable").build();
    }
}
```

### Kafka Error Handling
```java
@KafkaListener(topics = "gateway.requests")
public void handleGatewayRequest(
    @Payload GatewayRequestEvent event,
    @Header KafkaHeaders headers) {
    try {
        processRequest(event);
    } catch (Exception e) {
        // Send to dead letter topic
        kafkaTemplate.send("gateway.requests.dlq", event);
    }
}
```

## Testing Strategy

### Unit Testing
- **Gateway Filters**: Test JWT validation, rate limiting logic, request logging
- **Service Controllers**: Test REST endpoints with mock dependencies  
- **AI Service**: Test prediction algorithms with synthetic data
- **Frontend Components**: Test React components with Jest and React Testing Library

### Integration Testing
```java
@SpringBootTest
@TestPropertySource(properties = {
    "spring.kafka.bootstrap-servers=${spring.embedded.kafka.brokers}",
    "spring.redis.host=localhost",
    "spring.redis.port=6370"
})
class GatewayIntegrationTest {
    
    @Test
    void shouldAuthenticateAndRouteRequest() {
        // Test full request flow through gateway
    }
    
    @Test
    void shouldEnforceRateLimit() {
        // Test rate limiting behavior
    }
}
```

### Load Testing
```python
# Python script for load testing
import asyncio
import aiohttp

async def simulate_traffic():
    async with aiohttp.ClientSession() as session:
        tasks = []
        for i in range(1000):
            task = session.get('http://gateway:8080/api/products')
            tasks.append(task)
        await asyncio.gather(*tasks)
```

### End-to-End Testing
```javascript
// Cypress E2E tests
describe('API Gateway E2E', () => {
  it('should complete user registration and product purchase flow', () => {
    cy.visit('/');
    cy.get('[data-cy=register]').click();
    // Complete registration flow
    // Login and access products
    // Create order
    // Verify order completion
  });
});
```

## Performance Considerations

### Caching Strategy
- **L1 Cache**: Gateway-level Redis cache for frequently accessed data
- **L2 Cache**: Service-level application cache for database queries
- **Cache Invalidation**: Event-driven invalidation via Kafka

### Rate Limiting Performance
- **Redis Lua Scripts**: Atomic token bucket operations
- **Connection Pooling**: Efficient Redis connection management
- **Async Processing**: Non-blocking rate limit checks

### AI Service Optimization
- **Batch Processing**: Process Kafka messages in batches
- **Model Caching**: Cache trained models in memory
- **Prediction Caching**: Cache recent predictions to avoid recomputation

### Database Optimization
- **Connection Pooling**: HikariCP for efficient database connections
- **Read Replicas**: Separate read/write database instances
- **Indexing Strategy**: Optimize queries with proper indexes

## Security Considerations

### Authentication & Authorization
- **JWT Tokens**: Stateless authentication with configurable expiration
- **Role-Based Access**: USER and ADMIN role enforcement
- **Token Validation**: Gateway-level token verification

### Network Security
- **Service Mesh**: Internal service communication encryption
- **API Rate Limiting**: Protection against DDoS and abuse
- **Input Validation**: Comprehensive request validation

### Data Protection
- **Password Hashing**: BCrypt for secure password storage
- **Sensitive Data**: Environment variable configuration
- **Audit Logging**: Comprehensive request and action logging