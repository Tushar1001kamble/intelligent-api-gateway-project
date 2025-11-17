# Intelligent API Gateway - Makefile

.PHONY: help build up down logs clean test

# Default target
help:
	@echo "Available commands:"
	@echo "  build     - Build all Docker images"
	@echo "  up        - Start all services"
	@echo "  down      - Stop all services"
	@echo "  logs      - Show logs from all services"
	@echo "  clean     - Remove all containers, images, and volumes"
	@echo "  test      - Run integration tests"
	@echo "  infra     - Start only infrastructure services"
	@echo "  services  - Start only application services"

# Build all Docker images
build:
	cd infra && docker-compose build

# Start all services
up:
	cd infra && docker-compose up -d

# Start with logs
up-logs:
	cd infra && docker-compose up

# Stop all services
down:
	cd infra && docker-compose down

# Show logs
logs:
	cd infra && docker-compose logs -f

# Clean everything
clean:
	cd infra && docker-compose down -v --rmi all --remove-orphans

# Start only infrastructure services
infra:
	cd infra && docker-compose up -d zookeeper kafka redis user-db product-db order-db

# Start only application services (requires infra to be running)
services:
	cd infra && docker-compose up -d gateway user-service product-service order-service ai-service frontend

# Run tests (placeholder for future implementation)
test:
	@echo "Integration tests will be implemented in later tasks"

# Check service health
health:
	@echo "Checking service health..."
	@curl -f http://localhost:8080/actuator/health || echo "Gateway: DOWN"
	@curl -f http://localhost:8081/actuator/health || echo "User Service: DOWN"
	@curl -f http://localhost:8082/actuator/health || echo "Product Service: DOWN"
	@curl -f http://localhost:8083/actuator/health || echo "Order Service: DOWN"
	@curl -f http://localhost:8000/health || echo "AI Service: DOWN"

# Show service status
status:
	cd infra && docker-compose ps