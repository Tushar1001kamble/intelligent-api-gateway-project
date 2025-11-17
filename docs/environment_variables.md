# Environment Variables Documentation

## Overview

This document provides comprehensive documentation for all environment variables used in the Intelligent API Gateway system. These variables control database connections, service configurations, security settings, and feature flags.

## Configuration Files

### Primary Configuration
- **`.env`**: Main environment configuration file (copy from `.env.example`)
- **`docker-compose.yml`**: Docker Compose service definitions with environment mappings

### Service-Specific Configuration
- **`gateway/src/main/resources/application.yml`**: Gateway service configuration
- **`user-service/src/main/resources/application.yml`**: User service configuration
- **`product-service/src/main/resources/application.yml`**: Product service configuration
- **`order-service/src/main/resources/application.yml`**: Order service configuration
- **`ai-service/app.py`**: AI service configuration

## Database Configuration

### PostgreSQL Settings

#### User Service Database
```bash
# Database connection for User Service
POSTGRES_USER_HOST=postgres-users
POSTGRES_USER_PORT=5432
POSTGRES_USER_DB=user_db
POSTGRES_USER_USERNAME=apigateway
POSTGRES_USER_PASSWORD=password123

# Connection pool settings
POSTGRES_USER_MAX_CONNECTIONS=20
POSTGRES_USER_MIN_IDLE=5
POSTGRES_USER_CONNECTION_TIMEOUT=30000
```

#### Product Service Database
```bash
# Database connection for Product Service
POSTGRES_PRODUCT_HOST=postgres-products
POSTGRES_PRODUCT_PORT=5433
POSTGRES_PRODUCT_DB=product_db
POSTGRES_PRODUCT_USERNAME=apigateway
POSTGRES_PRODUCT_PASSWORD=password123

# Connection pool settings
POSTGRES_PRODUCT_MAX_CONNECTIONS=20
POSTGRES_PRODUCT_MIN_IDLE=5
POSTGRES_PRODUCT_CONNECTION_TIMEOUT=30000
```

#### Order Service Database
```bash
# Database connection for Order Service
POSTGRES_ORDER_HOST=postgres-orders
POSTGRES_ORDER_PORT=5434
POSTGRES_ORDER_DB=order_db
POSTGRES_ORDER_USERNAME=apigateway
POSTGRES_ORDER_PASSWORD=password123

# Connection pool settings
POSTGRES_ORDER_MAX_CONNECTIONS=20
POSTGRES_ORDER_MIN_IDLE=5
POSTGRES_ORDER_CONNECTION_TIMEOUT=30000
```

#### Database Management
```bash
# Global PostgreSQL settings
POSTGRES_USER=apigateway
POSTGRES_PASSWORD=password123

# Database initialization
POSTGRES_INIT_DB=true
POSTGRES_AUTO_DDL=update

# Performance tuning
POSTGRES_SHARED_BUFFERS=256MB
POSTGRES_EFFECTIVE_CACHE_SIZE=1GB
POSTGRES_WORK_MEM=4MB
```

## Redis Configuration

### Connection Settings
```bash
# Redis server connection
REDIS_HOST=redis
REDIS_PORT=6379
REDIS_PASSWORD=redis123
REDIS_DATABASE=0

# Connection pool settings
REDIS_MAX_CONNECTIONS=50
REDIS_MIN_IDLE=10
REDIS_MAX_IDLE=20
REDIS_CONNECTION_TIMEOUT=5000
REDIS_READ_TIMEOUT=3000
```

### Cache Configuration
```bash
# Cache TTL settings (in seconds)
REDIS_CACHE_TTL_PRODUCTS=300        # 5 minutes
REDIS_CACHE_TTL_CATEGORIES=1800     # 30 minutes
REDIS_CACHE_TTL_USER_PROFILE=600    # 10 minutes

# Cache key prefixes
REDIS_CACHE_PREFIX_PRODUCTS=cache:products:
REDIS_CACHE_PREFIX_CATEGORIES=cache:categories:
REDIS_CACHE_PREFIX_USERS=cache:users:
```

