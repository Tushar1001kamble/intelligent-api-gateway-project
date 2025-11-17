# Dual-Sided Intelligent API Gateway System

This project implements a comprehensive dual-sided system consisting of:

1. **Admin Side**: API Gateway Dashboard for monitoring and analytics
2. **User Side**: Ecommerce platform that generates real-world API traffic

## 🏗️ System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    DUAL-SIDED SYSTEM                           │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  👨‍💼 ADMIN SIDE (Port 3000)          🛒 USER SIDE (Port 3001)    │
│  ┌─────────────────────────┐        ┌─────────────────────────┐ │
│  │   API Gateway Dashboard │        │   Ecommerce Platform    │ │
│  │                         │        │                         │ │
│  │ • Real-time Monitoring  │        │ • Product Catalog       │ │
│  │ • Traffic Analytics     │        │ • Shopping Cart         │ │
│  │ • Rate Limiting Control │        │ • Order Management      │ │
│  │ • Service Health        │        │ • User Authentication   │ │
│  │ • AI Predictions        │        │ • Checkout Process      │ │
│  │ • Request Logs          │        │ • User Registration     │ │
│  └─────────────────────────┘        └─────────────────────────┘ │
│              │                                    │             │
│              └────────────────┬───────────────────┘             │
│                               │                                 │
├─────────────────────────────────────────────────────────────────┤
│                    BACKEND SERVICES                             │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  🌐 API Gateway (8080)     👤 User Service (8081)              │
│  🛍️  Product Service (8082) 📦 Order Service (8083)            │
│  🤖 AI Service (8000)      🗄️  PostgreSQL Database             │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## 🚀 Quick Start

### Option 1: Complete Setup (Recommended)
```powershell
# Clone and setup the entire dual-sided system
.\start-dual-system.ps1
```

### Option 2: Manual Setup
```powershell
# 1. Setup database
.\setup-user-database.ps1

# 2. Install dependencies
cd frontend && npm install && cd ..
cd user-frontend && npm install && cd ..

# 3. Start backend services
cd user-service && .\mvnw spring-boot:run &
cd product-service && .\mvnw spring-boot:run &
cd order-service && .\mvnw spring-boot:run &
cd gateway && .\mvnw spring-boot:run &
cd ai-service && python app.py &

# 4. Start frontend applications
cd frontend && npm run dev &        # Admin Dashboard
cd user-frontend && npm run dev &   # User Ecommerce
```

## 📱 Applications

### 🔧 Admin Dashboard (Port 3000)
**Purpose**: Monitor and manage the API Gateway system

**Features**:
- **Real-time Monitoring**: Live traffic, response times, error rates
- **Service Health**: Monitor all microservices status
- **Traffic Analytics**: Visualize API usage patterns and trends
- **Rate Limiting**: Configure and monitor rate limits
- **AI Predictions**: ML-powered traffic forecasting
- **Request Logs**: Detailed API request/response logging
- **User Management**: Admin user authentication and authorization

**Access**: http://localhost:3000
**Login**: admin@apigateway.com / admin123

### 🛒 User Ecommerce Platform (Port 3001)
**Purpose**: Generate realistic API traffic through user interactions

**Features**:
- **Product Catalog**: Browse and search products
- **Shopping Cart**: Add/remove items, quantity management
- **User Authentication**: Register, login, profile management
- **Checkout Process**: Complete order placement workflow
- **Order Management**: View order history and status
- **Responsive Design**: Mobile-friendly interface

**Access**: http://localhost:3001
**Registration**: Create new account or use demo credentials

## 🔄 Data Flow

### How User Actions Generate Admin Data

1. **User Browses Products** → Product Service API calls → Admin sees traffic metrics
2. **User Adds to Cart** → Cart state management → Real-time user activity tracking
3. **User Places Order** → Order Service + Product Service calls → Order analytics
4. **User Registers/Logs In** → User Service authentication → User growth metrics
5. **API Rate Limiting** → Gateway enforces limits → Rate limit effectiveness data
6. **Service Health Checks** → Background monitoring → Service uptime metrics

