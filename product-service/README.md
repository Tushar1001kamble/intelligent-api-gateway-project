# Product Service

The Product Service is a Spring Boot microservice that manages products and categories in the intelligent API gateway system. It provides CRUD operations for products and categories, stock validation for order processing, and publishes cache invalidation events to Kafka.

## Features

- **Product Management**: Create, read, update, and delete products
- **Category Management**: Create, read, update, and delete categories
- **Stock Validation**: Validate product stock availability for order processing
- **Cache Integration**: Publishes cache invalidation events to Kafka when data changes
- **Health Monitoring**: Actuator endpoints for health checks and metrics
- **Data Validation**: Comprehensive input validation with proper error handling

## API Endpoints

### Products

- `GET /api/products` - Get all products (supports search and category filtering)
- `GET /api/products/paged` - Get paginated products
- `GET /api/products/{id}` - Get product by ID
- `POST /api/products` - Create new product
- `PUT /api/products/{id}` - Update existing product
- `DELETE /api/products/{id}` - Delete product
- `GET /api/products/{id}/stock?quantity={qty}` - Validate stock availability
- `PUT /api/products/{id}/stock?quantity={qty}` - Update stock quantity
- `POST /api/products/{id}/reduce-stock?quantity={qty}` - Reduce stock quantity

### Categories

- `GET /api/categories` - Get all categories
- `GET /api/categories/{id}` - Get category by ID
- `POST /api/categories` - Create new category
- `PUT /api/categories/{id}` - Update existing category
- `DELETE /api/categories/{id}` - Delete category

### Health Check

- `GET /actuator/health` - Service health status

## Data Models

### Product
```json
{
  "id": 1,
  "name": "Sample Product",
  "description": "Product description",
  "price": 99.99,
  "stockQuantity": 50,
  "category": {
    "id": 1,
    "name": "Electronics",
    "description": "Electronic items"
  },
  "createdAt": "2025-11-02T10:00:00",
  "updatedAt": "2025-11-02T10:00:00"
}
```

### Category
```json
{
  "id": 1,
  "name": "Electronics",
  "description": "Electronic items",
  "createdAt": "2025-11-02T10:00:00",
  "updatedAt": "2025-11-02T10:00:00"
}
```

### Stock Validation Response
```json
{
  "productId": 1,
  "productName": "Sample Product",
  "availableStock": 50,
  "requestedQuantity": 5,
  "available": true,
  "message": "Stock available"
}
```

## Configuration

The service can be configured using the following environment variables:

- `DB_USERNAME` - Database username (default: productuser)
- `DB_PASSWORD` - Database password (default: productpass)
- `KAFKA_BOOTSTRAP_SERVERS` - Kafka bootstrap servers (default: localhost:9092)

## Database Schema

The service uses PostgreSQL with the following tables:

### products
```sql
CREATE TABLE products (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    stock_quantity INTEGER DEFAULT 0,
    category_id BIGINT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### categories
```sql
CREATE TABLE categories (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## Kafka Integration

The service publishes cache invalidation events to the `product.cache.invalidation` topic when:

- Products are created, updated, or deleted
- Categories are created, updated, or deleted
- Stock quantities are modified

Event format:
```json
{
  "eventType": "CACHE_INVALIDATION",
  "entityType": "PRODUCT",
  "entityId": 1,
  "action": "UPDATE",
  "timestamp": "2025-11-02T10:00:00"
}
```

## Error Handling

The service provides comprehensive error handling with appropriate HTTP status codes:

- `400 Bad Request` - Validation errors, insufficient stock
- `404 Not Found` - Product or category not found
- `409 Conflict` - Duplicate product or category names
- `500 Internal Server Error` - Unexpected errors

## Building and Running

### Prerequisites
- Java 8 or higher
- Maven 3.6+
- PostgreSQL database
- Kafka cluster

### Build
```bash
./mvnw clean package
```

### Run
```bash
java -jar target/product-service-0.0.1-SNAPSHOT.jar
```

### Docker
```bash
docker build -t product-service .
docker run -p 8082:8082 product-service
```

## Testing

Run unit tests:
```bash
./mvnw test
```

The service includes comprehensive unit tests for:
- REST controllers
- Service layer business logic
- Data validation
- Error handling scenarios

## Integration with Gateway

The Product Service integrates with the API Gateway system by:

1. **Authentication**: All endpoints (except health checks) require JWT authentication via the gateway
2. **Caching**: The gateway caches GET requests and listens for cache invalidation events
3. **Rate Limiting**: The gateway applies rate limiting to all product service endpoints
4. **Request Logging**: All requests are logged by the gateway for analytics and monitoring

## Monitoring and Observability

The service exposes the following actuator endpoints:

- `/actuator/health` - Health status
- `/actuator/info` - Application information
- `/actuator/metrics` - Application metrics

These endpoints are used by the gateway and monitoring systems to track service health and performance.