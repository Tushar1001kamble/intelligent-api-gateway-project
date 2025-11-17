# Troubleshooting Guide - Intelligent API Gateway

## Common Issues and Solutions

### 1. Services Not Starting

#### Symptom: Docker containers exit immediately or fail to start
**Possible Causes:**
- Port conflicts
- Missing environment variables
- Insufficient system resources
- Docker daemon issues

**Solutions:**
```bash
# Check port usage
netstat -tulpn | grep -E "(3000|8000|8080|8081|8082|8083|5432|5433|5434|6379|9092|2181)"

# Check Docker daemon
docker info

# Check system resources
docker system df
free -h

# View detailed error logs
docker compose logs [service-name]

# Check environment variables
docker compose config
```

#### Symptom: "Connection refused" errors between services
**Possible Causes:**
- Services starting in wrong order
- Network connectivity issues
- Health check failures

**Solutions:**
```bash
# Start services in correct order
docker compose up -d zookeeper kafka redis user-db product-db order-db
sleep 30
docker compose up -d user-service product-service order-service ai-service
sleep 30
docker compose up -d gateway frontend

# Check network connectivity
docker compose exec gateway ping user-service
docker compose exec gateway ping product-service
docker compose exec gateway ping order-service

# Verify service health
curl http://localhost:8081/actuator/health
curl http://localhost:8082/actuator/health
curl http://localhost:8083/actuator/health
```

### 2. Database Connection Issues

#### Symptom: "Connection to database failed" or "Authentication failed"
**Possible Causes:**
- Incorrect database credentials
- Database not ready
- Network connectivity issues

**Solutions:**
```bash
# Check database container status
docker compose ps | grep -E "(user-db|product-db|order-db)"

# Test database connectivity
docker compose exec user-db psql -U userservice -d userdb -c "SELECT version();"
docker compose exec product-db psql -U productservice -d productdb -c "SELECT version();"
docker compose exec order-db psql -U orderservice -d orderdb -c "SELECT version();"

# Check database logs
docker compose logs user-db
docker compose logs product-db
docker compose logs order-db

# Verify environment variables
echo $USER_DB_PASSWORD
echo $PRODUCT_DB_PASSWORD
echo $ORDER_DB_PASSWORD
```

#### Symptom: "Table doesn't exist" errors
**Possible Causes:**
- Database schema not created
- Migration scripts not run
- Wrong database selected

**Solutions:**
```bash
# Check if tables exist
docker compose exec user-db psql -U userservice -d userdb -c "\dt"
docker compose exec product-db psql -U productservice -d productdb -c "\dt"
docker compose exec order-db psql -U orderservice -d orderdb -c "\dt"

# Restart services to trigger schema creation
docker compose restart user-service product-service order-service
```

### 3. Kafka Connection Issues

#### Symptom: "Failed to connect to Kafka" or "Topic not found"
**Possible Causes:**
- Kafka not ready
- Topics not created
- Wrong bootstrap servers configuration

**Solutions:**
```bash
# Check Kafka status
docker compose logs kafka | grep "started"

# List existing topics
docker compose exec kafka kafka-topics --bootstrap-server localhost:9092 --list

# Create missing topics manually
docker compose exec kafka kafka-topics --bootstrap-server localhost:9092 --create --topic gateway.requests --partitions 3 --replication-factor 1
docker compose exec kafka kafka-topics --bootstrap-server localhost:9092 --create --topic gateway.predictions --partitions 3 --replication-factor 1
docker compose exec kafka kafka-topics --bootstrap-server localhost:9092 --create --topic product.cache.invalidation --partitions 3 --replication-factor 1
docker compose exec kafka kafka-topics --bootstrap-server localhost:9092 --create --topic order.events --partitions 3 --replication-factor 1

# Test producer/consumer
docker compose exec kafka kafka-console-producer --bootstrap-server localhost:9092 --topic gateway.requests
docker compose exec kafka kafka-console-consumer --bootstrap-server localhost:9092 --topic gateway.requests --from-beginning
```

#### Symptom: Messages not being consumed
**Possible Causes:**
- Consumer group issues
- Serialization problems
- Consumer not running

**Solutions:**
```bash
# Check consumer groups
docker compose exec kafka kafka-consumer-groups --bootstrap-server localhost:9092 --list
docker compose exec kafka kafka-consumer-groups --bootstrap-server localhost:9092 --describe --group ai-service-group

# Check service logs for consumer errors
docker compose logs ai-service | grep -i kafka
docker compose logs gateway | grep -i kafka

# Reset consumer group (if needed)
docker compose exec kafka kafka-consumer-groups --bootstrap-server localhost:9092 --group ai-service-group --reset-offsets --to-earliest --topic gateway.requests --execute
```

### 4. Redis Connection Issues

