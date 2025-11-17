# Infrastructure Setup

This directory contains the Docker Compose configuration for the Intelligent API Gateway system.

## Services Included

### Infrastructure Services
- **Zookeeper**: Kafka coordination service
- **Kafka**: Message broker for event-driven communication
- **Redis**: Cache and rate limiting storage
- **PostgreSQL Instances**: Separate databases for each microservice
  - user-db (port 5432)
  - product-db (port 5433) 
  - order-db (port 5434)

### Application Services
- **Gateway**: Spring Cloud Gateway (port 8080)
- **User Service**: User management microservice (port 8081)
- **Product Service**: Product management microservice (port 8082)
- **Order Service**: Order processing microservice (port 8083)
- **AI Service**: ML prediction service (port 8000)
- **Frontend**: React TypeScript application (port 3000)

## Quick Start

1. Copy environment configuration:
   ```bash
   cp ../.env.example ../.env
   ```

2. Start all services:
   ```bash
   docker-compose up --build
   ```

3. Start only infrastructure services:
   ```bash
   docker-compose up zookeeper kafka redis user-db product-db order-db
   ```

## Service Dependencies

The services have the following dependency chain:
1. Infrastructure services start first (Zookeeper → Kafka, Redis, PostgreSQL)
2. Backend microservices start after their databases are healthy
3. Gateway starts after all backend services are healthy
4. Frontend starts after Gateway is healthy

## Health Checks

All services include health checks to ensure proper startup order:
- Database services: `pg_isready` command
- Kafka: Topic listing command
- Redis: `ping` command
- Application services: `/actuator/health` endpoint
- AI Service: `/health` endpoint

## Ports

| Service | Internal Port | External Port |
|---------|---------------|---------------|
| Gateway | 8080 | 8080 |
| User Service | 8081 | 8081 |
| Product Service | 8082 | 8082 |
| Order Service | 8083 | 8083 |
| AI Service | 8000 | 8000 |
| Frontend | 3000 | 3000 |
| Redis | 6379 | 6379 |
| Kafka | 9092 | 9092 |
| User DB | 5432 | 5432 |
| Product DB | 5432 | 5433 |
| Order DB | 5432 | 5434 |
| Zookeeper | 2181 | 2181 |

## Volumes

Persistent volumes are created for:
- `redis_data`: Redis persistence
- `user_db_data`: User service database
- `product_db_data`: Product service database  
- `order_db_data`: Order service database

## Network

All services run on the `intelligent-gateway-network` Docker network for internal communication.