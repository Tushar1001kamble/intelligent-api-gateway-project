# Intelligent API Gateway - Non-Docker Setup

This guide explains how to run the Intelligent API Gateway system without Docker, using local installations of all dependencies.

## 🚀 Quick Start

### Prerequisites
- **Python 3.8+** with pip
- **Node.js 16+** with npm
- **Java 8+** (for Spring Boot services)
- **Git**

### Automated Setup
Run the automated setup script:
```powershell
# Install all dependencies automatically
.\setup-dependencies.ps1

# Or use npm script
npm run setup
```

### Manual Setup

#### 1. Install Python Dependencies
```bash
pip install fastapi uvicorn[standard] pydantic python-multipart kafka-python numpy pandas scikit-learn joblib tensorflow prophet
```

#### 2. Install Frontend Dependencies
```bash
cd frontend
npm install
cd ..
```

#### 3. Install Root Dependencies
```bash
npm install
```

## 🏃‍♂️ Running the System

### Option 1: Quick Start (AI Service + Frontend)
```bash
# Start both AI service and frontend
npm run dev

# Or use the batch file
run-system-no-docker.bat
```

### Option 2: Individual Services
```bash
# AI Service only
npm run dev:ai-service
# Or: python ai-service/app.py

# Frontend only  
npm run dev:frontend
# Or: cd frontend && npm run dev
```

### Option 3: Full System (with Spring Boot)
For the complete microservices system:

1. **Start Infrastructure** (choose one):
   ```bash
   # Option A: Docker Compose for infrastructure only
   docker-compose -f infra/docker-compose.yml up -d
   
   # Option B: Install Redis, Kafka, PostgreSQL locally
   ```

2. **Start Spring Boot Services**:
   ```bash
   # Gateway Service
   cd gateway && ./mvnw spring-boot:run
   
   # User Service  
   cd user-service && ./mvnw spring-boot:run
   
   # Product Service
   cd product-service && ./mvnw spring-boot:run
   
   # Order Service
   cd order-service && ./mvnw spring-boot:run
   ```

3. **Start AI Service and Frontend**:
   ```bash
   npm run dev
   ```

## 🧪 Testing

### Test ML Models
```bash
# Quick test
npm run test:ai-models

# Full test suite
npm run test:ai-full

# Test imports only
npm run test:ai-imports
```

### Test Individual Components
```bash
# Test LSTM and Prophet models
python ai-service/scripts/quick_test.py

# Test all ML functionality
python ai-service/scripts/test_models.py
```

## 🌐 Service URLs

| Service | URL | Description |
|---------|-----|-------------|
| AI Service | http://localhost:8000 | ML prediction service |
| Frontend | http://localhost:3000 | React dashboard |
| Gateway | http://localhost:8080 | API Gateway (if running) |
| User Service | http://localhost:8081 | User management |
| Product Service | http://localhost:8082 | Product management |
| Order Service | http://localhost:8083 | Order management |

## 📊 AI Service Endpoints

### Health Check
```bash
GET http://localhost:8000/health
```

### Latest Predictions
```bash
GET http://localhost:8000/predictions/latest
```

### Model Status
```bash
GET http://localhost:8000/models/status
```

### Train Models
```bash
POST http://localhost:8000/models/train/{service}
POST http://localhost:8000/predictions/retrain
```

### Service Metrics
```bash
GET http://localhost:8000/metrics
```

## 🤖 Machine Learning Features

### LSTM Model
- **Framework**: TensorFlow/Keras
- **Purpose**: Time series traffic prediction
- **Features**: RPS, latency, error rate
- **Architecture**: 3-layer LSTM with dropout
- **Training**: Automatic with synthetic data fallback

### Prophet Model  
- **Framework**: Facebook Prophet
- **Purpose**: Seasonal traffic forecasting
- **Features**: Daily/weekly patterns, business hours
- **Training**: Automatic with trend detection
- **Output**: Predictions with confidence intervals

