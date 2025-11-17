# Comprehensive Integration Testing Guide

This document provides a complete guide for running and understanding the integration tests for the Intelligent API Gateway system.

## Overview

The integration test suite validates the complete system functionality including:

1. **End-to-End User Authentication Flow**
2. **Product CRUD Operations with Cache Invalidation**
3. **Order Creation Workflow with Stock Validation**
4. **Rate Limiting Behavior Under Load**
5. **AI Prediction-Based Rate Limit Adjustments**
6. **System Health and Monitoring**

## Test Architecture

### Test Classes

#### 1. ComprehensiveIntegrationTest
**Purpose**: Tests core system functionality end-to-end

**Test Methods**:
- `testCompleteUserAuthenticationFlow()`: User registration → login → protected access
- `testProductCrudWithCacheInvalidation()`: Product operations and caching
- `testOrderCreationWorkflow()`: Order processing with stock validation
- `testRateLimitingUnderLoad()`: Rate limiting enforcement
- `testAIPredictionRateLimitAdjustments()`: AI-driven rate limit changes
- `testSystemHealthAndMonitoring()`: Health check validation

#### 2. LoadTestingIntegrationTest
**Purpose**: Tests system performance under concurrent load

**Test Methods**:
- `testConcurrentUserLoadWithRateLimiting()`: Multi-user concurrent requests
- `testProductServiceLoadWithCache()`: Cache performance under load
- `testAIPredictionSimulationAndAdaptation()`: AI prediction simulation
- `testOrderProcessingUnderLoad()`: Concurrent order processing

#### 3. PredictionIntegrationTest
**Purpose**: Tests AI prediction processing (existing)

**Test Methods**:
- `testPredictionProcessingIntegration()`: Prediction event handling
- `testDuplicateDetection()`: Duplicate prediction filtering
- `testInvalidPredictionHandling()`: Error handling for invalid predictions

### Supporting Classes

#### TestDataManager
Utility class for managing test data:
- Creates test users with authentication
- Creates test products and categories
- Creates test orders with validation
- Manages Redis cache cleanup
- Handles rate limit reset
- Service readiness checking

#### IntegrationTestConfiguration
Test-specific Spring configuration for dependency injection.

#### IntegrationTestSuite
JUnit 5 test suite runner for executing all integration tests together.

## Prerequisites

### Infrastructure Services

1. **Redis Server**
   ```bash
   # Default configuration
   Host: localhost
   Port: 6379
   ```

2. **Apache Kafka**
   ```bash
   # Default configuration
   Bootstrap Servers: localhost:9092
   Topics: gateway.requests, gateway.predictions
   ```

3. **PostgreSQL Databases**
   ```bash
   # User Service Database
   Host: localhost:5432
   Database: userdb
   Username: userservice
   Password: userpass123

   # Product Service Database  
   Host: localhost:5433
   Database: productdb
   Username: productservice
   Password: productpass123

   # Order Service Database
   Host: localhost:5434
   Database: orderdb
   Username: orderservice
   Password: orderpass123
   ```

### Application Services

1. **API Gateway** - http://localhost:8080
2. **User Service** - http://localhost:8081
3. **Product Service** - http://localhost:8082
4. **Order Service** - http://localhost:8083
5. **AI Service** - http://localhost:8000 (optional for some tests)

## Running Tests

### Option 1: Using Docker Compose (Recommended)

```bash
# Start all services
cd infra
docker-compose up -d

# Wait for services to be ready (2-3 minutes)
docker-compose ps

# Run integration tests
cd ../gateway
./run-integration-tests.ps1  # Windows
./run-integration-tests.sh   # Linux/Mac
```

### Option 2: Manual Service Setup

1. **Start Infrastructure Services**:
   ```bash
   # Redis
   redis-server

   # Kafka (requires Zookeeper)
   bin/zookeeper-server-start.sh config/zookeeper.properties
   bin/kafka-server-start.sh config/server.properties

   # PostgreSQL
   # Create databases and users as specified above
   ```

2. **Start Application Services**:
   ```bash
   # Terminal 1: User Service
   cd user-service
   ./mvnw spring-boot:run

   # Terminal 2: Product Service
   cd product-service
   ./mvnw spring-boot:run

   # Terminal 3: Order Service
   cd order-service
   ./mvnw spring-boot:run

   # Terminal 4: Gateway
   cd gateway
   ./mvnw spring-boot:run
   ```

3. **Run Tests**:
   ```bash
   cd gateway
   ./run-integration-tests.ps1  # Windows
   ./run-integration-tests.sh   # Linux/Mac
   ```

### Test Execution Options

```bash
# Run all integration tests
./run-integration-tests.ps1

# Run specific test class
./run-integration-tests.ps1 -TestClass comprehensive
./run-integration-tests.ps1 -TestClass load
./run-integration-tests.ps1 -TestClass prediction

# Skip service health checks
./run-integration-tests.ps1 -SkipServiceCheck

# Enable verbose output
./run-integration-tests.ps1 -Verbose

# Manual Maven execution
./mvnw test -Dtest="com.apigateway.integration.**"
./mvnw test -Dtest="ComprehensiveIntegrationTest"
./mvnw test -Dtest="LoadTestingIntegrationTest"
```

## Test Scenarios

### 1. User Authentication Flow

**Scenario**: Complete user lifecycle
```
1. User registers with username/email/password
2. System creates user account and returns JWT token
3. User logs in with credentials
4. System validates credentials and returns new JWT token
5. User accesses protected endpoint with JWT token
6. System validates token and returns user profile
7. User attempts access with invalid token
8. System rejects request with 401 Unauthorized
```

**Validation Points**:
- User registration returns valid JWT token
- Login returns valid JWT token
- Protected endpoints accept valid tokens
- Invalid tokens are rejected with proper error codes