### Rate Limiting Configuration
```bash
# Rate limiting settings
REDIS_RATE_LIMIT_PREFIX=rate:
REDIS_RATE_LIMIT_SCRIPT_CACHE=true

# Token bucket parameters
RATE_LIMIT_IP_PER_MINUTE=60
RATE_LIMIT_USER_PER_MINUTE=120
RATE_LIMIT_BURST_CAPACITY=10
RATE_LIMIT_REFILL_RATE=1.0
```

## Kafka Configuration

### Broker Settings
```bash
# Kafka broker connection
KAFKA_BOOTSTRAP_SERVERS=kafka:9092
KAFKA_SECURITY_PROTOCOL=PLAINTEXT
KAFKA_CLIENT_ID=api-gateway-client

# Zookeeper connection
ZOOKEEPER_CONNECT=zookeeper:2181
ZOOKEEPER_SESSION_TIMEOUT=6000
ZOOKEEPER_CONNECTION_TIMEOUT=6000
```

### Topic Configuration
```bash
# Topic names
KAFKA_TOPIC_GATEWAY_REQUESTS=gateway.requests
KAFKA_TOPIC_GATEWAY_PREDICTIONS=gateway.predictions
KAFKA_TOPIC_CACHE_INVALIDATION=cache.invalidation
KAFKA_TOPIC_ORDER_EVENTS=order.events

# Topic settings
KAFKA_TOPIC_PARTITIONS=3
KAFKA_TOPIC_REPLICATION_FACTOR=1
KAFKA_TOPIC_RETENTION_MS=604800000  # 7 days
```

### Producer Configuration
```bash
# Producer settings
KAFKA_PRODUCER_ACKS=all
KAFKA_PRODUCER_RETRIES=3
KAFKA_PRODUCER_BATCH_SIZE=16384
KAFKA_PRODUCER_LINGER_MS=5
KAFKA_PRODUCER_BUFFER_MEMORY=33554432
KAFKA_PRODUCER_MAX_REQUEST_SIZE=1048576
```

### Consumer Configuration
```bash
# Consumer settings
KAFKA_CONSUMER_GROUP_ID_GATEWAY=gateway-consumer-group
KAFKA_CONSUMER_GROUP_ID_AI=ai-consumer-group
KAFKA_CONSUMER_AUTO_OFFSET_RESET=earliest
KAFKA_CONSUMER_ENABLE_AUTO_COMMIT=true
KAFKA_CONSUMER_AUTO_COMMIT_INTERVAL_MS=1000
KAFKA_CONSUMER_SESSION_TIMEOUT_MS=30000
KAFKA_CONSUMER_MAX_POLL_RECORDS=500
```

## Security Configuration

### JWT Settings
```bash
# JWT token configuration
JWT_SECRET=your-super-secret-jwt-key-change-in-production-256-bit-minimum
JWT_EXPIRATION=86400                # 24 hours in seconds
JWT_REFRESH_EXPIRATION=604800       # 7 days in seconds
JWT_ISSUER=api-gateway
JWT_AUDIENCE=api-clients

# JWT algorithm and validation
JWT_ALGORITHM=HS256
JWT_VALIDATE_ISSUER=true
JWT_VALIDATE_AUDIENCE=true
JWT_CLOCK_SKEW=300                  # 5 minutes tolerance
```

### Password Security
```bash
# BCrypt password hashing
PASSWORD_BCRYPT_ROUNDS=12
PASSWORD_MIN_LENGTH=8
PASSWORD_REQUIRE_UPPERCASE=true
PASSWORD_REQUIRE_LOWERCASE=true
PASSWORD_REQUIRE_NUMBERS=true
PASSWORD_REQUIRE_SPECIAL_CHARS=true
```

### CORS Configuration
```bash
# Cross-Origin Resource Sharing
CORS_ALLOWED_ORIGINS=http://localhost:3000,http://localhost:8080
CORS_ALLOWED_METHODS=GET,POST,PUT,DELETE,OPTIONS
CORS_ALLOWED_HEADERS=Authorization,Content-Type,X-Requested-With
CORS_ALLOW_CREDENTIALS=true
CORS_MAX_AGE=3600
```