### Real-World Simulation

The ecommerce platform simulates real-world scenarios:
- **Peak Traffic**: Multiple users shopping simultaneously
- **API Dependencies**: Services calling other services
- **Error Handling**: Network failures, service outages
- **Rate Limiting**: Protecting services from overload
- **Caching**: Optimizing frequently accessed data
- **Authentication**: Secure user sessions and API access

## 🛠️ Backend Services

### User Service (Port 8081)
- **Database**: PostgreSQL (userdb)
- **Features**: JWT authentication, user management, role-based access
- **API**: `/api/users/*`

### Product Service (Port 8082)
- **Database**: PostgreSQL (productdb)
- **Features**: Product CRUD, categories, stock management
- **API**: `/api/products/*`, `/api/categories/*`

### Order Service (Port 8083)
- **Database**: PostgreSQL (orderdb)
- **Features**: Order processing, inventory validation, order history
- **API**: `/api/orders/*`

### API Gateway (Port 8080)
- **Features**: Request routing, rate limiting, authentication, logging
- **Monitoring**: All API calls flow through here for analytics

### AI Service (Port 8000)
- **Technology**: Python FastAPI
- **Features**: Traffic prediction, anomaly detection, rate limit optimization
- **Models**: LSTM for time series, Prophet for forecasting

## 📊 Monitoring & Analytics

### What the Admin Dashboard Shows

1. **Real-Time Metrics**:
   - Requests per second
   - Average response time
   - Error rate percentage
   - Active users count

2. **Service Health**:
   - Service uptime/downtime
   - Response time trends
   - Error rate by service
   - Database connection status

3. **Traffic Analytics**:
   - API endpoint usage
   - Geographic user distribution
   - Peak usage times
   - User behavior patterns

4. **Rate Limiting**:
   - Current rate limit settings
   - Rate limit violations
   - Top rate-limited users
   - Effectiveness metrics

5. **AI Predictions**:
   - Traffic forecasting
   - Anomaly detection
   - Capacity planning recommendations
   - Performance optimization suggestions

## 🔐 Security Features

### Authentication & Authorization
- **JWT Tokens**: Secure stateless authentication
- **Role-Based Access**: Admin vs User permissions
- **Password Hashing**: BCrypt with salt rounds
- **Session Management**: Secure token storage and validation

### API Security
- **Rate Limiting**: Prevent API abuse and DDoS
- **CORS Configuration**: Secure cross-origin requests
- **Input Validation**: Comprehensive request validation
- **Error Handling**: Secure error messages without information leakage

## 🧪 Testing the System

### Simulate Real Traffic
1. **Register Multiple Users**: Create several user accounts
2. **Browse Products**: Search, filter, view product details
3. **Shopping Behavior**: Add items to cart, modify quantities
4. **Complete Orders**: Go through full checkout process
5. **Monitor Admin Dashboard**: Watch real-time metrics update

### Load Testing
```powershell
# Generate artificial load for testing
cd scripts
python load_test.py --users 50 --duration 300
```

### API Testing
```powershell
# Test individual services
.\test-login.ps1
cd gateway && python test-ai-integration.py
```

## 📈 Business Value

### For API Gateway Monitoring
- **Proactive Issue Detection**: Identify problems before users complain
- **Performance Optimization**: Data-driven performance improvements
- **Capacity Planning**: Predict and plan for traffic growth
- **Cost Management**: Optimize resource usage and API costs
- **SLA Compliance**: Monitor and maintain service level agreements

### For Ecommerce Operations
- **User Experience**: Fast, reliable shopping experience
- **Business Intelligence**: Customer behavior analytics
- **Inventory Management**: Real-time stock tracking
- **Order Processing**: Efficient order fulfillment workflow
- **Customer Support**: Order tracking and support tools

