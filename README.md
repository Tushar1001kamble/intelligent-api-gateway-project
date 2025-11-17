# Intelligent API Gateway with AI-Based Rate Limiting

A production-grade microservices-based API Gateway system with intelligent rate limiting, AI-powered traffic prediction, and comprehensive monitoring dashboard.

## 🏗️ Architecture Overview

This system implements a modern microservices architecture with:

- **Spring Cloud Gateway** - Centralized API gateway with routing, authentication, and rate limiting
- **Microservices** - User, Product, and Order services with independent databases
- **AI Prediction Service** - Python-based ML service for traffic forecasting and rate limit optimization
- **React TypeScript Frontend** - Real-time monitoring dashboard
- **Infrastructure** - Redis, Kafka, PostgreSQL for caching, messaging, and persistence

## 📁 Project Structure

```
├── infra/                 # Infrastructure (Docker Compose, Kafka, Redis, PostgreSQL)
├── gateway/               # Spring Cloud Gateway (Java)
├── user-service/          # User Management Service (Spring Boot)
├── product-service/       # Product Management Service (Spring Boot)
├── order-service/         # Order Processing Service (Spring Boot)
├── ai-service/           # AI Prediction Service (Python/FastAPI)
├── frontend/             # React TypeScript Dashboard
├── docs/                 # Documentation and API contracts
├── scripts/              # Load testing and monitoring scripts
└── .kiro/               # Kiro specifications and development artifacts
```

## 🚀 Quick Start

### Prerequisites

- Docker and Docker Compose
- 8GB RAM minimum
- Ports 3000, 8000, 8080-8083, 5432-5434, 6379, 9092, 2181 available

### 1. Environment Setup

```bash
# Copy environment configuration
cp .env.example .env

# Edit .env file with your configuration (especially JWT_SECRET and database passwords)
```

### 2. Deploy the System

```bash
# Option 1: Automated deployment
.\prepare-deployment.ps1    # Windows
./prepare-deployment.sh     # Linux/Mac

# Option 2: Manual deployment
cd infra
docker compose up --build -d
cd ..
```

### 3. Verify Deployment

```bash
# Run comprehensive system validation
.\validate-system.ps1       # Windows
./validate-system.sh        # Linux/Mac

# Access the dashboard
# Frontend: http://localhost:3000
# API Gateway: http://localhost:8080
```

### 4. Test AI Integration

```bash
# Test AI prediction pipeline and rate limit adaptation
.\test-ai-integration.ps1   # Windows

# Run load tests
python scripts/run_load_test_suite.py
```

## 🎯 Key Features

### Intelligent Rate Limiting
- **Adaptive Limits**: AI-powered rate limit adjustments based on traffic predictions
- **Multi-Level Protection**: Per-IP and per-user rate limiting with Redis token bucket
- **Real-Time Updates**: Dynamic rate limit changes without service restart

### AI-Powered Predictions
- **Traffic Forecasting**: LSTM and Prophet models for request volume prediction
- **Confidence Scoring**: ML confidence metrics for prediction reliability
- **Automatic Scaling**: Proactive rate limit adjustments for traffic spikes

### Comprehensive Monitoring
- **Real-Time Dashboard**: Live service health, traffic patterns, and predictions
- **Request Logging**: Detailed request tracking with filtering and analytics
- **Performance Metrics**: Response times, success rates, and system health

### Production-Ready Architecture
- **Microservices**: Independent, scalable services with proper boundaries
- **Event-Driven**: Kafka-based messaging for loose coupling
- **Caching Strategy**: Multi-level caching with intelligent invalidation
- **Health Checks**: Comprehensive monitoring and alerting

## 🛠️ Technology Stack

### Backend Services
- **Spring Cloud Gateway** - API routing, authentication, rate limiting
- **Spring Boot** - Microservices framework
- **PostgreSQL** - Primary data storage
- **Redis** - Caching and rate limiting
- **Apache Kafka** - Event streaming and messaging

### AI/ML Components
- **Python FastAPI** - AI service framework
- **TensorFlow/Keras** - LSTM neural networks
- **Prophet** - Time series forecasting
- **Pandas/NumPy** - Data processing

