# Intelligent API Gateway - Run Instructions

## Overview

This document provides comprehensive instructions for setting up, running, and testing the Intelligent API Gateway system. The system consists of multiple microservices orchestrated with Docker Compose.

## Prerequisites

### Required Software

1. **Docker Desktop** (version 4.0+)
   - Download from: https://www.docker.com/products/docker-desktop
   - Ensure Docker Compose is included (v2.0+)

2. **Git** (for cloning the repository)
   - Download from: https://git-scm.com/downloads

3. **System Requirements**
   - RAM: Minimum 8GB (16GB recommended)
   - CPU: 4+ cores recommended
   - Disk Space: 10GB free space
   - OS: Windows 10/11, macOS 10.15+, or Linux

### Optional Tools

1. **Postman** (for API testing)
   - Download from: https://www.postman.com/downloads/
   - Import the collection from `docs/postman_collection.json`

2. **Redis CLI** (for debugging cache)
   ```bash
   # Install via package manager
   # Windows (via Chocolatey): choco install redis-64
   # macOS (via Homebrew): brew install redis
   # Ubuntu: sudo apt-get install redis-tools
   ```

## Quick Start

### 1. Clone and Setup

```bash
# Clone the repository
git clone <repository-url>
cd intelligent-api-gateway

# Copy environment configuration
cp .env.example .env

# Review and modify .env file if needed
# Default configuration should work for local development
```

### 2. Start the System

```bash
# Start all services with Docker Compose
docker-compose up --build

# Or run in detached mode (background)
docker-compose up --build -d
```

### 3. Verify System Health

Wait 2-3 minutes for all services to start, then check:

```bash
# Check service status
docker-compose ps

# Verify health endpoints
curl http://localhost:8080/actuator/health  # Gateway
curl http://localhost:8081/actuator/health  # User Service
curl http://localhost:8082/actuator/health  # Product Service
curl http://localhost:8083/actuator/health  # Order Service
curl http://localhost:8000/health           # AI Service
```

### 4. Access the Application

- **Frontend Dashboard**: http://localhost:3000
- **API Gateway**: http://localhost:8080
- **API Documentation**: See `docs/api-contracts.md`

## Detailed Setup Instructions

### Environment Configuration

The `.env` file contains all configuration variables. Key settings:

```bash
# Database Configuration
POSTGRES_USER=apigateway
POSTGRES_PASSWORD=password123
POSTGRES_DB_USER=user_db
POSTGRES_DB_PRODUCT=product_db
POSTGRES_DB_ORDER=order_db

# Redis Configuration
REDIS_HOST=redis
REDIS_PORT=6379
REDIS_PASSWORD=redis123

# Kafka Configuration
KAFKA_BOOTSTRAP_SERVERS=kafka:9092
ZOOKEEPER_CONNECT=zookeeper:2181

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRATION=86400

# Rate Limiting Configuration
RATE_LIMIT_IP_PER_MINUTE=60
RATE_LIMIT_USER_PER_MINUTE=120

# AI Service Configuration
AI_MODEL_RETRAIN_INTERVAL=3600
AI_PREDICTION_WINDOW_MINUTES=5
```

### Service Startup Order

Docker Compose handles dependencies automatically, but the startup sequence is:

1. **Infrastructure Services** (30-60 seconds)
   - PostgreSQL databases (3 instances)
   - Redis cache
   - Zookeeper
   - Kafka

2. **Core Services** (60-90 seconds)
   - User Service
   - Product Service
   - Order Service

3. **Gateway and AI** (90-120 seconds)
   - API Gateway
   - AI Prediction Service

4. **Frontend** (120-150 seconds)
   - React application

### Monitoring Startup Progress

```bash
# Watch logs for all services
docker-compose logs -f

# Watch specific service logs
docker-compose logs -f gateway
docker-compose logs -f user-service
docker-compose logs -f ai-service

# Check container status
docker-compose ps
```

## Service Details

### Port Mapping

| Service | Internal Port | External Port | Health Check |
|---------|---------------|---------------|--------------|
| Frontend | 3000 | 3000 | http://localhost:3000 |
| Gateway | 8080 | 8080 | http://localhost:8080/actuator/health |
| User Service | 8081 | 8081 | http://localhost:8081/actuator/health |
| Product Service | 8082 | 8082 | http://localhost:8082/actuator/health |
| Order Service | 8083 | 8083 | http://localhost:8083/actuator/health |
| AI Service | 8000 | 8000 | http://localhost:8000/health |
| PostgreSQL (Users) | 5432 | 5432 | - |
| PostgreSQL (Products) | 5433 | 5433 | - |
| PostgreSQL (Orders) | 5434 | 5434 | - |
| Redis | 6379 | 6379 | - |
| Kafka | 9092 | 9092 | - |
| Zookeeper | 2181 | 2181 | - |

