# Order Service

The Order Service is a Spring Boot microservice that handles order management within the API Gateway system. It provides functionality for creating orders, validating stock with the Product Service, managing order status, and publishing order events to Kafka.

## Features

- **Order Creation**: Create new orders with stock validation
- **Order Management**: Retrieve orders by ID or user
- **Status Updates**: Update order status with event publishing
- **Stock Validation**: Synchronous validation with Product Service
- **Event Publishing**: Publish order events to Kafka
- **Health Checks**: Actuator endpoints for monitoring

## API Endpoints

### Order Management
- `POST /api/orders` - Create a new order
- `GET /api/orders/{orderId}` - Get order by ID
- `GET /api/orders/user/{userId}` - Get all orders for a user
- `PUT /api/orders/{orderId}/status` - Update order status

### Health Check
- `GET /actuator/health` - Health check endpoint

## Configuration

### Database
The service uses PostgreSQL for data persistence:
- Database: `orderdb`
- Default credentials: `orderuser/orderpass`
- Connection configured via environment variables

### Kafka
Order events are published to Kafka:
- Default topic: `order-events`
- Bootstrap servers: `localhost:9092`

### External Services
- **Product Service**: `http://localhost:8082` (configurable via `PRODUCT_SERVICE_URL`)

## Running the Service

### Prerequisites
- Java 17+
- Maven 3.6+
- PostgreSQL database
- Kafka cluster

### Local Development
```bash
# Start the service
mvn spring-boot:run

# Run tests
mvn test
```

### Docker
```bash
# Build the service
mvn clean package

# Run with Docker (assuming database and Kafka are available)
docker run -p 8083:8083 \
  -e DB_USERNAME=orderuser \
  -e DB_PASSWORD=orderpass \
  -e KAFKA_BOOTSTRAP_SERVERS=kafka:9092 \
  -e PRODUCT_SERVICE_URL=http://product-service:8082 \
  order-service
```

## Order Workflow

1. **Order Creation**:
   - Validate stock for all items via Product Service
   - Create order with PENDING status
   - Calculate total amount
   - Save to database
   - Publish ORDER_CREATED event

2. **Status Updates**:
   - Update order status
   - Publish ORDER_STATUS_UPDATED event

## Event Schema

### Order Event
```json
{
  "eventType": "ORDER_CREATED|ORDER_STATUS_UPDATED",
  "orderId": 123,
  "userId": 456,
  "totalAmount": 99.99,
  "status": "PENDING",
  "timestamp": "2024-01-01T12:00:00",
  "items": [
    {
      "productId": 789,
      "quantity": 2,
      "unitPrice": 49.99,
      "totalPrice": 99.98
    }
  ]
}
```

## Error Handling

The service provides comprehensive error handling:
- `ORDER_NOT_FOUND` - Order doesn't exist
- `INSUFFICIENT_STOCK` - Not enough stock available
- `PRODUCT_SERVICE_ERROR` - Product service unavailable
- `VALIDATION_ERROR` - Request validation failed

## Monitoring

Health checks are available at `/actuator/health` and include:
- Database connectivity
- Application status
- Custom health indicators