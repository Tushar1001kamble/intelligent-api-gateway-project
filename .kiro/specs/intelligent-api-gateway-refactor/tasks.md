# Implementation Plan

- [x] 1. Setup infrastructure and project structure





  - Create the new directory structure with /infra, /gateway, /user-service, /product-service, /order-service, /ai-service, /frontend, /docs
  - Setup Docker Compose configuration with Kafka, Zookeeper, Redis, PostgreSQL instances
  - Configure environment variables and .env.example file
  - _Requirements: 1.5, 10.1, 10.2, 10.3_

- [x] 2. Implement Spring Cloud Gateway foundation





  - Create Spring Boot Gateway application with basic routing configuration
  - Implement JWT authentication filter for token validation
  - Setup basic request/response logging infrastructure
  - Configure gateway routes for user, product, and order services
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

- [x] 3. Implement Redis-backed rate limiting system





  - Create Redis token bucket implementation with Lua scripts for atomic operations
  - Implement rate limiting filter with per-IP and per-user limits (60/min IP, 120/min user)
  - Add /admin/rate-limits endpoint for dynamic rate limit updates
  - Integrate rate limiting with gateway request processing
  - _Requirements: 3.1, 3.2, 3.5, 3.6_

- [x] 4. Setup Kafka infrastructure and request logging





  - Configure Kafka topics: gateway.requests and gateway.predictions
  - Implement gateway request logging to Kafka with required payload format
  - Create Kafka producer configuration in gateway service
  - Setup Kafka consumer infrastructure for AI service integration
  - _Requirements: 2.6, 5.1_

- [x] 5. Implement User Service with authentication





  - Create Spring Boot User Service with PostgreSQL database configuration
  - Implement user registration endpoint with password hashing
  - Create login endpoint with JWT token issuance
  - Add user profile and token validation endpoints
  - Setup health check endpoint /actuator/health
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

- [x] 5.1 Write unit tests for User Service






  - Create unit tests for user registration, login, and JWT validation
  - Test password hashing and security features
  - _Requirements: 6.1, 6.2, 6.3_

- [x] 6. Implement Product Service with caching integration









  - Create Spring Boot Product Service with PostgreSQL database
  - Implement CRUD endpoints for products and categories
  - Add stock validation endpoint for order processing
  - Implement Kafka event publishing for cache invalidation
  - Setup health check endpoint /actuator/health
  - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

- [x] 7. Implement intelligent caching in Gateway





  - Add Redis caching for GET /api/products requests with TTL
  - Implement cache-first request handling with fallback to service
  - Create Kafka consumer for cache invalidation events from Product Service
  - Setup cache key management and expiration policies
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

- [ ]* 7.1 Write unit tests for caching logic
  - Test cache hit/miss scenarios and TTL behavior
  - Test cache invalidation event handling
  - _Requirements: 4.1, 4.2, 4.3_

- [x] 8. Implement Order Service with workflow orchestration






  - Create Spring Boot Order Service with PostgreSQL database
  - Implement order creation with stock validation via Product Service synchronous calls
  - Add order management endpoints (get order, list user orders, update status)
  - Implement order event publishing to Kafka
  - Setup health check endpoint /actuator/health
  - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

- [ ]* 8.1 Write unit tests for Order Service
  - Test order creation workflow and stock validation
  - Test order event publishing and error handling
  - _Requirements: 8.1, 8.2, 8.3_


- [x] 9. Create Python AI Prediction Service foundation







  - Setup FastAPI application with Kafka consumer for gateway.requests
  - Implement basic request log aggregation and time-series data processing
  - Create data models for traffic analysis and prediction storage
  - Setup /predictions/latest REST endpoint
  - Configure Docker container with Python dependencies
  - _Requirements: 5.1, 5.5_

- [x] 10. Implement ML prediction algorithms






  - Implement LSTM model using TensorFlow/Keras for traffic prediction
  - Add Prophet model as alternative prediction algorithm
  - Create model training pipeline with synthetic and real data
  - Implement prediction generation with confidence scoring
  - Add model persistence and loading capabilities
  - _Requirements: 5.2, 5.3_

