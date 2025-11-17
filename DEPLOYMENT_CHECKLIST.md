# Deployment Checklist - Intelligent API Gateway

## Pre-Deployment Verification

### 1. Environment Setup
- [ ] Docker and Docker Compose installed
- [ ] Copy `.env.example` to `.env` and configure values
- [ ] Verify all required ports are available (3000, 8000, 8080-8083, 5432-5434, 6379, 9092, 2181)
- [ ] Ensure minimum system requirements: 8GB RAM, 4 CPU cores, 20GB disk space

### 2. Configuration Validation
- [ ] JWT_SECRET is set to a strong, unique value (minimum 32 characters)
- [ ] Database passwords are secure and unique for each service
- [ ] All service URLs are correctly configured
- [ ] Kafka topics are properly named and consistent
- [ ] Redis configuration matches service expectations

### 3. Infrastructure Services
- [ ] Zookeeper starts successfully and responds to health checks
- [ ] Kafka starts and creates required topics automatically
- [ ] Redis starts and accepts connections
- [ ] PostgreSQL instances (user-db, product-db, order-db) start with correct schemas

### 4. Application Services Startup Order
1. [ ] Infrastructure services (Zookeeper → Kafka → Redis → Databases)
2. [ ] User Service (depends on user-db)
3. [ ] Product Service (depends on product-db, kafka)
4. [ ] Order Service (depends on order-db, kafka, product-service)
5. [ ] AI Service (depends on kafka)
6. [ ] Gateway (depends on redis, kafka, all microservices)
7. [ ] Frontend (depends on gateway)

### 5. Health Check Validation
- [ ] All services respond to health check endpoints within timeout
- [ ] Database connections are established successfully
- [ ] Kafka producers and consumers are connected
- [ ] Redis connections are active

## Deployment Commands

### Quick Start (Recommended)
```bash
# From project root directory
cd infra
docker compose up --build -d

# Monitor startup logs
docker compose logs -f

# Verify all services are healthy
docker compose ps
```

### Step-by-Step Deployment
```bash
# 1. Start infrastructure services first
docker compose up -d zookeeper kafka redis user-db product-db order-db

# 2. Wait for infrastructure to be ready (30-60 seconds)
docker compose logs kafka | grep "started"

# 3. Start application services
docker compose up -d user-service product-service order-service ai-service

# 4. Start gateway (after all dependencies are ready)
docker compose up -d gateway

# 5. Start frontend
docker compose up -d frontend
```

## Post-Deployment Verification

### 1. Service Health Checks
```bash
# Check all service health endpoints
curl http://localhost:8081/actuator/health  # User Service
curl http://localhost:8082/actuator/health  # Product Service  
curl http://localhost:8083/actuator/health  # Order Service
curl http://localhost:8080/actuator/health  # Gateway
curl http://localhost:8000/health           # AI Service
curl http://localhost:3000                  # Frontend
```

### 2. API Gateway Routing
```bash
# Test gateway routing to each service
curl http://localhost:8080/api/users/health
curl http://localhost:8080/api/products/health
curl http://localhost:8080/api/orders/health
```

### 3. Authentication Flow
```bash
# Test user registration
curl -X POST http://localhost:8080/api/users/register \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","email":"test@example.com","password":"password123"}'

# Test user login
curl -X POST http://localhost:8080/api/users/login \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","password":"password123"}'
```

### 4. Rate Limiting Verification
```bash
# Test rate limiting (should return 429 after limits exceeded)
for i in {1..70}; do curl -s -o /dev/null -w "%{http_code}\n" http://localhost:8080/api/products; done
```

### 5. Caching Verification
```bash
# First request (cache miss)
time curl http://localhost:8080/api/products

# Second request (cache hit - should be faster)
time curl http://localhost:8080/api/products
```

### 6. AI Prediction Pipeline
```bash
# Check AI service predictions endpoint
curl http://localhost:8000/predictions/latest

# Verify Kafka topics exist
docker compose exec kafka kafka-topics --bootstrap-server localhost:9092 --list
```

### 7. Frontend Integration
- [ ] Navigate to http://localhost:3000
- [ ] Verify all dashboard pages load (Overview, Rate Limiting, Traffic, Logs, Service Health)
- [ ] Check real-time updates are working
- [ ] Test user authentication through UI

## Troubleshooting Common Issues

### Service Won't Start
1. Check Docker logs: `docker compose logs [service-name]`
2. Verify environment variables in `.env` file
3. Ensure required ports are not in use: `netstat -tulpn | grep [port]`
4. Check disk space: `df -h`

### Database Connection Issues
1. Verify PostgreSQL containers are running: `docker compose ps`
2. Check database credentials in `.env` file
3. Test database connectivity: `docker compose exec user-db psql -U userservice -d userdb -c "SELECT 1;"`

### Kafka Connection Issues
1. Verify Kafka is running: `docker compose logs kafka`
2. Check topic creation: `docker compose exec kafka kafka-topics --bootstrap-server localhost:9092 --list`
3. Test producer/consumer: Use scripts in `/infra/test-kafka-topics.sh`

### Redis Connection Issues
1. Test Redis connectivity: `docker compose exec redis redis-cli ping`
2. Check Redis logs: `docker compose logs redis`
3. Verify Redis configuration in services

### Gateway Routing Issues
1. Check gateway logs: `docker compose logs gateway`
2. Verify service discovery: Ensure all services are registered
3. Test direct service endpoints before gateway routing

### AI Service Issues
1. Check Python dependencies: `docker compose logs ai-service`
2. Verify Kafka consumer is connected
3. Test model training with sample data

## Performance Optimization

### Production Recommendations
- [ ] Increase JVM heap size for Spring services: `-Xmx1g -Xms512m`
- [ ] Configure database connection pooling (10-20 connections per service)
- [ ] Set appropriate cache TTL values based on data update frequency
- [ ] Enable compression for HTTP responses
- [ ] Configure log rotation and retention policies

### Monitoring Setup
- [ ] Configure application metrics collection
- [ ] Set up log aggregation (ELK stack or similar)
- [ ] Implement distributed tracing (Jaeger/Zipkin)
- [ ] Set up alerting for critical service failures

## Security Checklist

### Production Security
- [ ] Change all default passwords and secrets
- [ ] Use strong JWT secrets (minimum 256-bit)
- [ ] Enable HTTPS/TLS for all external communications
- [ ] Configure firewall rules to restrict access
- [ ] Implement proper network segmentation
- [ ] Regular security updates for base images
- [ ] Enable audit logging for all services

### Access Control
- [ ] Configure proper user roles and permissions
- [ ] Implement API rate limiting per user/IP
- [ ] Set up proper CORS policies
- [ ] Enable request/response validation

## Rollback Procedures

### Quick Rollback
```bash
# Stop all services
docker compose down

# Remove containers and volumes (if needed)
docker compose down -v

# Deploy previous version
git checkout [previous-tag]
docker compose up --build -d
```

### Partial Rollback
```bash
# Rollback specific service
docker compose stop [service-name]
docker compose rm [service-name]
docker compose up -d [service-name]
```

## Success Criteria

Deployment is considered successful when:
- [ ] All services start within 5 minutes
- [ ] All health checks return 200 OK
- [ ] Frontend loads and displays real-time data
- [ ] User registration and login work end-to-end
- [ ] Product CRUD operations work through gateway
- [ ] Order creation workflow completes successfully
- [ ] Rate limiting enforces configured limits
- [ ] AI predictions are generated and consumed
- [ ] Cache invalidation works correctly
- [ ] All integration tests pass