#### Symptom: "Connection to Redis failed" or "Redis timeout"
**Possible Causes:**
- Redis not running
- Network connectivity issues
- Redis configuration problems

**Solutions:**
```bash
# Check Redis status
docker compose ps redis
docker compose logs redis

# Test Redis connectivity
docker compose exec redis redis-cli ping
docker compose exec redis redis-cli info

# Test from gateway service
docker compose exec gateway redis-cli -h redis ping

# Check Redis memory usage
docker compose exec redis redis-cli info memory

# Clear Redis cache (if needed)
docker compose exec redis redis-cli flushall
```

### 5. Gateway Routing Issues

#### Symptom: 404 errors when accessing API endpoints through gateway
**Possible Causes:**
- Incorrect routing configuration
- Services not registered
- Load balancer issues

**Solutions:**
```bash
# Check gateway logs
docker compose logs gateway | grep -E "(routing|404|error)"

# Test direct service access (bypass gateway)
curl http://localhost:8081/actuator/health  # User service direct
curl http://localhost:8082/actuator/health  # Product service direct
curl http://localhost:8083/actuator/health  # Order service direct

# Test gateway routing
curl http://localhost:8080/api/users/health
curl http://localhost:8080/api/products/health
curl http://localhost:8080/api/orders/health

# Check service discovery
docker compose exec gateway nslookup user-service
docker compose exec gateway nslookup product-service
docker compose exec gateway nslookup order-service
```

#### Symptom: 401 Unauthorized errors
**Possible Causes:**
- JWT token issues
- Authentication service problems
- Token validation failures

**Solutions:**
```bash
# Test user registration and login
curl -X POST http://localhost:8080/api/users/register \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","email":"test@example.com","password":"password123"}'

# Get JWT token
TOKEN=$(curl -X POST http://localhost:8080/api/users/login \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","password":"password123"}' | jq -r '.token')

# Test authenticated request
curl -H "Authorization: Bearer $TOKEN" http://localhost:8080/api/users/profile

# Check JWT secret configuration
docker compose exec gateway env | grep JWT_SECRET
docker compose exec user-service env | grep JWT_SECRET
```

### 6. Rate Limiting Issues

#### Symptom: Rate limiting not working or incorrect limits
**Possible Causes:**
- Redis connection issues
- Incorrect rate limit configuration
- Token bucket algorithm problems

**Solutions:**
```bash
# Check Redis for rate limit keys
docker compose exec redis redis-cli keys "rate:*"
docker compose exec redis redis-cli get "rate:ip:127.0.0.1"

# Test rate limiting
for i in {1..70}; do 
  curl -s -o /dev/null -w "%{http_code} " http://localhost:8080/api/products
done

# Check rate limit configuration
curl http://localhost:8080/admin/rate-limits

# Update rate limits (admin endpoint)
curl -X POST http://localhost:8080/admin/rate-limits \
  -H "Content-Type: application/json" \
  -d '{"ipLimitPerMinute":100,"userLimitPerMinute":200}'
```

### 7. AI Service Issues

#### Symptom: AI predictions not generated or consumed
**Possible Causes:**
- Python dependencies missing
- Model training failures
- Kafka consumer issues

**Solutions:**
```bash
# Check AI service logs
docker compose logs ai-service

# Test AI service health
curl http://localhost:8000/health
curl http://localhost:8000/predictions/latest

# Check Python dependencies
docker compose exec ai-service pip list

# Test model training manually
docker compose exec ai-service python -c "
from model.lstm_predictor import LSTMPredictor
predictor = LSTMPredictor()
print('LSTM model loaded successfully')
"

# Check Kafka consumer in AI service
docker compose logs ai-service | grep -i "kafka\|consumer"
```

#### Symptom: Model training failures
**Possible Causes:**
- Insufficient data
- Memory issues
- TensorFlow/scikit-learn problems

**Solutions:**
```bash
# Check available memory
docker compose exec ai-service free -h

# Test with synthetic data
docker compose exec ai-service python scripts/test_models.py

# Check TensorFlow installation
docker compose exec ai-service python -c "import tensorflow as tf; print(tf.__version__)"

# Generate sample data for training
docker compose exec ai-service python scripts/generate_sample_data.py
```

### 8. Frontend Issues

#### Symptom: Frontend not loading or showing errors
**Possible Causes:**
- Build failures
- API connection issues
- Environment variable problems

**Solutions:**
```bash
# Check frontend logs
docker compose logs frontend

# Test frontend health
curl http://localhost:3000

# Check API connectivity from frontend
docker compose exec frontend curl http://gateway:8080/actuator/health

# Verify environment variables
docker compose exec frontend env | grep REACT_APP

# Rebuild frontend
docker compose build frontend
docker compose up -d frontend
```

