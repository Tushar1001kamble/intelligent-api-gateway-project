# Login System Setup Guide

This guide explains how to set up and use the login system for the Intelligent API Gateway Dashboard.

## 🚀 Quick Start

### Option 1: Automated Setup (Recommended)
```powershell
# Run the complete setup script
.\setup-and-start.ps1
```

### Option 2: Manual Setup
```powershell
# 1. Setup database
.\setup-user-database.ps1

# 2. Start services individually
cd user-service && .\mvnw spring-boot:run
cd gateway && .\mvnw spring-boot:run  
cd ai-service && python app.py
cd frontend && npm run dev
```

## 📋 Prerequisites

- **Java 17+** - For Spring Boot services
- **Node.js 18+** - For React frontend
- **PostgreSQL** - Database server
- **Python 3.8+** - For AI service

## 🗄️ Database Setup

The system uses PostgreSQL for user authentication. The setup script will:

1. Create a `userdb` database
2. Set up the users table with proper schema
3. Insert default admin and demo users
4. Configure proper indexes and constraints

### Default Users Created

| Username | Password | Role  | Description |
|----------|----------|-------|-------------|
| `admin`  | `admin123` | ADMIN | Full system access |
| `demo`   | `demo123`  | USER  | Limited access |

## 🎨 Frontend Features

### Enhanced Login Page
- **Modern Design**: Glass-morphism effects with gradient backgrounds
- **Smooth Animations**: Framer Motion powered transitions
- **Form Validation**: Real-time input validation
- **Password Toggle**: Show/hide password functionality
- **Demo Credentials**: Quick-fill button for testing
- **Responsive Design**: Works on all screen sizes

### Authentication Flow
1. **Login/Register Toggle**: Switch between modes seamlessly
2. **JWT Token Management**: Secure token storage and validation
3. **Protected Routes**: Automatic redirection for unauthorized access
4. **Session Persistence**: Remember login state across browser sessions

## 🔧 Configuration

### Environment Variables

Create a `.env` file in the root directory:

```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=userdb
DB_USERNAME=postgres
DB_PASSWORD=postgres

# JWT Configuration
JWT_SECRET=your-secret-key-here
JWT_EXPIRATION=86400000

# Service URLs
VITE_USER_SERVICE_URL=http://localhost:8081
VITE_GATEWAY_URL=http://localhost:8080
VITE_AI_SERVICE_URL=http://localhost:8000
```

### Service Ports

| Service | Port | URL |
|---------|------|-----|
| Frontend | 3000 | http://localhost:3000 |
| Gateway | 8080 | http://localhost:8080 |
| User Service | 8081 | http://localhost:8081 |
| AI Service | 8000 | http://localhost:8000 |

## 🔐 Security Features

### Password Security
- **BCrypt Hashing**: Industry-standard password hashing
- **Salt Rounds**: 12 rounds for optimal security/performance balance
- **Password Validation**: Minimum length and complexity requirements

### JWT Security
- **Secure Tokens**: RS256 algorithm with configurable expiration
- **Token Validation**: Server-side validation for all protected routes
- **Automatic Refresh**: Seamless token renewal

### API Security
- **CORS Configuration**: Proper cross-origin resource sharing
- **Input Validation**: Server-side validation for all inputs
- **Error Handling**: Secure error messages without information leakage

## 🧪 Testing

### Manual Testing
1. Navigate to http://localhost:3000
2. Try logging in with demo credentials
3. Test registration with new user
4. Verify protected route access

### API Testing
```bash
# Test user registration
curl -X POST http://localhost:8081/api/users/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "password123",
    "firstName": "Test",
    "lastName": "User"
  }'

# Test login
curl -X POST http://localhost:8081/api/users/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin",
    "password": "admin123"
  }'
```

## 🛠️ Troubleshooting

### Common Issues

#### Database Connection Failed
```powershell
# Check PostgreSQL status
Get-Service postgresql*

# Restart PostgreSQL
Restart-Service postgresql*
```

#### Port Already in Use
```powershell
# Find process using port
netstat -ano | findstr :8081

# Kill process by PID
taskkill /PID <process_id> /F
```

#### Frontend Build Errors
```powershell
# Clear npm cache and reinstall
cd frontend
npm cache clean --force
rm -rf node_modules package-lock.json
npm install
```

### Service Health Checks

| Service | Health Check URL |
|---------|------------------|
| User Service | http://localhost:8081/api/users/health |
| Gateway | http://localhost:8080/actuator/health |
| AI Service | http://localhost:8000/health |

## 📱 Frontend Structure

```
frontend/src/
├── components/
│   ├── auth/
│   │   └── ProtectedRoute.tsx
│   └── shared/
├── contexts/
│   └── AuthContext.tsx
├── pages/
│   └── Login.tsx
├── services/
│   └── authService.ts
└── types/
    └── index.ts
```

## 🔄 Development Workflow

1. **Start Development**: `.\setup-and-start.ps1`
2. **Make Changes**: Edit code in your preferred IDE
3. **Hot Reload**: Frontend automatically reloads on changes
4. **Test Changes**: Use browser dev tools and API testing
5. **Stop Services**: `.\stop-all.ps1`

## 📚 Additional Resources

- [Spring Boot Security Documentation](https://spring.io/guides/gs/securing-web/)
- [React Router Documentation](https://reactrouter.com/)
- [JWT.io](https://jwt.io/) - JWT token debugger
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)

## 🤝 Contributing

When contributing to the authentication system:

1. Follow the existing code style
2. Add proper error handling
3. Include input validation
4. Write tests for new features
5. Update this documentation

## 📄 License

This project is part of the Intelligent API Gateway system. See the main project LICENSE file for details.