## 🔧 Configuration

### Environment Variables
```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=postgres

# Service URLs
VITE_USER_SERVICE_URL=http://localhost:8081
VITE_PRODUCT_SERVICE_URL=http://localhost:8082
VITE_ORDER_SERVICE_URL=http://localhost:8083
VITE_GATEWAY_URL=http://localhost:8080

# JWT Configuration
JWT_SECRET=your-secret-key
JWT_EXPIRATION=86400000
```

### Service Ports
| Service | Port | Purpose |
|---------|------|---------|
| Admin Dashboard | 3000 | API Gateway monitoring interface |
| User Ecommerce | 3001 | Customer-facing shopping platform |
| API Gateway | 8080 | Central API routing and monitoring |
| User Service | 8081 | Authentication and user management |
| Product Service | 8082 | Product catalog and inventory |
| Order Service | 8083 | Order processing and management |
| AI Service | 8000 | Machine learning and predictions |

## 🚨 Troubleshooting

### Common Issues

#### Services Won't Start
```powershell
# Check if ports are in use
netstat -ano | findstr :8080
netstat -ano | findstr :3000

# Kill processes if needed
taskkill /PID <process_id> /F
```

#### Database Connection Issues
```powershell
# Check PostgreSQL status
Get-Service postgresql*

# Restart PostgreSQL
Restart-Service postgresql*

# Verify database exists
psql -U postgres -l
```

#### Frontend Build Errors
```powershell
# Clear cache and reinstall
cd frontend
npm cache clean --force
rm -rf node_modules package-lock.json
npm install

cd ../user-frontend
npm cache clean --force
rm -rf node_modules package-lock.json
npm install
```

### Health Check URLs
| Service | Health Check URL |
|---------|------------------|
| User Service | http://localhost:8081/api/users/health |
| Product Service | http://localhost:8082/actuator/health |
| Order Service | http://localhost:8083/actuator/health |
| Gateway | http://localhost:8080/actuator/health |
| AI Service | http://localhost:8000/health |
| Admin Dashboard | http://localhost:3000 |
| User Ecommerce | http://localhost:3001 |

## 📚 Development Guide

### Adding New Features

#### Admin Dashboard
1. Create new components in `frontend/src/components/`
2. Add new pages in `frontend/src/pages/`
3. Update routing in `frontend/src/App.tsx`
4. Add API services in `frontend/src/services/`

#### User Ecommerce
1. Create new components in `user-frontend/src/components/`
2. Add new pages in `user-frontend/src/pages/`
3. Update routing in `user-frontend/src/App.tsx`
4. Add API services in `user-frontend/src/services/`

#### Backend Services
1. Add new endpoints in respective service controllers
2. Update service layer business logic
3. Add database migrations if needed
4. Update API documentation

### Code Structure
```
├── frontend/                 # Admin Dashboard (React)
├── user-frontend/           # User Ecommerce (React)
├── gateway/                 # API Gateway (Spring Boot)
├── user-service/           # User Management (Spring Boot)
├── product-service/        # Product Catalog (Spring Boot)
├── order-service/          # Order Processing (Spring Boot)
├── ai-service/             # AI/ML Service (Python FastAPI)
└── docs/                   # Documentation
```

## 🤝 Contributing

1. **Fork the repository**
2. **Create feature branch**: `git checkout -b feature/amazing-feature`
3. **Commit changes**: `git commit -m 'Add amazing feature'`
4. **Push to branch**: `git push origin feature/amazing-feature`
5. **Open Pull Request**

### Development Guidelines
- Follow existing code style and patterns
- Add comprehensive error handling
- Include input validation for all endpoints
- Write tests for new features
- Update documentation for API changes

## 📄 License

This project is part of the Intelligent API Gateway system. See the main project LICENSE file for details.

---

**🎯 Goal**: Demonstrate a complete, production-ready API Gateway monitoring system with real user traffic generation through an integrated ecommerce platform.