## Service Configuration

### Gateway Service
```bash
# Gateway server settings
GATEWAY_SERVER_PORT=8080
GATEWAY_CONTEXT_PATH=/

# Service discovery
GATEWAY_USER_SERVICE_URL=http://user-service:8081
GATEWAY_PRODUCT_SERVICE_URL=http://product-service:8082
GATEWAY_ORDER_SERVICE_URL=http://order-service:8083

# Circuit breaker settings
GATEWAY_CIRCUIT_BREAKER_ENABLED=true
GATEWAY_CIRCUIT_BREAKER_FAILURE_THRESHOLD=5
GATEWAY_CIRCUIT_BREAKER_TIMEOUT=10000
GATEWAY_CIRCUIT_BREAKER_RESET_TIMEOUT=60000
```

### User Service
```bash
# User service settings
USER_SERVICE_PORT=8081
USER_SERVICE_CONTEXT_PATH=/

# Default admin user
USER_SERVICE_ADMIN_USERNAME=admin
USER_SERVICE_ADMIN_PASSWORD=admin123
USER_SERVICE_ADMIN_EMAIL=admin@example.com

# User validation
USER_SERVICE_USERNAME_MIN_LENGTH=3
USER_SERVICE_USERNAME_MAX_LENGTH=50
USER_SERVICE_EMAIL_VALIDATION=true
```

### Product Service
```bash
# Product service settings
PRODUCT_SERVICE_PORT=8082
PRODUCT_SERVICE_CONTEXT_PATH=/

# Data seeding
PRODUCT_SERVICE_SEED_DATA=true
PRODUCT_SERVICE_SEED_CATEGORIES=true
PRODUCT_SERVICE_SEED_PRODUCTS=true

# Inventory settings
PRODUCT_SERVICE_STOCK_VALIDATION=true
PRODUCT_SERVICE_NEGATIVE_STOCK_ALLOWED=false
```

### Order Service
```bash
# Order service settings
ORDER_SERVICE_PORT=8083
ORDER_SERVICE_CONTEXT_PATH=/

# Order processing
ORDER_SERVICE_STOCK_VALIDATION_ENABLED=true
ORDER_SERVICE_STOCK_VALIDATION_TIMEOUT=5000
ORDER_SERVICE_ORDER_TIMEOUT=300000  # 5 minutes

# Order status values
ORDER_SERVICE_DEFAULT_STATUS=PENDING
ORDER_SERVICE_VALID_STATUSES=PENDING,CONFIRMED,SHIPPED,DELIVERED,CANCELLED
```

### AI Service
```bash
# AI service settings
AI_SERVICE_PORT=8000
AI_SERVICE_HOST=0.0.0.0

# Model configuration
AI_MODEL_TYPE=lstm                  # lstm or prophet
AI_MODEL_RETRAIN_INTERVAL=3600      # 1 hour in seconds
AI_MODEL_PREDICTION_WINDOW=300      # 5 minutes in seconds
AI_MODEL_CONFIDENCE_THRESHOLD=0.7

# Training parameters
AI_LSTM_EPOCHS=50
AI_LSTM_BATCH_SIZE=32
AI_LSTM_LEARNING_RATE=0.001
AI_LSTM_SEQUENCE_LENGTH=60

# Prophet parameters
AI_PROPHET_SEASONALITY_MODE=multiplicative
AI_PROPHET_YEARLY_SEASONALITY=false
AI_PROPHET_WEEKLY_SEASONALITY=true
AI_PROPHET_DAILY_SEASONALITY=true
```

### Frontend Service
```bash
# React frontend settings
REACT_APP_API_BASE_URL=http://localhost:8080
REACT_APP_WEBSOCKET_URL=ws://localhost:8080/ws
REACT_APP_POLLING_INTERVAL=5000     # 5 seconds
REACT_APP_REQUEST_TIMEOUT=10000     # 10 seconds

# Feature flags
REACT_APP_ENABLE_REAL_TIME_UPDATES=true
REACT_APP_ENABLE_NOTIFICATIONS=true
REACT_APP_ENABLE_DARK_MODE=false
REACT_APP_DEBUG_MODE=false
```

