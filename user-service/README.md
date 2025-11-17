# User Service

The User Service is a Spring Boot microservice that handles user authentication and management for the Intelligent API Gateway system.

## Features

- User registration with password hashing (BCrypt)
- User login with JWT token issuance
- JWT token validation for the API Gateway
- User profile management
- Role-based access control (USER, ADMIN)
- Health check endpoint for monitoring

## API Endpoints

### Authentication Endpoints

- `POST /api/users/register` - Register a new user
- `POST /api/users/login` - Login and get JWT token
- `POST /api/users/validate-token` - Validate JWT token (used by Gateway)

### User Management Endpoints

- `GET /api/users/profile/{userId}` - Get user profile by ID
- `GET /api/users/profile?username={username}` - Get user profile by username

### Health Check

- `GET /actuator/health` - Service health status
- `GET /api/users/health` - Simple health check

## Configuration

The service uses the following environment variables:

- `DB_HOST` - PostgreSQL database host (default: localhost)
- `DB_PORT` - PostgreSQL database port (default: 5432)
- `DB_NAME` - Database name (default: userdb)
- `DB_USERNAME` - Database username (default: postgres)
- `DB_PASSWORD` - Database password (default: postgres)
- `JWT_SECRET` - JWT signing secret key
- `JWT_EXPIRATION` - JWT token expiration time in milliseconds (default: 86400000 = 24 hours)

## Database Schema

The service creates the following table:

```sql
CREATE TABLE users (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) DEFAULT 'USER',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## Running the Service

### With Docker Compose (Recommended)

```bash
cd infra
docker-compose up user-service
```

### Standalone

```bash
cd user-service
./mvnw spring-boot:run
```

The service will start on port 8081.

## Testing

Run the tests with:

```bash
./mvnw test
```

## Example Usage

### Register a User

```bash
curl -X POST http://localhost:8081/api/users/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "johndoe",
    "email": "john@example.com",
    "password": "password123"
  }'
```

### Login

```bash
curl -X POST http://localhost:8081/api/users/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "johndoe",
    "password": "password123"
  }'
```

### Validate Token

```bash
curl -X POST http://localhost:8081/api/users/validate-token \
  -H "Content-Type: application/json" \
  -d '{
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }'
```