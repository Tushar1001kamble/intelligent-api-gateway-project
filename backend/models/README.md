# Database Models

This directory contains all Sequelize models for the Intelligent API Manager Dashboard.

## Models Overview

### ApiKey
Manages API keys for client authentication and rate limiting.

**Fields:**
- `id` (INTEGER, PRIMARY KEY, AUTO_INCREMENT)
- `api_key` (STRING, UNIQUE, NOT NULL) - The API key string (32-255 chars)
- `client_name` (STRING, NOT NULL) - Name of the client (1-255 chars)
- `rate_limit` (INTEGER, DEFAULT 1000) - Rate limit per second (1-1,000,000)
- `created_at` (DATE, DEFAULT NOW) - Creation timestamp

**Validations:**
- API key must be unique and between 32-255 characters
- Client name cannot be empty
- Rate limit must be positive integer between 1 and 1,000,000

**Associations:**
- `hasMany` RequestLog (one-to-many relationship)

### RequestLog
Stores detailed logs of API requests.

**Fields:**
- `id` (BIGINT, PRIMARY KEY, AUTO_INCREMENT)
- `api_key_id` (INTEGER, FOREIGN KEY) - References ApiKey.id (nullable)
- `method` (STRING) - HTTP method (GET, POST, PUT, DELETE, PATCH, HEAD, OPTIONS)
- `endpoint` (STRING) - API endpoint path (1-500 chars)
- `status` (INTEGER) - HTTP status code (100-599)
- `latency_ms` (INTEGER) - Request latency in milliseconds (≥0)
- `timestamp` (DATE, DEFAULT NOW) - Request timestamp
- `request_body` (TEXT, NULLABLE) - Request body content
- `response_body` (TEXT, NULLABLE) - Response body content

**Validations:**
- Method must be valid HTTP method
- Status must be valid HTTP status code (100-599)
- Latency must be non-negative
- Endpoint cannot be empty

**Associations:**
- `belongsTo` ApiKey (many-to-one relationship)

### Alert
Manages system alerts and notifications.

**Fields:**
- `id` (INTEGER, PRIMARY KEY, AUTO_INCREMENT)
- `type` (ENUM) - Alert type: 'error_rate', 'latency_spike', 'traffic_spike', 'service_down'
- `message` (TEXT, NOT NULL) - Alert message (1-1000 chars)
- `created_at` (DATE, DEFAULT NOW) - Alert creation time
- `resolved` (BOOLEAN, DEFAULT FALSE) - Whether alert is resolved

**Validations:**
- Type must be one of the defined enum values
- Message cannot be empty and max 1000 characters

**Associations:**
- None (standalone model)

### RateLimitRule
Defines rate limiting rules for different API paths.

**Fields:**
- `id` (INTEGER, PRIMARY KEY, AUTO_INCREMENT)
- `path` (STRING, NOT NULL) - API path pattern (1-500 chars)
- `limit_per_second` (INTEGER, NOT NULL) - Requests per second limit (1-10,000)
- `burst_capacity` (INTEGER, NOT NULL) - Burst capacity (1-100,000)
- `per_user` (BOOLEAN, DEFAULT FALSE) - Whether rule applies per user
- `active` (BOOLEAN, DEFAULT TRUE) - Whether rule is active
- `created_at` (DATE, DEFAULT NOW) - Rule creation time

**Validations:**
- Path cannot be empty
- Limits must be positive integers within specified ranges

**Associations:**
- None (configuration model)

### ServiceHealth
Tracks health status of various services.

**Fields:**
- `id` (INTEGER, PRIMARY KEY, AUTO_INCREMENT)
- `service_name` (STRING, NOT NULL) - Name of the service (1-255 chars)
- `status` (ENUM) - Service status: 'up', 'down', 'warning'
- `uptime` (DECIMAL(5,2), NOT NULL) - Uptime percentage (0.00-100.00)
- `latency_avg` (INTEGER, NOT NULL) - Average latency in ms (≥0)
- `last_checked` (DATE, DEFAULT NOW) - Last health check time

**Validations:**
- Service name cannot be empty
- Status must be one of the defined enum values
- Uptime must be between 0.00 and 100.00
- Latency must be non-negative

**Associations:**
- None (monitoring model)

## Usage

### Import Models
```javascript
const { ApiKey, RequestLog, Alert, RateLimitRule, ServiceHealth } = require('./models');
```

### Create Records
```javascript
// Create API key
const apiKey = await ApiKey.create({
  api_key: 'your_api_key_here_32_chars_minimum',
  client_name: 'My Application',
  rate_limit: 1000
});

// Log a request
const requestLog = await RequestLog.create({
  api_key_id: apiKey.id,
  method: 'GET',
  endpoint: '/api/users',
  status: 200,
  latency_ms: 45
});

// Create an alert
const alert = await Alert.create({
  type: 'error_rate',
  message: 'High error rate detected: 15% over last 5 minutes'
});
```

### Query with Associations
```javascript
// Get API key with all request logs
const apiKeyWithLogs = await ApiKey.findByPk(1, {
  include: [{ model: RequestLog, as: 'requestLogs' }]
});

// Get request log with API key details
const requestWithApiKey = await RequestLog.findByPk(1, {
  include: [{ model: ApiKey, as: 'apiKey' }]
});
```

## Database Setup

### Run Migrations
```bash
npm run db:migrate
```

### Run Seeders
```bash
npm run db:seed
```

### Complete Setup (Migrations + Seeders)
```bash
npm run db:setup
```

## Testing

Run model tests:
```bash
npm run test -- tests/models-basic.test.js
```

## Database Schema

The models create the following database tables:
- `api_keys` - API key management
- `request_logs` - Request logging with foreign key to api_keys
- `alerts` - System alerts
- `rate_limit_rules` - Rate limiting configuration
- `service_health` - Service monitoring data

All tables include appropriate indexes for performance optimization.