## Monitoring and Logging

### Logging Configuration
```bash
# Log levels
LOG_LEVEL_ROOT=INFO
LOG_LEVEL_GATEWAY=DEBUG
LOG_LEVEL_USER_SERVICE=INFO
LOG_LEVEL_PRODUCT_SERVICE=INFO
LOG_LEVEL_ORDER_SERVICE=INFO
LOG_LEVEL_AI_SERVICE=INFO

# Log output
LOG_OUTPUT_CONSOLE=true
LOG_OUTPUT_FILE=false
LOG_FILE_PATH=/app/logs/application.log
LOG_FILE_MAX_SIZE=100MB
LOG_FILE_MAX_HISTORY=30
```

### Metrics Configuration
```bash
# Actuator endpoints
MANAGEMENT_ENDPOINTS_ENABLED=true
MANAGEMENT_ENDPOINT_HEALTH_ENABLED=true
MANAGEMENT_ENDPOINT_METRICS_ENABLED=true
MANAGEMENT_ENDPOINT_INFO_ENABLED=true

# Health check settings
MANAGEMENT_HEALTH_DB_ENABLED=true
MANAGEMENT_HEALTH_REDIS_ENABLED=true
MANAGEMENT_HEALTH_KAFKA_ENABLED=true
MANAGEMENT_HEALTH_DISK_SPACE_ENABLED=true
```

## Performance Tuning

### JVM Settings
```bash
# Java Virtual Machine options
JAVA_OPTS_GATEWAY=-Xmx1g -Xms512m -XX:+UseG1GC
JAVA_OPTS_USER_SERVICE=-Xmx512m -Xms256m -XX:+UseG1GC
JAVA_OPTS_PRODUCT_SERVICE=-Xmx512m -Xms256m -XX:+UseG1GC
JAVA_OPTS_ORDER_SERVICE=-Xmx512m -Xms256m -XX:+UseG1GC

# Garbage collection tuning
JVM_GC_MAX_PAUSE_TIME=200
JVM_GC_PARALLEL_THREADS=4
JVM_GC_CONCURRENT_THREADS=2
```

### Connection Pool Tuning
```bash
# HikariCP connection pool settings
HIKARI_MAXIMUM_POOL_SIZE=20
HIKARI_MINIMUM_IDLE=5
HIKARI_CONNECTION_TIMEOUT=30000
HIKARI_IDLE_TIMEOUT=600000
HIKARI_MAX_LIFETIME=1800000
HIKARI_LEAK_DETECTION_THRESHOLD=60000
```

## Development vs Production

### Development Environment
```bash
# Development-specific settings
ENVIRONMENT=development
DEBUG_MODE=true
SPRING_PROFILES_ACTIVE=dev

# Relaxed security for development
JWT_EXPIRATION=86400               # 24 hours
CORS_ALLOWED_ORIGINS=*
SSL_ENABLED=false

# Database settings
POSTGRES_AUTO_DDL=create-drop
POSTGRES_SHOW_SQL=true
REDIS_CACHE_TTL_PRODUCTS=60        # Shorter TTL for testing
```

### Production Environment
```bash
# Production-specific settings
ENVIRONMENT=production
DEBUG_MODE=false
SPRING_PROFILES_ACTIVE=prod

# Enhanced security for production
JWT_EXPIRATION=3600                # 1 hour
CORS_ALLOWED_ORIGINS=https://yourdomain.com
SSL_ENABLED=true
SSL_KEY_STORE_PATH=/app/ssl/keystore.p12
SSL_KEY_STORE_PASSWORD=your-keystore-password

# Database settings
POSTGRES_AUTO_DDL=validate
POSTGRES_SHOW_SQL=false
REDIS_CACHE_TTL_PRODUCTS=300       # Standard TTL
```

## Docker Compose Variables

