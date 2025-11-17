# Requirements Document

## Introduction

This document outlines the requirements for refactoring the existing Node.js/React application into a production-oriented, modular implementation of an "Intelligent API Gateway with Rate Limiting and AI-Based Request Prediction" system. The refactor will transform the current monolithic architecture into a microservices-based system using Spring Cloud Gateway, Spring Boot microservices, Redis, Kafka, Python ML services, and a React TypeScript frontend.

## Requirements

### Requirement 1: Infrastructure and Service Architecture

**User Story:** As a system architect, I want a modular microservices architecture with proper service boundaries, so that the system is scalable, maintainable, and follows production best practices.

#### Acceptance Criteria

1. WHEN the system is deployed THEN it SHALL consist of a Spring Cloud Gateway, three Spring Boot microservices (User, Product, Order), Redis cache, Kafka message broker, Python AI service, and React frontend
2. WHEN services are started THEN each service SHALL run in its own Docker container with proper health checks
3. WHEN the system is accessed THEN all inter-service communication SHALL go through the API Gateway
4. WHEN services need data persistence THEN each microservice SHALL have its own PostgreSQL database instance
5. WHEN the system is deployed THEN it SHALL use the exact directory structure: /infra, /gateway, /user-service, /product-service, /order-service, /ai-service, /frontend, /docs

### Requirement 2: API Gateway with Authentication and Routing

**User Story:** As a system administrator, I want a centralized API Gateway that handles authentication, routing, and cross-cutting concerns, so that security and traffic management are consistent across all services.

#### Acceptance Criteria