#### Symptom: Real-time updates not working
**Possible Causes:**
- WebSocket connection issues
- Polling configuration problems
- CORS issues

**Solutions:**
```bash
# Check browser console for errors
# Open http://localhost:3000 and check developer tools

# Test API endpoints directly
curl http://localhost:8080/api/health/services
curl http://localhost:8080/api/metrics/traffic

# Check CORS configuration in gateway
docker compose logs gateway | grep -i cors
```

### 9. Performance Issues

#### Symptom: Slow response times or high resource usage
**Possible Causes:**
- Insufficient resources
- Database query performance
- Cache misses
- Memory leaks

**Solutions:**
```bash
# Check system resources
docker stats

# Check database performance
docker compose exec user-db psql -U userservice -d userdb -c "
SELECT query, calls, total_time, mean_time 
FROM pg_stat_statements 
ORDER BY total_time DESC LIMIT 10;"

# Check cache hit rates
docker compose exec redis redis-cli info stats | grep -E "(hits|misses)"

# Monitor JVM memory usage
docker compose exec gateway jstat -gc 1

# Check for memory leaks
docker compose exec gateway jmap -histo 1 | head -20
```

### 10. Data Consistency Issues

#### Symptom: Cache and database out of sync
**Possible Causes:**
- Cache invalidation not working
- Event publishing failures
- Race conditions

**Solutions:**
```bash
# Check cache invalidation events
docker compose logs product-service | grep -i "cache\|invalidation"
docker compose logs gateway | grep -i "cache\|invalidation"

# Manually clear cache
docker compose exec redis redis-cli flushall

# Test cache invalidation flow
# 1. Get product (should cache)
curl http://localhost:8080/api/products/1

# 2. Update product (should invalidate cache)
curl -X PUT http://localhost:8080/api/products/1 \
  -H "Content-Type: application/json" \
  -d '{"name":"Updated Product","price":99.99}'

# 3. Get product again (should fetch fresh data)
curl http://localhost:8080/api/products/1
```

## Diagnostic Commands

### System Health Check Script
```bash
#!/bin/bash
echo "=== System Health Check ==="

echo "1. Docker Status:"
docker info | grep -E "(Server Version|Storage Driver|Kernel Version)"

echo "2. Container Status:"
docker compose ps

echo "3. Service Health Endpoints:"
services=("8081" "8082" "8083" "8080" "8000")
for port in "${services[@]}"; do
  echo -n "Port $port: "
  curl -s -o /dev/null -w "%{http_code}" http://localhost:$port/actuator/health || echo "FAILED"
done

echo "4. Database Connectivity:"
docker compose exec user-db psql -U userservice -d userdb -c "SELECT 1;" > /dev/null && echo "User DB: OK" || echo "User DB: FAILED"
docker compose exec product-db psql -U productservice -d productdb -c "SELECT 1;" > /dev/null && echo "Product DB: OK" || echo "Product DB: FAILED"
docker compose exec order-db psql -U orderservice -d orderdb -c "SELECT 1;" > /dev/null && echo "Order DB: OK" || echo "Order DB: FAILED"

echo "5. Redis Connectivity:"
docker compose exec redis redis-cli ping > /dev/null && echo "Redis: OK" || echo "Redis: FAILED"

echo "6. Kafka Topics:"
docker compose exec kafka kafka-topics --bootstrap-server localhost:9092 --list

echo "=== Health Check Complete ==="
```

### Log Collection Script
```bash
#!/bin/bash
echo "Collecting logs for troubleshooting..."
mkdir -p troubleshooting-logs/$(date +%Y%m%d_%H%M%S)
cd troubleshooting-logs/$(date +%Y%m%d_%H%M%S)

# Collect container logs
docker compose logs gateway > gateway.log
docker compose logs user-service > user-service.log
docker compose logs product-service > product-service.log
docker compose logs order-service > order-service.log
docker compose logs ai-service > ai-service.log
docker compose logs frontend > frontend.log
docker compose logs kafka > kafka.log
docker compose logs redis > redis.log

# Collect system info
docker compose ps > container-status.txt
docker compose config > docker-compose-config.yml
docker system df > docker-disk-usage.txt

echo "Logs collected in: $(pwd)"
```

## Getting Help

### Log Analysis
1. Always check service logs first: `docker compose logs [service-name]`
2. Look for ERROR or WARN level messages
3. Check for stack traces and exception details
4. Verify configuration values in logs

### Community Resources
- GitHub Issues: Report bugs and get help
- Documentation: Check `/docs` directory for detailed guides
- Stack Overflow: Search for similar issues

### Professional Support
For production deployments, consider:
- Infrastructure monitoring (Prometheus, Grafana)
- Log aggregation (ELK Stack, Splunk)
- Application performance monitoring (New Relic, DataDog)
- Professional consulting services