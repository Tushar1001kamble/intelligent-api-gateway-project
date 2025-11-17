# API Contracts Documentation

## Overview

This document provides comprehensive API contracts for the Intelligent API Gateway system, including request/response examples, authentication requirements, and error handling patterns.

## Base URLs

- **Gateway**: `http://localhost:8080`
- **Frontend**: `http://localhost:3000`
- **User Service**: `http://localhost:8081` (internal)
- **Product Service**: `http://localhost:8082` (internal)
- **Order Service**: `http://localhost:8083` (internal)
- **AI Service**: `http://localhost:8000` (internal)

## Authentication

### JWT Token Format

All authenticated endpoints require a JWT token in the Authorization header:

```http
Authorization: Bearer <jwt_token>
```

### Token Structure

```json
{
  "sub": "user123",
  "username": "john_doe",
  "role": "USER",
  "iat": 1699012345,
  "exp": 1699098745
}
```

## User Service APIs

### 1. User Registration

**Endpoint**: `POST /api/users/register`

**Request Body**:
```json
{
  "username": "john_doe",
  "email": "john@example.com",
  "password": "SecurePassword123!"
}
```

**Response (201 Created)**:
```json
{
  "id": 1,
  "username": "john_doe",
  "email": "john@example.com",
  "role": "USER",
  "createdAt": "2025-11-02T14:30:00Z"
}
```

**Error Responses**:
```json
// 400 Bad Request - Validation Error
{
  "error": "VALIDATION_ERROR",
  "message": "Username already exists",
  "timestamp": "2025-11-02T14:30:00Z"
}

// 400 Bad Request - Invalid Input
{
  "error": "INVALID_INPUT",
  "message": "Password must be at least 8 characters",
  "timestamp": "2025-11-02T14:30:00Z"
}
```

### 2. User Login

**Endpoint**: `POST /api/users/login`

**Request Body**:
```json
{
  "username": "john_doe",
  "password": "SecurePassword123!"
}
```