### Database Initialization

Databases are automatically initialized with:

1. **Schema Creation**: Tables created via JPA/Hibernate
2. **Sample Data**: Seeded automatically on startup
3. **Users**: Default admin user created
4. **Products**: Sample products and categories

Default Admin User:
- Username: `admin`
- Password: `admin123`
- Role: `ADMIN`

## Testing the System

### 1. Basic Functionality Test

```bash
# Register a new user
curl -X POST http://localhost:8080/api/users/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "password123"
  }'

# Login and get JWT token
curl -X POST http://localhost:8080/api/users/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "password": "password123"
  }'

# Use the token from login response for authenticated requests
export JWT_TOKEN="<token-from-login-response>"

# Get products (cached)
curl -H "Authorization: Bearer $JWT_TOKEN" \
  http://localhost:8080/api/products

# Create an order
curl -X POST http://localhost:8080/api/orders \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "items": [
      {"productId": 1, "quantity": 2}
    ]
  }'
```

### 2. Rate Limiting Test

```bash
# Test rate limiting with rapid requests
for i in {1..70}; do
  curl -s -o /dev/null -w "%{http_code}\n" \
    http://localhost:8080/api/products
done
# Should see 429 responses after 60 requests
```

### 3. AI Predictions Test

```bash
# Check AI service predictions
curl http://localhost:8000/predictions/latest

# Check model status
curl http://localhost:8000/predictions/model/status
```

### 4. Using Postman Collection

1. Import `docs/postman_collection.json` into Postman
2. Run the "Authentication Workflow" folder first
3. Execute other test folders in sequence
4. Variables are automatically set between requests

## Load Testing

### Automated Load Test

```bash
# Run the comprehensive load test
cd scripts
python run_load_test_suite.py

# Monitor Redis rate limits during test
python monitor_redis.py

# Run AI demonstration
python ai_demonstration.py
```

### Manual Load Testing

```bash
# Generate concurrent traffic
for i in {1..10}; do
  (
    for j in {1..20}; do
      curl -s http://localhost:8080/api/products > /dev/null
      sleep 0.1
    done
  ) &
done
wait
```

## Monitoring and Debugging

### Service Health Monitoring

```bash
# Check all service health
curl http://localhost:8080/actuator/health
curl http://localhost:8081/actuator/health
curl http://localhost:8082/actuator/health
curl http://localhost:8083/actuator/health
curl http://localhost:8000/health
```

### Database Access

```bash
# Connect to User Service database
docker exec -it postgres-users psql -U apigateway -d user_db

# Connect to Product Service database  
docker exec -it postgres-products psql -U apigateway -d product_db

# Connect to Order Service database
docker exec -it postgres-orders psql -U apigateway -d order_db

# Example queries
\dt                    # List tables
SELECT * FROM users;   # View users
SELECT * FROM products; # View products
```

### Redis Cache Inspection

```bash
# Connect to Redis
docker exec -it redis redis-cli -a redis123

# Check cache keys
KEYS cache:*

# Check rate limit data
KEYS rate:*

# View specific cache entry
GET cache:products:list

# Monitor real-time commands
MONITOR
```

### Kafka Message Inspection

```bash
# List Kafka topics
docker exec -it kafka kafka-topics.sh \
  --bootstrap-server localhost:9092 --list

# Consume gateway request logs
docker exec -it kafka kafka-console-consumer.sh \
  --bootstrap-server localhost:9092 \
  --topic gateway.requests \
  --from-beginning

# Consume AI predictions
docker exec -it kafka kafka-console-consumer.sh \
  --bootstrap-server localhost:9092 \
  --topic gateway.predictions \
  --from-beginning
```

### Log Analysis

```bash
# View aggregated logs
docker-compose logs --tail=100

# Filter logs by service
docker-compose logs gateway | grep ERROR
docker-compose logs ai-service | grep "prediction"

# Follow logs in real-time
docker-compose logs -f --tail=50
```

## Troubleshooting

### Common Issues

#### 1. Services Not Starting

**Symptoms**: Containers exit immediately or health checks fail

**Solutions**:
```bash
# Check container logs
docker-compose logs <service-name>

# Verify port availability
netstat -tulpn | grep :8080

# Restart specific service
docker-compose restart <service-name>

# Clean restart
docker-compose down
docker-compose up --build
```