### Ensemble Predictions
- **Combination**: Weighted average of LSTM + Prophet
- **Confidence**: Based on individual model performance
- **Fallback**: Simple trend-based prediction if models unavailable
- **Rate Limiting**: Automatic adjustment based on predictions

## 🔧 Configuration

### Environment Variables
Create `.env` files in respective directories:

#### AI Service (.env)
```env
KAFKA_BOOTSTRAP_SERVERS=localhost:9092
GATEWAY_REQUESTS_TOPIC=gateway.requests
GATEWAY_PREDICTIONS_TOPIC=gateway.predictions
```

#### Frontend (.env)
```env
VITE_API_BASE_URL=http://localhost:8080
VITE_AI_SERVICE_URL=http://localhost:8000
```

### Model Configuration
Models are automatically saved to `ai-service/model/saved_models/` and loaded on startup.

## 🛠️ Development

### Project Structure
```
├── ai-service/           # Python ML service
│   ├── model/           # ML models (LSTM, Prophet)
│   ├── scripts/         # Test scripts
│   └── app.py          # FastAPI application
├── frontend/            # React TypeScript dashboard
├── gateway/            # Spring Cloud Gateway
├── user-service/       # User management service
├── product-service/    # Product management service
├── order-service/      # Order management service
└── infra/             # Infrastructure (Docker Compose)
```

### Adding New ML Models
1. Create model class in `ai-service/model/`
2. Implement training and prediction methods
3. Add to `training_pipeline.py`
4. Update ensemble logic

### Frontend Development
```bash
cd frontend
npm run dev    # Development server with hot reload
npm run build  # Production build
```

## 🐛 Troubleshooting

### Common Issues

#### TensorFlow Installation
```bash
# If TensorFlow fails to install
pip install --upgrade pip setuptools wheel
pip install tensorflow==2.15.0
```

#### Prophet Installation
```bash
# If Prophet fails to install
pip install prophet==1.1.4
# Or try: conda install -c conda-forge prophet
```

#### Maven Wrapper Issues
```bash
# Make mvnw executable (Linux/Mac)
chmod +x gateway/mvnw

# Windows: Use mvnw.cmd if available
gateway\mvnw.cmd spring-boot:run
```

#### Port Conflicts
- AI Service: Change port in `ai-service/app.py` (default: 8000)
- Frontend: Change port in `frontend/vite.config.js` (default: 3000)
- Spring Services: Change in `application.yml` files

### Logs and Debugging
```bash
# AI Service logs
python ai-service/app.py  # See console output

# Frontend logs  
cd frontend && npm run dev  # See browser console

# Spring Boot logs
# Check console output when running mvnw spring-boot:run
```

## 📈 Performance

### System Requirements
- **RAM**: 4GB minimum, 8GB recommended
- **CPU**: 2+ cores recommended for ML training
- **Storage**: 2GB for dependencies and models
- **Network**: Required for Kafka/Redis if using external instances

### Optimization Tips
- Use synthetic data for faster ML model training during development
- Reduce LSTM epochs for faster training (set in model configuration)
- Use Redis for caching to improve response times
- Monitor memory usage during ML model training

## 🔒 Security Notes

### Development Mode
- All services run without authentication in development
- CORS is enabled for frontend development
- Use environment variables for sensitive configuration

### Production Considerations
- Enable JWT authentication in Gateway
- Use HTTPS for all external communications
- Secure Redis and Kafka instances
- Review and update dependency versions regularly

## 📚 Additional Resources

- [TensorFlow Documentation](https://tensorflow.org/guide)
- [Prophet Documentation](https://facebook.github.io/prophet/)
- [Spring Boot Documentation](https://spring.io/projects/spring-boot)
- [React Documentation](https://react.dev/)
- [FastAPI Documentation](https://fastapi.tiangolo.com/)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make changes and test thoroughly
4. Run all tests: `npm test`
5. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details.