### 2. Product CRUD with Caching

**Scenario**: Product management with cache optimization
```
1. Create new product via API
2. Retrieve product (cache miss - slow response)
3. Retrieve same product (cache hit - fast response)
4. Update product (cache invalidation triggered)
5. Retrieve updated product (cache miss - fetches updated data)
6. List all products (cached response)
```

**Validation Points**:
- Product CRUD operations work correctly
- Cache improves response times for repeated requests
- Cache invalidation works when products are updated
- Cache keys are properly managed

### 3. Order Processing Workflow

**Scenario**: Order creation with stock validation
```
1. Check product stock availability
2. Create order with valid quantity
3. System validates stock and creates order
4. Verify stock quantity is reduced
5. Attempt to create order exceeding available stock
6. System rejects order with appropriate error
7. Retrieve order details and user order history
```

**Validation Points**:
- Stock validation prevents overselling
- Order creation updates inventory correctly
- Order status tracking works properly
- Error handling for insufficient stock

### 4. Rate Limiting Under Load

**Scenario**: Rate limiting enforcement and adaptation
```
1. Make requests within rate limits (should succeed)
2. Exceed rate limits (should get 429 responses)
3. Test concurrent requests from multiple users
4. Simulate AI prediction for higher traffic
5. Update rate limits based on AI prediction
6. Verify new limits allow more requests
7. Test IP-based rate limiting for unauthenticated requests
```

**Validation Points**:
- Rate limits are enforced correctly
- Different limits for authenticated vs unauthenticated users
- Concurrent requests are handled properly
- AI predictions can adjust rate limits dynamically

### 5. AI Prediction Integration

**Scenario**: AI-driven system adaptation
```
1. Generate traffic to create request logs
2. Simulate AI prediction suggesting higher rate limits
3. System updates rate limits based on prediction
4. Verify new limits are enforced
5. Simulate prediction suggesting lower limits
6. System reduces rate limits accordingly
```

**Validation Points**:
- AI predictions are processed correctly
- Rate limits are updated in real-time
- System adapts to predicted traffic patterns
- Feedback loop between AI service and gateway works

## Performance Expectations

### Response Times
- **Cached Responses**: < 50ms
- **Database Queries**: < 200ms
- **Authentication**: < 100ms
- **Order Processing**: < 500ms

### Throughput
- **Rate Limits**: 120 requests/minute per user, 60/minute per IP
- **Concurrent Users**: Support 50+ concurrent users
- **Cache Hit Rate**: > 80% for repeated requests

### Load Testing Results
- **Successful Requests**: > 90% success rate under normal load
- **Rate Limited Requests**: Proper 429 responses when limits exceeded
- **Error Rate**: < 10% under high load conditions

## Troubleshooting

### Common Issues

1. **Service Not Ready**
   ```
   Error: Connection refused or timeout
   Solution: Wait for services to fully start (check health endpoints)
   ```

2. **Redis Connection Failed**
   ```
   Error: Unable to connect to Redis
   Solution: Ensure Redis is running on localhost:6379
   ```

3. **Kafka Connection Failed**
   ```
   Error: Kafka broker not available
   Solution: Ensure Kafka and Zookeeper are running
   ```

4. **Database Connection Failed**
   ```
   Error: Connection to database failed
   Solution: Verify PostgreSQL databases are created and accessible
   ```

5. **Authentication Failures**
   ```
   Error: JWT token validation failed
   Solution: Check JWT secret configuration across services
   ```

### Debugging Tips

1. **Enable Verbose Logging**:
   ```bash
   ./run-integration-tests.ps1 -Verbose
   ```

2. **Check Service Health**:
   ```bash
   curl http://localhost:8080/actuator/health
   curl http://localhost:8081/actuator/health
   curl http://localhost:8082/actuator/health
   curl http://localhost:8083/actuator/health
   ```

3. **Monitor Redis**:
   ```bash
   redis-cli monitor
   redis-cli info
   ```

4. **Check Kafka Topics**:
   ```bash
   kafka-topics --bootstrap-server localhost:9092 --list
   kafka-console-consumer --bootstrap-server localhost:9092 --topic gateway.requests
   ```

## Test Data Management

### Automatic Cleanup
- Redis cache is cleared after each test
- Rate limits are reset to defaults
- Test data is isolated between test runs

### Manual Cleanup
```bash
# Clear Redis
redis-cli FLUSHDB

# Reset rate limits
curl -X POST http://localhost:8080/admin/rate-limits \
  -H "Content-Type: application/json" \
  -d '{"userLimit": 120, "ipLimit": 60, "reason": "Reset to defaults"}'
```

## Continuous Integration

### CI Pipeline Integration
```yaml
# Example GitHub Actions workflow
- name: Run Integration Tests
  run: |
    docker-compose -f infra/docker-compose.yml up -d
    sleep 60  # Wait for services
    cd gateway && ./run-integration-tests.sh --skip-service-check
  env:
    SPRING_PROFILES_ACTIVE: test
```

### Test Reports
- JUnit XML reports generated in `target/surefire-reports/`
- Test coverage reports available via Maven plugins
- Performance metrics logged to console output

## Extending Tests

### Adding New Test Cases
1. Create test methods in existing test classes
2. Use `TestDataManager` for test data setup
3. Follow existing patterns for assertions
4. Add cleanup in `@AfterEach` methods

### Creating New Test Classes
1. Extend existing integration test structure
2. Use `@SpringBootTest` with proper configuration
3. Include in `IntegrationTestSuite` if needed
4. Document new test scenarios in this guide

This comprehensive integration testing approach ensures the Intelligent API Gateway system works correctly under various conditions and provides confidence in production deployments.