**Response (200 OK)**:
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "username": "john_doe",
    "email": "john@example.com",
    "role": "USER"
  },
  "expiresAt": "2025-11-03T14:30:00Z"
}
```

**Error Responses**:
```json
// 401 Unauthorized
{
  "error": "INVALID_CREDENTIALS",
  "message": "Invalid username or password",
  "timestamp": "2025-11-02T14:30:00Z"
}
```

### 3. Get User Profile

**Endpoint**: `GET /api/users/profile`

**Headers**: `Authorization: Bearer <jwt_token>`

**Response (200 OK)**:
```json
{
  "id": 1,
  "username": "john_doe",
  "email": "john@example.com",
  "role": "USER",
  "createdAt": "2025-11-02T14:30:00Z",
  "updatedAt": "2025-11-02T14:30:00Z"
}
```

### 4. Validate Token

**Endpoint**: `POST /api/users/validate-token`

**Request Body**:
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response (200 OK)**:
```json
{
  "valid": true,
  "user": {
    "id": 1,
    "username": "john_doe",
    "role": "USER"
  }
}
```

**Error Response**:
```json
// 401 Unauthorized
{
  "valid": false,
  "error": "TOKEN_EXPIRED",
  "message": "JWT token has expired"
}
```

## Product Service APIs

### 1. Get All Products

**Endpoint**: `GET /api/products`

**Query Parameters**:
- `page` (optional): Page number (default: 0)
- `size` (optional): Page size (default: 20)
- `category` (optional): Filter by category ID

**Example**: `GET /api/products?page=0&size=10&category=1`

**Response (200 OK)**:
```json
{
  "content": [
    {
      "id": 1,
      "name": "Laptop Pro",
      "description": "High-performance laptop",
      "price": 1299.99,
      "stockQuantity": 50,
      "category": {
        "id": 1,
        "name": "Electronics",
        "description": "Electronic devices"
      },
      "createdAt": "2025-11-02T14:30:00Z",
      "updatedAt": "2025-11-02T14:30:00Z"
    }
  ],
  "pageable": {
    "pageNumber": 0,
    "pageSize": 10,
    "totalElements": 25,
    "totalPages": 3
  }
}
```

### 2. Get Product by ID

**Endpoint**: `GET /api/products/{id}`

**Response (200 OK)**:
```json
{
  "id": 1,
  "name": "Laptop Pro",
  "description": "High-performance laptop",
  "price": 1299.99,
  "stockQuantity": 50,
  "category": {
    "id": 1,
    "name": "Electronics",
    "description": "Electronic devices"
  },
  "createdAt": "2025-11-02T14:30:00Z",
  "updatedAt": "2025-11-02T14:30:00Z"
}
```

**Error Response**:
```json
// 404 Not Found
{
  "error": "PRODUCT_NOT_FOUND",
  "message": "Product with ID 999 not found",
  "timestamp": "2025-11-02T14:30:00Z"
}
```

### 3. Create Product

**Endpoint**: `POST /api/products`

**Headers**: `Authorization: Bearer <jwt_token>` (ADMIN role required)

**Request Body**:
```json
{
  "name": "Wireless Mouse",
  "description": "Ergonomic wireless mouse",
  "price": 29.99,
  "stockQuantity": 100,
  "categoryId": 1
}
```

**Response (201 Created)**:
```json
{
  "id": 2,
  "name": "Wireless Mouse",
  "description": "Ergonomic wireless mouse",
  "price": 29.99,
  "stockQuantity": 100,
  "category": {
    "id": 1,
    "name": "Electronics",
    "description": "Electronic devices"
  },
  "createdAt": "2025-11-02T14:30:00Z",
  "updatedAt": "2025-11-02T14:30:00Z"
}
```

### 4. Update Product

**Endpoint**: `PUT /api/products/{id}`

**Headers**: `Authorization: Bearer <jwt_token>` (ADMIN role required)

**Request Body**:
```json
{
  "name": "Wireless Mouse Pro",
  "description": "Premium ergonomic wireless mouse",
  "price": 39.99,
  "stockQuantity": 75,
  "categoryId": 1
}
```

**Response (200 OK)**:
```json
{
  "id": 2,
  "name": "Wireless Mouse Pro",
  "description": "Premium ergonomic wireless mouse",
  "price": 39.99,
  "stockQuantity": 75,
  "category": {
    "id": 1,
    "name": "Electronics",
    "description": "Electronic devices"
  },
  "createdAt": "2025-11-02T14:30:00Z",
  "updatedAt": "2025-11-02T15:45:00Z"
}
```

### 5. Delete Product

**Endpoint**: `DELETE /api/products/{id}`

**Headers**: `Authorization: Bearer <jwt_token>` (ADMIN role required)

**Response (204 No Content)**

### 6. Validate Stock

**Endpoint**: `GET /api/products/{id}/stock?quantity={quantity}`

**Response (200 OK)**:
```json
{
  "productId": 1,
  "requestedQuantity": 5,
  "availableQuantity": 50,
  "available": true
}
```

**Error Response**:
```json
// 400 Bad Request - Insufficient Stock
{
  "productId": 1,
  "requestedQuantity": 100,
  "availableQuantity": 50,
  "available": false,
  "error": "INSUFFICIENT_STOCK",
  "message": "Only 50 units available"
}
```

### 7. Get Categories

**Endpoint**: `GET /api/products/categories`

**Response (200 OK)**:
```json
[
  {
    "id": 1,
    "name": "Electronics",
    "description": "Electronic devices and accessories"
  },
  {
    "id": 2,
    "name": "Books",
    "description": "Books and educational materials"
  }
]
```

## Order Service APIs

### 1. Create Order

**Endpoint**: `POST /api/orders`

**Headers**: `Authorization: Bearer <jwt_token>`

**Request Body**:
```json
{
  "items": [
    {
      "productId": 1,
      "quantity": 2
    },
    {
      "productId": 2,
      "quantity": 1
    }
  ]
}
```

**Response (201 Created)**:
```json
{
  "id": 1,
  "userId": 1,
  "totalAmount": 2629.97,
  "status": "PENDING",
  "items": [
    {
      "id": 1,
      "productId": 1,
      "quantity": 2,
      "unitPrice": 1299.99,
      "product": {
        "id": 1,
        "name": "Laptop Pro",
        "price": 1299.99
      }
    },
    {
      "id": 2,
      "productId": 2,
      "quantity": 1,
      "unitPrice": 29.99,
      "product": {
        "id": 2,
        "name": "Wireless Mouse",
        "price": 29.99
      }
    }
  ],
  "createdAt": "2025-11-02T14:30:00Z",
  "updatedAt": "2025-11-02T14:30:00Z"
}
```

**Error Responses**:
```json
// 400 Bad Request - Insufficient Stock
{
  "error": "INSUFFICIENT_STOCK",
  "message": "Product 'Laptop Pro' has insufficient stock. Available: 1, Requested: 2",
  "timestamp": "2025-11-02T14:30:00Z"
}