#### 2. Database Connection Issues

**Symptoms**: "Connection refused" or "Database not available"

**Solutions**:
```bash
# Check database container status
docker-compose ps postgres-users postgres-products postgres-orders

# Verify database initialization
docker-compose logs postgres-users

# Reset databases
docker-compose down -v
docker-compose up --build
```

#### 3. Redis Connection Issues

**Symptoms**: Rate limiting not working, cache misses

**Solutions**:
```bash
# Check Redis container
docker-compose ps redis

# Test Redis connectivity
docker exec -it redis redis-cli -a redis123 ping

# Clear Redis data
docker exec -it redis redis-cli -a redis123 FLUSHALL
```

#### 4. Kafka Issues

**Symptoms**: AI predictions not working, request logs missing

**Solutions**:
```bash
# Check Kafka and Zookeeper
docker-compose ps kafka zookeeper

# Recreate topics
docker exec -it kafka kafka-topics.sh \
  --bootstrap-server localhost:9092 \
  --delete --topic gateway.requests

# Restart Kafka services
docker-compose restart zookeeper kafka
```

#### 5. AI Service Issues

**Symptoms**: No predictions generated, model training failures

**Solutions**:
```bash
# Check AI service logs
docker-compose logs ai-service

# Verify Python dependencies
docker exec -it ai-service pip list

# Test model training
docker exec -it ai-service python scripts/test_models.py
```

### Performance Issues

#### High Memory Usage

```bash
# Check container resource usage
docker stats

# Adjust JVM heap sizes in docker-compose.yml
environment:
  - JAVA_OPTS=-Xmx512m -Xms256m
```

#### Slow Response Times

```bash
# Check database performance
docker exec -it postgres-users psql -U apigateway -d user_db \
  -c "SELECT * FROM pg_stat_activity;"

# Monitor Redis performance
docker exec -it redis redis-cli -a redis123 --latency

# Check cache hit rates
curl http://localhost:8080/admin/metrics
```

### Network Issues

```bash
# Check Docker network
docker network ls
docker network inspect intelligent-api-gateway_default

# Test inter-service connectivity
docker exec -it gateway ping user-service
docker exec -it gateway ping redis
```

## Production Deployment Considerations

### Security Hardening

1. **Change Default Passwords**
   ```bash
   # Update .env file with strong passwords
   POSTGRES_PASSWORD=<strong-password>
   REDIS_PASSWORD=<strong-password>
   JWT_SECRET=<256-bit-secret>
   ```

2. **Enable HTTPS**
   - Configure SSL certificates
   - Update gateway routing for HTTPS
   - Use secure cookie settings

3. **Network Security**
   - Use Docker secrets for sensitive data
   - Implement network policies
   - Enable container security scanning

### Scaling Configuration

1. **Horizontal Scaling**
   ```yaml
   # docker-compose.yml
   user-service:
     deploy:
       replicas: 3
   ```

2. **Database Scaling**
   - Configure read replicas
   - Implement connection pooling
   - Use external managed databases

3. **Cache Scaling**
   - Redis cluster configuration
   - Cache partitioning strategy
   - TTL optimization

### Monitoring Setup

1. **Application Monitoring**
   - Integrate Prometheus metrics
   - Setup Grafana dashboards
   - Configure alerting rules

2. **Log Aggregation**
   - ELK Stack integration
   - Structured logging format
   - Log retention policies

3. **Health Checks**
   - Kubernetes liveness probes
   - Custom health indicators
   - Dependency health validation

## Cleanup

### Stop Services

```bash
# Stop all services
docker-compose down

# Stop and remove volumes (data loss!)
docker-compose down -v

# Remove images
docker-compose down --rmi all
```

### Reset Environment

```bash
# Complete cleanup
docker-compose down -v --rmi all
docker system prune -f
docker volume prune -f

# Restart fresh
docker-compose up --build
```

## Support and Documentation

### Additional Resources

- **Architecture Documentation**: `docs/architecture.md`
- **API Contracts**: `docs/api-contracts.md`
- **Postman Collection**: `docs/postman_collection.json`
- **Environment Variables**: `docs/environment_variables.md`

### Getting Help

1. Check service logs: `docker-compose logs <service>`
2. Verify health endpoints
3. Review configuration files
4. Test with Postman collection
5. Check GitHub issues and documentation

This comprehensive guide should help you successfully deploy and operate the Intelligent API Gateway system in both development and production environments.