### Frontend
- **React 18** with TypeScript
- **TailwindCSS** - Styling framework
- **Custom Charts** - Real-time data visualization
- **Context API** - State management

### Infrastructure
- **Docker & Docker Compose** - Containerization
- **Multi-database** - Service-specific PostgreSQL instances
- **Health Checks** - Automated service monitoring

## 📚 Documentation

- [Architecture Guide](docs/architecture.md) - System design and components
- [API Contracts](docs/api-contracts.md) - REST API documentation
- [Run Instructions](docs/run_instructions.md) - Detailed setup guide
- [Deployment Checklist](DEPLOYMENT_CHECKLIST.md) - Production deployment guide
- [Troubleshooting Guide](TROUBLESHOOTING_GUIDE.md) - Common issues and solutions

## 🧪 Testing & Validation

### Automated Testing
```bash
# Run integration tests
cd gateway && ./run-integration-tests.ps1

# Frontend component tests
cd frontend && npm test

# Service-specific tests
cd user-service && mvn test
cd product-service && mvn test
cd order-service && mvn test
```

### Load Testing
```bash
# Comprehensive load test suite
python scripts/run_load_test_suite.py

# AI demonstration with traffic simulation
python scripts/ai_demonstration.py

# Performance benchmarking
python scripts/performance_benchmark.py
```

### System Validation
```bash
# Complete system health check
.\validate-system.ps1 --verbose

# AI integration testing
.\test-ai-integration.ps1 --TestDurationMinutes 10

# Monitor Redis rate limiting in real-time
python scripts/monitor_redis.py
```

## 🔧 Development

### Service Development
```bash
# Start individual services for development
cd gateway && mvn spring-boot:run
cd user-service && mvn spring-boot:run
cd product-service && mvn spring-boot:run
cd order-service && mvn spring-boot:run

# AI service development
cd ai-service && python app.py

# Frontend development
cd frontend && npm run dev
```

### Database Management
```bash
# Access service databases
docker compose exec user-db psql -U userservice -d userdb
docker compose exec product-db psql -U productservice -d productdb
docker compose exec order-db psql -U orderservice -d orderdb
```

### Monitoring & Debugging
```bash
# View service logs
docker compose logs -f gateway
docker compose logs -f ai-service

# Monitor Kafka topics
docker compose exec kafka kafka-console-consumer --bootstrap-server localhost:9092 --topic gateway.requests

# Check Redis cache
docker compose exec redis redis-cli monitor
```

## 🚀 Production Deployment

### Pre-Deployment
1. Run `.\prepare-deployment.ps1` to validate readiness
2. Update `.env` with production values
3. Review security settings and secrets
4. Ensure sufficient system resources

### Deployment Steps
1. **Infrastructure**: `docker compose up -d zookeeper kafka redis user-db product-db order-db`
2. **Services**: `docker compose up -d user-service product-service order-service ai-service`
3. **Gateway**: `docker compose up -d gateway`
4. **Frontend**: `docker compose up -d frontend`

### Post-Deployment
1. Run `.\validate-system.ps1` for health verification
2. Execute `.\test-ai-integration.ps1` for AI pipeline validation
3. Monitor logs and metrics
4. Set up alerting and monitoring

## 📊 Monitoring & Observability

### Health Endpoints
- Gateway: `http://localhost:8080/actuator/health`
- User Service: `http://localhost:8081/actuator/health`
- Product Service: `http://localhost:8082/actuator/health`
- Order Service: `http://localhost:8083/actuator/health`
- AI Service: `http://localhost:8000/health`

### Metrics & Dashboards
- Frontend Dashboard: `http://localhost:3000`
- Rate Limiting Admin: `http://localhost:8080/admin/rate-limits`
- AI Predictions: `http://localhost:8000/predictions/latest`

## 🤝 Contributing

1. Follow the microservices architecture patterns
2. Ensure all services have proper health checks
3. Add comprehensive tests for new features
4. Update documentation for API changes
5. Validate with system integration tests

## 📄 License

MIT License - see LICENSE file for details

## License

MIT