- [ ]* 10.1 Write unit tests for ML algorithms
  - Test LSTM and Prophet model training with synthetic data
  - Test prediction accuracy and confidence scoring
  - _Requirements: 5.2, 5.3_

- [x] 11. Integrate AI predictions with Gateway rate limiting





  - Implement Kafka producer in AI service for gateway.predictions topic
  - Create Gateway consumer for prediction events
  - Add automatic rate limit adjustment based on AI predictions
  - Implement prediction validation and duplicate handling
  - Setup feedback loop for rate limit effectiveness
  - _Requirements: 3.3, 3.4, 5.4_

- [x] 12. Refactor frontend to React TypeScript








  - Convert existing React JavaScript components to TypeScript
  - Implement new component structure matching design requirements
  - Create Layout component with sidebar navigation (Overview, Rate Limiting, Traffic, Requests Log, Service Health)
  - Add topbar with notifications and user profile
  - Setup TypeScript configuration and type definitions
  - _Requirements: 9.1_

- [x] 13. Implement Service Health monitoring page





  - Create ServiceHealthCard components for each service (Gateway, User, Product, Order, AI, Redis, Kafka)
  - Implement health status polling from /actuator/health endpoints
  - Add uptime calculation, response time monitoring, and instance count display
  - Create health status badges (green/orange/red) with proper styling
  - Setup real-time health updates with 2-5 second polling interval
  - _Requirements: 9.2, 9.3, 9.6_

- [x] 14. Implement Rate Limiting management page





  - Create UI components for displaying current per-user and per-IP rate limits
  - Add form controls for adjusting rate limit parameters
  - Implement API calls to Gateway /admin/rate-limits endpoint
  - Add validation and error handling for rate limit updates
  - Display rate limit effectiveness metrics and AI prediction influence
  - _Requirements: 9.4_

- [x] 15. Implement Requests Log and Traffic pages





  - Create Requests Log page with filtering, sorting, and pagination
  - Display request details: timestamp, route, status, latency, user information
  - Implement Traffic page with request volume and pattern visualization
  - Add real-time log streaming with WebSocket or polling
  - Create simple charts for traffic patterns without external chart libraries
  - _Requirements: 9.5_

- [x] 16. Implement AI Predictions visualization





  - Create predictions panel showing predicted_rps per service
  - Implement simple SVG or Canvas-based charts for prediction trends
  - Add confidence scoring display and prediction accuracy metrics
  - Show rate limit adjustment history and effectiveness
  - Display scale flags and system adaptation recommendations
  - _Requirements: 9.6_

- [x] 16.1 Write unit tests for frontend components






  - Test React TypeScript components with Jest and React Testing Library
  - Test API integration and error handling
  - _Requirements: 9.1, 9.2, 9.3_

- [x] 17. Create comprehensive integration tests





  - Implement end-to-end test for user registration → login → protected endpoint access
  - Create test for product CRUD operations with cache invalidation
  - Add test for order creation workflow with stock validation
  - Test rate limiting behavior under load with AI prediction adjustments
  - Setup test data seeding and cleanup procedures
  - _Requirements: 10.4_

- [x] 18. Implement load testing and AI demonstration





  - Create Python script to simulate concurrent traffic (200+ requests)
  - Implement load test that triggers AI predictions and rate limit adjustments
  - Add monitoring script to show Redis rate limit changes in real-time
  - Create demonstration script showing prediction accuracy and system adaptation
  - Setup performance benchmarking and metrics collection
  - _Requirements: 10.5_

- [x] 19. Create documentation and API contracts





  - Write comprehensive architecture documentation in /docs/architecture.md
  - Create API contracts documentation with request/response examples
  - Generate Postman collection for all key endpoints and workflows
  - Write detailed run instructions with Docker Compose setup
  - Document environment variables and configuration options
  - _Requirements: 10.6, 10.7_

- [x] 20. Final integration and deployment preparation





  - Ensure all services start successfully with docker-compose up --build
  - Verify service dependencies and health check configurations
  - Test complete system workflow from frontend to backend services
  - Validate AI prediction pipeline and rate limit adaptation
  - Create deployment checklist and troubleshooting guide
  - _Requirements: 10.1, 10.2_