// 404 Not Found - Product Not Found
{
  "error": "PRODUCT_NOT_FOUND",
  "message": "Product with ID 999 not found",
  "timestamp": "2025-11-02T14:30:00Z"
}
```

### 2. Get Order by ID

**Endpoint**: `GET /api/orders/{id}`

**Headers**: `Authorization: Bearer <jwt_token>`

**Response (200 OK)**:
```json
{
  "id": 1,
  "userId": 1,
  "totalAmount": 2629.97,
  "status": "CONFIRMED",
  "items": [
    {
      "id": 1,
      "productId": 1,
      "quantity": 2,
      "unitPrice": 1299.99,
      "product": {
        "id": 1,
        "name": "Laptop Pro",
        "price": 1299.99
      }
    }
  ],
  "createdAt": "2025-11-02T14:30:00Z",
  "updatedAt": "2025-11-02T15:00:00Z"
}
```

### 3. Get User Orders

**Endpoint**: `GET /api/orders/user/{userId}`

**Headers**: `Authorization: Bearer <jwt_token>`

**Query Parameters**:
- `page` (optional): Page number (default: 0)
- `size` (optional): Page size (default: 20)

**Response (200 OK)**:
```json
{
  "content": [
    {
      "id": 1,
      "userId": 1,
      "totalAmount": 2629.97,
      "status": "CONFIRMED",
      "itemCount": 2,
      "createdAt": "2025-11-02T14:30:00Z",
      "updatedAt": "2025-11-02T15:00:00Z"
    }
  ],
  "pageable": {
    "pageNumber": 0,
    "pageSize": 20,
    "totalElements": 5,
    "totalPages": 1
  }
}
```

### 4. Update Order Status

**Endpoint**: `PUT /api/orders/{id}/status`

**Headers**: `Authorization: Bearer <jwt_token>` (ADMIN role required)

**Request Body**:
```json
{
  "status": "SHIPPED"
}
```

**Response (200 OK)**:
```json
{
  "id": 1,
  "userId": 1,
  "totalAmount": 2629.97,
  "status": "SHIPPED",
  "updatedAt": "2025-11-02T16:00:00Z"
}
```

**Valid Status Values**: `PENDING`, `CONFIRMED`, `SHIPPED`, `DELIVERED`, `CANCELLED`

## Gateway Admin APIs

### 1. Update Rate Limits

**Endpoint**: `POST /admin/rate-limits`

**Headers**: `Authorization: Bearer <jwt_token>` (ADMIN role required)

**Request Body**:
```json
{
  "ipLimitPerMinute": 100,
  "userLimitPerMinute": 200,
  "service": "product-service"
}
```

**Response (200 OK)**:
```json
{
  "message": "Rate limits updated successfully",
  "ipLimitPerMinute": 100,
  "userLimitPerMinute": 200,
  "service": "product-service",
  "updatedAt": "2025-11-02T14:30:00Z"
}
```

### 2. Get Current Rate Limits

**Endpoint**: `GET /admin/rate-limits`

**Headers**: `Authorization: Bearer <jwt_token>` (ADMIN role required)

**Response (200 OK)**:
```json
{
  "global": {
    "ipLimitPerMinute": 60,
    "userLimitPerMinute": 120
  },
  "services": {
    "product-service": {
      "ipLimitPerMinute": 100,
      "userLimitPerMinute": 200
    },
    "order-service": {
      "ipLimitPerMinute": 60,
      "userLimitPerMinute": 120
    }
  }
}
```

### 3. Get Gateway Metrics

**Endpoint**: `GET /admin/metrics`

**Headers**: `Authorization: Bearer <jwt_token>` (ADMIN role required)

**Response (200 OK)**:
```json
{
  "requestCount": {
    "total": 15420,
    "lastHour": 1250,
    "lastMinute": 25
  },
  "responseTime": {
    "average": 145,
    "p95": 320,
    "p99": 580
  },
  "errorRate": {
    "percentage": 2.1,
    "count": 324
  },
  "rateLimitHits": {
    "total": 45,
    "lastHour": 8
  },
  "cacheStats": {
    "hitRate": 78.5,
    "missRate": 21.5,
    "evictions": 12
  }
}
```

## AI Service APIs

### 1. Get Latest Predictions

**Endpoint**: `GET /predictions/latest`

**Response (200 OK)**:
```json
{
  "predictions": [
    {
      "window_start": "2025-11-02T14:00:00Z",
      "window_end": "2025-11-02T14:05:00Z",
      "service": "product-service",
      "predicted_rps": 420,
      "confidence": 0.87,
      "scale_flag": true,
      "new_rate_limit": 600
    },
    {
      "window_start": "2025-11-02T14:00:00Z",
      "window_end": "2025-11-02T14:05:00Z",
      "service": "order-service",
      "predicted_rps": 180,
      "confidence": 0.92,
      "scale_flag": false,
      "new_rate_limit": 120
    }
  ],
  "generated_at": "2025-11-02T13:58:30Z",
  "model_version": "lstm_v1.2"
}
```

### 2. Trigger Model Retraining

**Endpoint**: `POST /predictions/retrain`

**Request Body**:
```json
{
  "model_type": "lstm",
  "force_retrain": false
}
```

**Response (202 Accepted)**:
```json
{
  "message": "Model retraining initiated",
  "job_id": "retrain_job_123",
  "estimated_completion": "2025-11-02T15:30:00Z"
}
```

### 3. Get Model Status

**Endpoint**: `GET /predictions/model/status`

**Response (200 OK)**:
```json
{
  "lstm_model": {
    "status": "trained",
    "last_trained": "2025-11-02T10:00:00Z",
    "accuracy": 0.89,
    "data_points": 50000
  },
  "prophet_model": {
    "status": "training",
    "last_trained": "2025-11-01T22:00:00Z",
    "accuracy": 0.85,
    "data_points": 48000
  }
}
```

## Health Check APIs

### Service Health Endpoints

All services expose health check endpoints:

**Endpoint**: `GET /actuator/health`

**Response (200 OK)**:
```json
{
  "status": "UP",
  "components": {
    "db": {
      "status": "UP",
      "details": {
        "database": "PostgreSQL",
        "validationQuery": "isValid()"
      }
    },
    "redis": {
      "status": "UP",
      "details": {
        "version": "7.0.5"
      }
    },
    "kafka": {
      "status": "UP",
      "details": {
        "brokers": ["localhost:9092"]
      }
    }
  }
}
```

**Response (503 Service Unavailable)**:
```json
{
  "status": "DOWN",
  "components": {
    "db": {
      "status": "DOWN",
      "details": {
        "error": "Connection refused"
      }
    }
  }
}
```

## Error Response Format

All APIs follow a consistent error response format:

```json
{
  "error": "ERROR_CODE",
  "message": "Human-readable error message",
  "timestamp": "2025-11-02T14:30:00Z",
  "path": "/api/products/999",
  "details": {
    "field": "productId",
    "rejectedValue": 999
  }
}
```

### Common Error Codes

- `VALIDATION_ERROR`: Input validation failed
- `UNAUTHORIZED`: Authentication required or failed
- `FORBIDDEN`: Insufficient permissions
- `NOT_FOUND`: Resource not found
- `RATE_LIMIT_EXCEEDED`: Rate limit exceeded
- `INTERNAL_ERROR`: Server error
- `SERVICE_UNAVAILABLE`: Downstream service unavailable

## Rate Limiting Headers

All responses include rate limiting headers:

```http
X-RateLimit-Limit: 120
X-RateLimit-Remaining: 115
X-RateLimit-Reset: 1699012405
X-RateLimit-Type: user
```

## Pagination Format

Paginated responses follow this format:

```json
{
  "content": [...],
  "pageable": {
    "pageNumber": 0,
    "pageSize": 20,
    "totalElements": 150,
    "totalPages": 8,
    "first": true,
    "last": false
  }
}
```

## WebSocket APIs (Future Enhancement)

### Real-time Updates

**Endpoint**: `ws://localhost:8080/ws/updates`

**Message Format**:
```json
{
  "type": "RATE_LIMIT_UPDATE",
  "data": {
    "service": "product-service",
    "newLimit": 150,
    "timestamp": "2025-11-02T14:30:00Z"
  }
}

{
  "type": "HEALTH_STATUS_CHANGE",
  "data": {
    "service": "order-service",
    "status": "DOWN",
    "timestamp": "2025-11-02T14:30:00Z"
  }
}
```

This API contract documentation provides comprehensive coverage of all system endpoints with detailed request/response examples for integration and testing purposes.