1. WHEN a request is made to /api/users/** THEN the gateway SHALL route it to the user-service
2. WHEN a request is made to /api/products/** THEN the gateway SHALL route it to the product-service  
3. WHEN a request is made to /api/orders/** THEN the gateway SHALL route it to the order-service
4. WHEN a request requires authentication THEN the gateway SHALL validate JWT tokens via User Service introspection
5. WHEN JWT validation fails THEN the gateway SHALL return a 401 Unauthorized response
6. WHEN a request passes through the gateway THEN it SHALL be logged to Kafka topic 'gateway.requests' with timestamp, IP, userId, route, status, and latency

### Requirement 3: Adaptive Rate Limiting System

**User Story:** As a system administrator, I want intelligent rate limiting that adapts based on AI predictions, so that the system can handle traffic spikes while preventing abuse.

#### Acceptance Criteria

1. WHEN rate limiting is active THEN it SHALL enforce 60 requests/minute per IP and 120 requests/minute per user by default
2. WHEN rate limits are exceeded THEN the gateway SHALL return a 429 Too Many Requests response
3. WHEN AI predictions are received THEN the gateway SHALL update rate limit parameters in real-time via Redis
4. WHEN rate limit updates are made THEN they SHALL use Redis-backed token bucket algorithm with atomic operations
5. WHEN an admin updates rate limits THEN the gateway SHALL expose /admin/rate-limits endpoint to accept new parameters
6. WHEN rate limit changes occur THEN they SHALL be transactional and not allow negative or zero limits

### Requirement 4: Intelligent Caching with Invalidation

**User Story:** As a performance engineer, I want intelligent caching with automatic invalidation, so that frequently accessed data is served quickly while maintaining data consistency.

#### Acceptance Criteria

1. WHEN GET /api/products requests are made THEN the gateway SHALL check Redis cache first before forwarding to product-service
2. WHEN product data is not in cache THEN the gateway SHALL forward to product-service and cache the response with TTL
3. WHEN product data is updated THEN the Product Service SHALL emit cache invalidation events to Kafka
4. WHEN cache invalidation events are received THEN the gateway SHALL remove corresponding entries from Redis
5. WHEN cached data expires THEN it SHALL be automatically removed based on TTL settings

### Requirement 5: AI-Based Traffic Prediction

**User Story:** As a system administrator, I want AI-powered traffic prediction that can forecast load and adjust system parameters, so that the system can proactively scale and optimize performance.

#### Acceptance Criteria

1. WHEN gateway requests are logged THEN the AI service SHALL consume them from Kafka topic 'gateway.requests'
2. WHEN sufficient data is available THEN the AI service SHALL train LSTM or Prophet models for traffic prediction
3. WHEN predictions are generated THEN they SHALL be published to 'gateway.predictions' topic with window_start, window_end, service, predicted_rps, confidence, scale_flag, and new_rate_limit
4. WHEN predictions indicate high traffic THEN the system SHALL automatically adjust rate limits to accommodate increased load
5. WHEN the AI service starts THEN it SHALL expose /predictions/latest REST endpoint for real-time prediction access

### Requirement 6: User Management and Authentication

**User Story:** As an application user, I want secure user registration and authentication with role-based access, so that my account and data are protected.

#### Acceptance Criteria

1. WHEN a user registers THEN the User Service SHALL hash passwords securely and store user data in PostgreSQL
2. WHEN a user logs in with valid credentials THEN the User Service SHALL issue a JWT token
3. WHEN JWT tokens are created THEN they SHALL be signed with configurable keys via environment variables
4. WHEN user roles are assigned THEN the system SHALL support USER and ADMIN roles
5. WHEN the User Service starts THEN it SHALL expose /actuator/health endpoint for monitoring

### Requirement 7: Product and Inventory Management

**User Story:** As a business user, I want comprehensive product management with real-time inventory tracking, so that product information is accurate and up-to-date.

#### Acceptance Criteria

1. WHEN products are created, updated, or deleted THEN the Product Service SHALL provide CRUD endpoints
2. WHEN product data changes THEN the service SHALL publish cache invalidation events to Kafka
3. WHEN stock validation is needed THEN the Product Service SHALL provide synchronous endpoints for Order Service
4. WHEN products are accessed THEN the service SHALL validate stock levels for order requests
5. WHEN the Product Service starts THEN it SHALL expose /actuator/health endpoint for monitoring

### Requirement 8: Order Processing and Workflow

**User Story:** As a customer, I want reliable order processing that validates inventory and maintains data consistency, so that my orders are processed accurately.

#### Acceptance Criteria

1. WHEN an order is created THEN the Order Service SHALL validate stock via Product Service synchronous call
2. WHEN stock is available THEN the service SHALL persist the order and reduce inventory
3. WHEN order processing completes THEN the service SHALL publish order events to Kafka
4. WHEN inventory is insufficient THEN the service SHALL reject the order with appropriate error message
5. WHEN the Order Service starts THEN it SHALL expose /actuator/health endpoint for monitoring

### Requirement 9: Real-Time Dashboard and Monitoring

**User Story:** As a system administrator, I want a comprehensive dashboard that shows real-time system health and metrics, so that I can monitor and manage the system effectively.

#### Acceptance Criteria

1. WHEN the dashboard loads THEN it SHALL display a sidebar with navigation: Overview, Rate Limiting, Traffic, Requests Log, Service Health
2. WHEN viewing Service Health THEN it SHALL show cards for API Gateway, User Service, Product Service, Order Service, ML Prediction Service, Redis Cache, Kafka Message Queue
3. WHEN service health is displayed THEN each card SHALL show Status, Uptime %, Response time, instance count, and health badge (green/orange/red)
4. WHEN viewing Rate Limiting page THEN it SHALL show current per-user and per-IP limits with UI to adjust them
5. WHEN viewing Requests Log THEN it SHALL display sampled requests with timestamp, route, status, latency, and user information
6. WHEN viewing predictions THEN it SHALL show predicted_rps per service in graph or table format
7. WHEN real-time updates are needed THEN the frontend SHALL poll Gateway metrics endpoint every 2-5 seconds

### Requirement 10: Development and Deployment Infrastructure

**User Story:** As a developer, I want streamlined development and deployment processes with proper documentation, so that the system can be easily developed, tested, and deployed.

#### Acceptance Criteria

1. WHEN running docker-compose up THEN all services SHALL start successfully with proper dependency management
2. WHEN services start THEN they SHALL wait for dependencies using depends_on and health checks
3. WHEN configuration is needed THEN all environment variables SHALL be documented in .env.example
4. WHEN testing the system THEN integration tests SHALL cover user registration, login, protected endpoints, product CRUD, and cache invalidation
5. WHEN load testing is performed THEN a script SHALL simulate traffic and demonstrate AI prediction-based rate limit adjustments
6. WHEN API documentation is needed THEN a Postman collection SHALL be provided in /docs/postman_collection.json
7. WHEN deployment instructions are needed THEN comprehensive documentation SHALL be available in /docs/run_instructions.md