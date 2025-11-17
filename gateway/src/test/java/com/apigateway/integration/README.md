# Integration Tests

This directory contains comprehensive integration tests for the Intelligent API Gateway system.

## Test Structure

### ComprehensiveIntegrationTest
- **End-to-End User Flow**: Tests user registration → login → protected endpoint access
- **Product CRUD with Caching**: Tests product operations and cache invalidation
- **Order Workflow**: Tests order creation with stock validation
- **Rate Limiting**: Tests rate limiting behavior under normal conditions
- **AI Predictions**: Tests rate limit adjustments based on AI predictions
- **System Health**: Tests overall system health and monitoring

### LoadTestingIntegrationTest
- **Concurrent User Load**: Tests system behavior under concurrent user load
- **Cache Performance**: Tests caching performance under load
- **AI Prediction Simulation**: Simulates AI predictions and rate limit adaptations
- **Order Processing Load**: Tests order processing under concurrent load

### PredictionIntegrationTest
- **AI Prediction Processing**: Tests AI prediction event processing
- **Duplicate Detection**: Tests duplicate prediction handling
- **Invalid Prediction Handling**: Tests error handling for invalid predictions

## Prerequisites

Before running integration tests, ensure the following services are running:

1. **Redis** (localhost:6379)
2. **Kafka** (localhost:9092)
3. **PostgreSQL databases** for each service:
   - User Service DB (localhost:5432)
   - Product Service DB (localhost:5433)
   - Order Service DB (localhost:5434)
4. **Microservices**:
   - User Service (localhost:8081)
   - Product Service (localhost:8082)
   - Order Service (localhost:8083)

## Running Tests

### Option 1: Using Docker Compose (Recommended)

```bash
# Start all services
cd infra
docker-compose up -d

# Wait for services to be ready (check health endpoints)
# Then run tests from gateway directory
cd ../gateway
mvn test -Dtest="com.apigateway.integration.**"
```

### Option 2: Manual Service Setup

1. Start infrastructure services:
```bash
# Start Redis
redis-server

# Start Kafka (requires Zookeeper)
# Follow Kafka setup instructions

# Start PostgreSQL instances
# Create databases: userdb, productdb, orderdb
```

2. Start microservices:
```bash
# Start each service in separate terminals
cd user-service && mvn spring-boot:run
cd product-service && mvn spring-boot:run  
cd order-service && mvn spring-boot:run
```

3. Run tests:
```bash
cd gateway
mvn test -Dtest="com.apigateway.integration.**"
```

### Running Specific Test Classes

```bash
# Run comprehensive integration tests
mvn test -Dtest="ComprehensiveIntegrationTest"

# Run load testing
mvn test -Dtest="LoadTestingIntegrationTest"

# Run prediction tests
mvn test -Dtest="PredictionIntegrationTest"

# Run entire test suite
mvn test -Dtest="IntegrationTestSuite"
```

## Test Configuration

Tests use the following configuration properties:

```properties
spring.kafka.bootstrap-servers=localhost:9092
spring.redis.host=localhost
spring.redis.port=6379
user.service.url=http://localhost:8081
product.service.url=http://localhost:8082
order.service.url=http://localhost:8083
```

## Test Data Management

The `TestDataManager` class provides utilities for:

- Creating test users with authentication tokens
- Creating test products and categories
- Creating test orders with stock validation
- Cleaning up Redis cache and rate limiting data
- Resetting rate limits to default values
- Waiting for services to be ready

## Expected Test Results

### Successful Test Run
- All services should be accessible through the gateway
- Authentication flow should work end-to-end
- Rate limiting should be enforced and adjustable
- Caching should improve response times
- Order processing should validate stock correctly
- AI predictions should adjust rate limits dynamically

### Common Issues

1. **Service Not Ready**: Tests may fail if services aren't fully started
   - Solution: Increase wait time or check service health endpoints

2. **Redis Connection**: Tests may fail if Redis is not accessible
   - Solution: Ensure Redis is running on localhost:6379

3. **Kafka Connection**: Prediction tests may fail without Kafka
   - Solution: Ensure Kafka is running on localhost:9092

4. **Database Connection**: Service tests may fail without databases
   - Solution: Ensure PostgreSQL databases are created and accessible

## Performance Expectations

- **Response Times**: Cached responses should be < 50ms
- **Rate Limiting**: Should handle 120 requests/minute per user, 60/minute per IP
- **Concurrent Load**: Should handle 50+ concurrent requests
- **Cache Hit Rate**: Should achieve > 80% cache hit rate for repeated requests

## Monitoring Test Results

Tests output performance metrics including:
- Response times
- Cache hit/miss ratios
- Rate limiting effectiveness
- Concurrent request handling
- AI prediction adaptation results

Review test output for performance insights and system behavior analysis.