### Service Scaling
```bash
# Replica counts for services
GATEWAY_REPLICAS=2
USER_SERVICE_REPLICAS=2
PRODUCT_SERVICE_REPLICAS=3
ORDER_SERVICE_REPLICAS=2
AI_SERVICE_REPLICAS=1

# Resource limits
GATEWAY_MEMORY_LIMIT=1g
USER_SERVICE_MEMORY_LIMIT=512m
PRODUCT_SERVICE_MEMORY_LIMIT=512m
ORDER_SERVICE_MEMORY_LIMIT=512m
AI_SERVICE_MEMORY_LIMIT=2g
```

### Network Configuration
```bash
# Docker network settings
DOCKER_NETWORK_NAME=api-gateway-network
DOCKER_NETWORK_DRIVER=bridge
DOCKER_NETWORK_SUBNET=172.20.0.0/16

# Service discovery
DOCKER_HOSTNAME_GATEWAY=gateway
DOCKER_HOSTNAME_USER_SERVICE=user-service
DOCKER_HOSTNAME_PRODUCT_SERVICE=product-service
DOCKER_HOSTNAME_ORDER_SERVICE=order-service
DOCKER_HOSTNAME_AI_SERVICE=ai-service
```

## Validation and Constraints

### Required Variables
The following variables are required and must be set:
- `POSTGRES_USER`
- `POSTGRES_PASSWORD`
- `REDIS_PASSWORD`
- `JWT_SECRET`
- `KAFKA_BOOTSTRAP_SERVERS`

### Security Constraints
- `JWT_SECRET` must be at least 256 bits (32 characters)
- `POSTGRES_PASSWORD` should be at least 12 characters
- `REDIS_PASSWORD` should be at least 8 characters
- Production `CORS_ALLOWED_ORIGINS` should not use wildcards

### Performance Constraints
- `REDIS_MAX_CONNECTIONS` should not exceed Redis server limits
- `POSTGRES_MAX_CONNECTIONS` should not exceed database server limits
- `KAFKA_CONSUMER_MAX_POLL_RECORDS` should be tuned based on message size

## Environment Variable Precedence

1. **Docker Compose environment section** (highest priority)
2. **`.env` file in project root**
3. **System environment variables**
4. **Application default values** (lowest priority)

## Troubleshooting Environment Issues

### Common Problems

#### 1. Database Connection Failures
```bash
# Check database variables
echo $POSTGRES_USER_HOST
echo $POSTGRES_USER_PORT
echo $POSTGRES_USER_PASSWORD

# Verify database container is running
docker-compose ps postgres-users
```

#### 2. Redis Connection Issues
```bash
# Check Redis variables
echo $REDIS_HOST
echo $REDIS_PORT
echo $REDIS_PASSWORD

# Test Redis connectivity
docker exec -it redis redis-cli -a $REDIS_PASSWORD ping
```

#### 3. JWT Token Issues
```bash
# Verify JWT secret length
echo ${#JWT_SECRET}  # Should be >= 32

# Check JWT expiration
echo $JWT_EXPIRATION
```

#### 4. Kafka Connection Problems
```bash
# Check Kafka variables
echo $KAFKA_BOOTSTRAP_SERVERS
echo $KAFKA_TOPIC_GATEWAY_REQUESTS

# List Kafka topics
docker exec -it kafka kafka-topics.sh --bootstrap-server localhost:9092 --list
```

### Validation Script

Create a script to validate environment variables:

```bash
#!/bin/bash
# validate-env.sh

# Check required variables
required_vars=(
    "POSTGRES_USER"
    "POSTGRES_PASSWORD" 
    "REDIS_PASSWORD"
    "JWT_SECRET"
    "KAFKA_BOOTSTRAP_SERVERS"
)

for var in "${required_vars[@]}"; do
    if [ -z "${!var}" ]; then
        echo "ERROR: Required variable $var is not set"
        exit 1
    fi
done

# Validate JWT secret length
if [ ${#JWT_SECRET} -lt 32 ]; then
    echo "ERROR: JWT_SECRET must be at least 32 characters"
    exit 1
fi

echo "Environment validation passed"
```

This comprehensive environment variables documentation ensures proper configuration and troubleshooting of the Intelligent API Gateway system across different deployment environments.