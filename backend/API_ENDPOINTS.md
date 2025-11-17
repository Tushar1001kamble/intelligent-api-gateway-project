# API Endpoints Documentation

This document describes the core API endpoints implemented for the Intelligent API Manager Dashboard.

## Base URL
All endpoints are prefixed with `/api`

## Authentication
API key authentication is optional for most endpoints. When provided, the `api_key` should be included in the request body for POST requests or as a query parameter for GET requests.

## Response Format
All responses follow a consistent format:

### Success Response
```json
{
  "success": true,
  "data": { ... },
  "timestamp": "2024-01-15T10:30:00Z"
}
```

### Error Response
```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable error message",
    "details": { ... },
    "timestamp": "2024-01-15T10:30:00Z"
  }
}
```

## Endpoints

### 1. POST /api/ingest
Log API request data for monitoring and analytics.

**Request Body:**
```json
{
  "method": "GET",
  "endpoint": "/api/users",
  "status": 200,
  "latency_ms": 150,
  "api_key": "optional-api-key-string",
  "request_body": "optional request body",
  "response_body": "optional response body"
}
```

**Required Fields:**
- `method`: HTTP method (GET, POST, PUT, DELETE, PATCH, HEAD, OPTIONS)
- `endpoint`: API endpoint path (1-500 characters)
- `status`: HTTP status code (100-599)
- `latency_ms`: Request latency in milliseconds (non-negative integer)

**Optional Fields:**
- `api_key`: API key for client identification (32-255 characters)
- `request_body`: Request payload as string
- `response_body`: Response payload as string

**Response (201):**
```json
{
  "success": true,
  "data": {
    "id": 12345,
    "timestamp": "2024-01-15T10:30:00Z"
  },
  "message": "Request logged successfully"
}
```

**Error Responses:**
- `400`: Validation error or invalid API key
- `500`: Internal server error

### 2. GET /api/requests
Retrieve API request logs with pagination and filtering.

**Query Parameters:**
- `page`: Page number (default: 1)
- `limit`: Records per page (1-1000, default: 50)
- `method`: Filter by HTTP method
- `endpoint`: Filter by endpoint (partial match)
- `status`: Filter by HTTP status code
- `client_name`: Filter by client name (partial match)
- `start_date`: Filter by start date (ISO 8601 format)
- `end_date`: Filter by end date (ISO 8601 format)
- `search`: Search in endpoint and method fields
- `sort_by`: Sort field (timestamp, method, endpoint, status, latency_ms)
- `sort_order`: Sort order (ASC, DESC, default: DESC)

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "id": 12345,
      "method": "GET",
      "endpoint": "/api/users",
      "status": 200,
      "latency_ms": 150,
      "timestamp": "2024-01-15T10:30:00Z",
      "client_name": "Test Client",
      "request_body": "...",
      "response_body": "..."
    }
  ],
  "pagination": {
    "current_page": 1,
    "total_pages": 10,
    "total_records": 500,
    "records_per_page": 50,
    "has_next_page": true,
    "has_prev_page": false
  },
  "filters": {
    "method": null,
    "endpoint": null,
    "status": null,
    "client_name": null,
    "start_date": null,
    "end_date": null,
    "search": null,
    "sort_by": "timestamp",
    "sort_order": "DESC"
  }
}
```

### 3. GET /api/metrics/overview
Get dashboard KPIs including RPS, latency, error rate, and active users.

**Query Parameters:**
- `time_range`: Time range for metrics (15m, 1h, 24h, 7d, default: 15m)

**Response (200):**
```json
{
  "success": true,
  "data": {
    "overview": {
      "rps": 12.5,
      "avg_latency_ms": 150,
      "error_rate_percent": 2.5,
      "active_users": 25,
      "total_requests": 1000,
      "time_range": "15m",
      "period_start": "2024-01-15T10:15:00Z",
      "period_end": "2024-01-15T10:30:00Z"
    },
    "chart_data": [
      {
        "timestamp": "2024-01-15 10:15:00",
        "requests": 45
      }
    ],
    "recent_activity": [
      {
        "method": "GET",
        "endpoint": "/api/users",
        "status": 200,
        "latency_ms": 150,
        "timestamp": "2024-01-15T10:30:00Z",
        "client_name": "Test Client"
      }
    ]
  },
  "timestamp": "2024-01-15T10:30:00Z"
}
```

### 4. GET /api/errors/status
Get error analysis grouped by status code, endpoint, or client.

**Query Parameters:**
- `time_range`: Time range for analysis (15m, 1h, 24h, 7d, default: 1h)
- `group_by`: Grouping field (status, endpoint, client, default: status)

**Response (200):**
```json
{
  "success": true,
  "data": {
    "summary": {
      "total_errors": 50,
      "total_requests": 1000,
      "error_rate_percent": 5.0,
      "time_range": "1h",
      "group_by": "status",
      "period_start": "2024-01-15T09:30:00Z",
      "period_end": "2024-01-15T10:30:00Z"
    },
    "grouped_errors": [
      {
        "status_code": 404,
        "status_category": "Client Error",
        "error_count": 30,
        "avg_latency_ms": 120
      },
      {
        "status_code": 500,
        "status_category": "Server Error",
        "error_count": 20,
        "avg_latency_ms": 200
      }
    ],
    "error_trend": [
      {
        "timestamp": "2024-01-15 10:00:00",
        "error_count": 15
      }
    ],
    "common_patterns": [
      {
        "status_code": 404,
        "endpoint": "/api/users/123",
        "occurrence_count": 25,
        "status_category": "Client Error"
      }
    ]
  },
  "timestamp": "2024-01-15T10:30:00Z"
}
```

## Error Codes

### Validation Errors (400)
- `VALIDATION_ERROR`: Request validation failed
- `INVALID_API_KEY`: Provided API key does not exist

### Server Errors (500)
- `INTERNAL_ERROR`: Internal server error occurred

## Database Compatibility

The API endpoints are designed to work with both MySQL (production) and SQLite (testing) databases. Date formatting functions are automatically selected based on the environment:

- **MySQL**: Uses `DATE_FORMAT()` function
- **SQLite**: Uses `strftime()` function

## Rate Limiting

Rate limiting is implemented using a token bucket algorithm with both global and per-user capabilities. Rate limiting rules can be configured through the management endpoints below.

### Rate Limiting Headers

When rate limiting is active, the following headers are included in responses:

- `X-RateLimit-Limit`: Requests per second limit
- `X-RateLimit-Remaining`: Remaining tokens in bucket
- `X-RateLimit-Reset`: When the bucket will next refill
- `X-RateLimit-Burst`: Maximum burst capacity
- `Retry-After`: Seconds to wait before retrying (on 429 responses)

### 5. GET /api/rate-limits
Get rate limiting configuration and current status.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "rules": [
      {
        "id": 1,
        "path": "/api/users",
        "limitPerSecond": 10,
        "burstCapacity": 20,
        "perUser": true,
        "active": true,
        "createdAt": "2024-01-15T10:30:00Z"
      }
    ],
    "throttlingStats": {
      "totalThrottledToday": 150,
      "totalThrottledLastHour": 25,
      "topThrottledUser": "api-key-123"
    },
    "bucketStatus": {
      "global": {
        "tokens": 15,
        "capacity": 20,
        "refillRate": 10,
        "lastRefill": 1642248600000
      },
      "api-key-123": {
        "tokens": 5,
        "capacity": 20,
        "refillRate": 10,
        "lastRefill": 1642248600000
      }
    }
  },
  "timestamp": "2024-01-15T10:30:00Z"
}
```

### 6. POST /api/rate-limits
Create a new rate limiting rule.

**Request Body:**
```json
{
  "path": "/api/users",
  "limitPerSecond": 10,
  "burstCapacity": 20,
  "perUser": true,
  "active": true
}
```

**Required Fields:**
- `path`: API path to apply rate limiting (1-500 characters)
- `limitPerSecond`: Requests per second limit (1-10,000)
- `burstCapacity`: Maximum burst capacity (1-100,000)

**Optional Fields:**
- `perUser`: Apply per-user rate limiting (default: false)
- `active`: Enable/disable rule (default: true)

**Response (201):**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "path": "/api/users",
    "limitPerSecond": 10,
    "burstCapacity": 20,
    "perUser": true,
    "active": true,
    "createdAt": "2024-01-15T10:30:00Z"
  },
  "timestamp": "2024-01-15T10:30:00Z"
}
```

**Error Responses:**
- `400`: Validation error
- `409`: Rule already exists for path
- `500`: Internal server error

### 7. PUT /api/rate-limits/:id
Update an existing rate limiting rule.

**Request Body:**
```json
{
  "limitPerSecond": 15,
  "burstCapacity": 30,
  "active": false
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "path": "/api/users",
    "limitPerSecond": 15,
    "burstCapacity": 30,
    "perUser": true,
    "active": false,
    "createdAt": "2024-01-15T10:30:00Z"
  },
  "timestamp": "2024-01-15T10:30:00Z"
}
```

**Error Responses:**
- `400`: Validation error
- `404`: Rule not found
- `500`: Internal server error

### 8. DELETE /api/rate-limits/:id
Delete a rate limiting rule.

**Response (200):**
```json
{
  "success": true,
  "message": "Rate limiting rule deleted successfully",
  "timestamp": "2024-01-15T10:30:00Z"
}
```

**Error Responses:**
- `404`: Rule not found
- `500`: Internal server error

### 9. GET /api/rate-limits/stats
Get detailed rate limiting statistics.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "throttling": {
      "totalThrottledToday": 150,
      "totalThrottledLastHour": 25,
      "topThrottledUser": "api-key-123"
    },
    "buckets": {
      "global": {
        "tokens": 15,
        "capacity": 20,
        "refillRate": 10,
        "lastRefill": 1642248600000
      }
    },
    "rules": {
      "active": 3,
      "total": 5
    },
    "globalStatus": {
      "rateLimitingEnabled": true,
      "bucketsActive": 2
    }
  },
  "timestamp": "2024-01-15T10:30:00Z"
}
```

### 10. POST /api/rate-limits/reset
Reset throttling statistics (admin endpoint).

**Response (200):**
```json
{
  "success": true,
  "message": "Rate limiting statistics reset (Note: This endpoint should be secured in production)",
  "timestamp": "2024-01-15T10:30:00Z"
}
```

## Testing

Comprehensive test coverage is provided in `tests/api-endpoints.test.js` including:
- Request validation testing
- Database integration testing
- Error handling testing
- Pagination and filtering testing
- Cross-database compatibility testing

## Performance Considerations

- Database queries use appropriate indexes for optimal performance
- Pagination limits prevent excessive data retrieval
- Date range filtering reduces query scope
- Aggregation queries are optimized for large datasets
##
 Traffic Analysis Endpoints

### 11. GET /api/traffic
Retrieve traffic analysis data with various grouping and filtering options.

**Query Parameters:**
- `time_range`: Time range for analysis (15min, 1hour, 1day, 7days, 30days, default: 1hour)
- `start_date`: Custom start date (ISO 8601 format)
- `end_date`: Custom end date (ISO 8601 format)
- `group_by`: Grouping field (endpoint, client, hour, day, default: endpoint)
- `limit`: Maximum records to return (1-100, default: 20)

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "endpoint": "/api/users",
      "request_count": 150,
      "avg_latency": 125,
      "first_request": "2024-01-15T09:30:00Z",
      "last_request": "2024-01-15T10:30:00Z"
    }
  ],
  "metadata": {
    "group_by": "endpoint",
    "time_range": "1hour",
    "start_date": "2024-01-15T09:30:00Z",
    "end_date": "2024-01-15T10:30:00Z",
    "total_records": 5,
    "limit": 20
  }
}
```

### 12. GET /api/traffic/top-clients
Get top clients by request volume with error statistics.

**Query Parameters:**
- `time_range`: Time range for analysis (15min, 1hour, 1day, 7days, 30days, default: 1day)
- `limit`: Maximum clients to return (1-50, default: 10)

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "client_name": "Mobile App",
      "request_count": 1250,
      "avg_latency": 145,
      "error_count": 25,
      "error_rate": 2.0
    }
  ],
  "metadata": {
    "time_range": "1day",
    "start_time": "2024-01-14T10:30:00Z",
    "end_time": "2024-01-15T10:30:00Z",
    "limit": 10
  }
}
```

### 13. GET /api/traffic/peak-times
Get peak traffic times analysis with heatmap data.

**Query Parameters:**
- `time_range`: Time range for analysis (1day, 7days, 30days, default: 7days)
- `granularity`: Time granularity (hour, day, default: hour)

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "time_period": "2024-01-15 14:00:00",
      "request_count": 450,
      "avg_latency": 135
    }
  ],
  "statistics": {
    "total_requests": 5000,
    "avg_requests_per_period": 125,
    "peak_period": {
      "time_period": "2024-01-15 14:00:00",
      "request_count": 450,
      "avg_latency": 135
    },
    "total_periods": 40
  },
  "metadata": {
    "time_range": "7days",
    "granularity": "hour",
    "start_time": "2024-01-08T10:30:00Z",
    "end_time": "2024-01-15T10:30:00Z"
  }
}
```

## Advanced Logging Endpoints

### 14. GET /api/logs
Retrieve detailed request logs with advanced filtering and search capabilities.

**Query Parameters:**
- `page`: Page number (default: 1)
- `limit`: Records per page (1-1000, default: 50)
- `method`: Filter by HTTP method
- `endpoint`: Filter by endpoint (partial match)
- `status`: Filter by specific HTTP status code
- `status_range`: Filter by status range (2xx, 3xx, 4xx, 5xx)
- `client_name`: Filter by client name (partial match)
- `start_date`: Filter by start date (ISO 8601 format)
- `end_date`: Filter by end date (ISO 8601 format)
- `min_latency`: Minimum latency filter (milliseconds)
- `max_latency`: Maximum latency filter (milliseconds)
- `search`: Search term for multiple fields
- `search_fields`: Comma-separated fields to search (endpoint,method,request_body,response_body,client_name)
- `sort_by`: Sort field (timestamp, method, endpoint, status, latency_ms, client_name)
- `sort_order`: Sort order (ASC, DESC, default: DESC)
- `include_body`: Include request/response bodies (true/false, default: false)
- `export_format`: Export format (json, csv) - returns file download

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "id": 12345,
      "method": "POST",
      "endpoint": "/api/users",
      "status": 201,
      "latency_ms": 180,
      "timestamp": "2024-01-15T10:30:00Z",
      "client_name": "Mobile App",
      "api_key": "api-key-123",
      "request_body": "{\"name\":\"John\"}",
      "response_body": "{\"id\":123,\"name\":\"John\"}"
    }
  ],
  "pagination": {
    "current_page": 1,
    "total_pages": 25,
    "total_records": 1250,
    "records_per_page": 50,
    "has_next_page": true,
    "has_prev_page": false
  },
  "filters": {
    "method": null,
    "endpoint": null,
    "status": null,
    "status_range": null,
    "client_name": null,
    "start_date": null,
    "end_date": null,
    "min_latency": null,
    "max_latency": null,
    "search": null,
    "search_fields": "endpoint,method",
    "sort_by": "timestamp",
    "sort_order": "DESC",
    "include_body": false
  }
}
```

### 15. GET /api/logs/search
Advanced full-text search endpoint with relevance scoring.

**Query Parameters:**
- `q`: Search query (required, 1-255 characters)
- `fields`: Comma-separated fields to search (endpoint,method,request_body,response_body,client_name)
- `limit`: Maximum results to return (1-100, default: 50)

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "id": 12345,
      "method": "GET",
      "endpoint": "/api/users/search",
      "status": 200,
      "latency_ms": 150,
      "timestamp": "2024-01-15T10:30:00Z",
      "client_name": "Web App",
      "request_body": "{\"query\":\"john\"}",
      "response_body": "{\"users\":[{\"id\":123,\"name\":\"John\"}]}",
      "relevance_score": 15
    }
  ],
  "search_metadata": {
    "query": "john",
    "fields": ["endpoint", "method", "request_body", "response_body"],
    "total_results": 25,
    "limit": 50
  }
}
```

## Export Functionality

### CSV Export
When using `export_format=csv`, the response will be a CSV file download with headers:
- Content-Type: `text/csv`
- Content-Disposition: `attachment; filename="api-logs-YYYY-MM-DD.csv"`

### JSON Export
When using `export_format=json`, the response will be a JSON file download with:
- Content-Type: `application/json`
- Content-Disposition: `attachment; filename="api-logs-YYYY-MM-DD.json"`

## Search Relevance Scoring

The search functionality uses a relevance scoring system:
- **Exact match**: 10 points
- **Starts with query**: 5 points
- **Contains query**: 2 points

Results are automatically sorted by relevance score in descending order.

## Database Optimization

All traffic and logging endpoints include optimized database queries with:
- Proper indexing on timestamp, endpoint, status, and api_key_id fields
- Efficient aggregation queries for analytics
- Database-agnostic date functions for cross-platform compatibility
- Query result limiting to prevent performance issues

## Service Health Monitoring Endpoints

### 16. GET /api/service-health
Retrieve service health status information for all monitored services.

**Query Parameters:**
- `status`: Filter by service status (up, down, warning)
- `service_name`: Filter by service name (partial match)

**Response (200):**
```json
{
  "summary": {
    "total_services": 5,
    "up_services": 3,
    "down_services": 1,
    "warning_services": 1,
    "average_uptime": 95.5,
    "average_latency": 150
  },
  "services": [
    {
      "id": 1,
      "service_name": "api-gateway",
      "status": "up",
      "uptime": 99.5,
      "latency_avg": 120,
      "last_checked": "2024-01-15T10:30:00Z"
    },
    {
      "id": 2,
      "service_name": "database",
      "status": "warning",
      "uptime": 95.2,
      "latency_avg": 300,
      "last_checked": "2024-01-15T10:29:30Z"
    }
  ]
}
```

### 17. GET /api/service-health/:serviceName
Get detailed health information for a specific service.

**Response (200):**
```json
{
  "id": 1,
  "service_name": "api-gateway",
  "status": "up",
  "uptime": 99.5,
  "latency_avg": 120,
  "last_checked": "2024-01-15T10:30:00Z"
}
```

**Error Responses:**
- `404`: Service not found

## Alert Management Endpoints

### 18. GET /api/alerts
Retrieve alerts with filtering and pagination capabilities.

**Query Parameters:**
- `type`: Filter by alert type (error_rate, latency_spike, traffic_spike, service_down)
- `resolved`: Filter by resolved status (true, false)
- `limit`: Records per page (1-100, default: 50)
- `offset`: Records to skip (default: 0)
- `sort_by`: Sort field (created_at, type, resolved, default: created_at)
- `sort_order`: Sort order (ASC, DESC, default: DESC)

**Response (200):**
```json
{
  "summary": {
    "total_alerts": 25,
    "unresolved_alerts": 8,
    "alerts_by_type": {
      "error_rate": 3,
      "latency_spike": 2,
      "traffic_spike": 2,
      "service_down": 1
    }
  },
  "pagination": {
    "total": 25,
    "limit": 50,
    "offset": 0,
    "has_more": false
  },
  "alerts": [
    {
      "id": 1,
      "type": "error_rate",
      "message": "High error rate detected: 15% (75/500 requests in last 5 minutes)",
      "created_at": "2024-01-15T10:25:00Z",
      "resolved": false
    },
    {
      "id": 2,
      "type": "latency_spike",
      "message": "Latency spike detected: 2000ms average (3x baseline of 667ms)",
      "created_at": "2024-01-15T10:20:00Z",
      "resolved": true
    }
  ]
}
```

### 19. PUT /api/alerts/:id/resolve
Mark a specific alert as resolved.

**Response (200):**
```json
{
  "message": "Alert marked as resolved",
  "alert": {
    "id": 1,
    "type": "error_rate",
    "message": "High error rate detected: 15%",
    "created_at": "2024-01-15T10:25:00Z",
    "resolved": true
  }
}
```

**Error Responses:**
- `404`: Alert not found
- `400`: Alert already resolved

### 20. GET /api/alerts/recent
Get recent unresolved alerts from the last 24 hours.

**Response (200):**
```json
{
  "alerts": [
    {
      "id": 1,
      "type": "service_down",
      "message": "Service 'api-gateway' is down",
      "created_at": "2024-01-15T10:25:00Z",
      "resolved": false
    }
  ]
}
```

## Background Services

The API includes automated background services for monitoring and alerting:

### Health Check Service
- Monitors service availability every 30 seconds
- Checks HTTP endpoints and database connectivity
- Calculates uptime using exponential moving average
- Generates service_down alerts for failed services
- Generates latency_spike alerts for high response times (>5000ms)

### Anomaly Detection Service
- Runs every 2 minutes to detect anomalies
- **Error Rate Detection**: Alerts when error rate exceeds 5% (warning) or 10% (critical)
- **Latency Spike Detection**: Alerts when latency exceeds 3x baseline or 5000ms absolute
- **Traffic Spike Detection**: Alerts when traffic exceeds 5x baseline with minimum 100 requests
- Uses cooldown periods to prevent alert spam

### Alert Service
- Manages alert generation with cooldown periods
- Provides alert resolution and statistics
- Supports different alert severities (CRITICAL, HIGH, MEDIUM, LOW)
- Includes cleanup functionality for old resolved alerts

## Alert Types and Thresholds

### Error Rate Alerts
- **Warning**: 5% error rate
- **Critical**: 10% error rate
- **Cooldown**: 10 minutes

### Latency Spike Alerts
- **Threshold**: 3x baseline latency or 5000ms absolute
- **Cooldown**: 5 minutes

### Traffic Spike Alerts
- **Threshold**: 5x baseline traffic with minimum 100 requests
- **Cooldown**: 15 minutes

### Service Down Alerts
- **Threshold**: HTTP request failure or database connection failure
- **Cooldown**: 2 minutes

## Error Handling

All endpoints include comprehensive error handling with specific error codes:
- `VALIDATION_ERROR`: Invalid query parameters or request data
- `INTERNAL_ERROR`: Database or server errors
- `SERVICE_HEALTH_ERROR`: Service health monitoring errors
- `ALERTS_ERROR`: Alert management errors
- `SERVICE_NOT_FOUND`: Requested service not found
- `ALERT_NOT_FOUND`: Requested alert not found
- `ALERT_ALREADY_RESOLVED`: Alert is already resolved
- Detailed validation messages for parameter errors
- Consistent error response format across all endpoints

## API Key Management Endpoints

### 21. POST /api/keys
Create a new API key for client authentication and rate limiting.

**Request Body:**
```json
{
  "client_name": "Mobile App Client",
  "rate_limit": 1500
}
```

**Required Fields:**
- `client_name`: Client identifier (1-255 characters)

**Optional Fields:**
- `rate_limit`: Requests per second limit for this key (1-1,000,000, default: 1000)

**Response (201):**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "api_key": "a1b2c3d4e5f6789012345678901234567890123456789012345678901234567890123456",
    "client_name": "Mobile App Client",
    "rate_limit": 1500,
    "created_at": "2024-01-15T10:30:00Z"
  },
  "message": "API key created successfully"
}
```

**Error Responses:**
- `400`: Validation error (invalid client_name or rate_limit)
- `409`: Duplicate API key (extremely rare due to cryptographic generation)
- `500`: Key generation failure or internal server error

### 22. GET /api/keys
List all API keys with pagination and search capabilities.

**Query Parameters:**
- `page`: Page number (default: 1)
- `limit`: Records per page (1-100, default: 20)
- `search`: Search term for client names (partial match)

**Response (200):**
```json
{
  "success": true,
  "data": {
    "keys": [
      {
        "id": 1,
        "api_key": "a1b2c3d4e5f6789012345678901234567890123456789012345678901234567890123456",
        "client_name": "Mobile App Client",
        "rate_limit": 1500,
        "created_at": "2024-01-15T10:30:00Z"
      }
    ],
    "pagination": {
      "current_page": 1,
      "total_pages": 3,
      "total_count": 25,
      "per_page": 20,
      "has_next_page": true,
      "has_prev_page": false
    }
  }
}
```

### 23. GET /api/keys/:id
Get detailed information about a specific API key including usage statistics.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "api_key": "a1b2c3d4e5f6789012345678901234567890123456789012345678901234567890123456",
    "client_name": "Mobile App Client",
    "rate_limit": 1500,
    "created_at": "2024-01-15T10:30:00Z",
    "usage_stats": {
      "total_requests": 15420,
      "requests_last_24h": 1250,
      "requests_last_hour": 85
    }
  }
}
```

**Error Responses:**
- `400`: Invalid key ID format
- `404`: API key not found

### 24. PUT /api/keys/:id
Update an existing API key's client name and rate limit.

**Request Body:**
```json
{
  "client_name": "Updated Mobile App Client",
  "rate_limit": 2000
}
```

**Required Fields:**
- `client_name`: Updated client identifier (1-255 characters)
- `rate_limit`: Updated requests per second limit (1-1,000,000)

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "api_key": "a1b2c3d4e5f6789012345678901234567890123456789012345678901234567890123456",
    "client_name": "Updated Mobile App Client",
    "rate_limit": 2000,
    "created_at": "2024-01-15T10:30:00Z"
  },
  "message": "API key updated successfully"
}
```

**Error Responses:**
- `400`: Validation error or invalid key ID
- `404`: API key not found
- `500`: Internal server error

### 25. DELETE /api/keys/:id
Revoke (delete) an API key permanently.

**Response (200):**
```json
{
  "success": true,
  "message": "API key revoked successfully"
}
```

**Error Responses:**
- `400`: Invalid key ID format
- `404`: API key not found
- `500`: Internal server error

## API Key Authentication

API keys can be provided in multiple ways for authentication:

### Header Authentication (Recommended)
```http
X-API-Key: a1b2c3d4e5f6789012345678901234567890123456789012345678901234567890123456
```

### Bearer Token Authentication
```http
Authorization: Bearer a1b2c3d4e5f6789012345678901234567890123456789012345678901234567890123456
```

### Query Parameter Authentication
```http
GET /api/endpoint?api_key=a1b2c3d4e5f6789012345678901234567890123456789012345678901234567890123456
```

### Request Body Authentication (POST/PUT requests)
```json
{
  "api_key": "a1b2c3d4e5f6789012345678901234567890123456789012345678901234567890123456",
  "other_data": "..."
}
```

## API Key Format and Security

### Key Generation
- API keys are generated using cryptographically secure random bytes
- Each key is 64 characters long (256-bit entropy)
- Keys use hexadecimal encoding (0-9, a-f)
- Uniqueness is enforced at the database level

### Key Validation
- Keys must be exactly 64 characters
- Keys must contain only hexadecimal characters (0-9, a-f)
- Keys are case-insensitive but stored in lowercase
- Invalid format keys are rejected with `INVALID_API_KEY_FORMAT` error

### Rate Limiting Integration
- Each API key has an individual rate limit setting
- Rate limiting uses the key's specific limit or global rules (whichever is more restrictive)
- Keys are used to identify clients for per-user rate limiting
- Revoked keys are immediately blocked from making requests

## API Key Error Codes

### Authentication Errors (401)
- `MISSING_API_KEY`: No API key provided when required
- `INVALID_API_KEY_FORMAT`: API key format is invalid (not 64-character hex)
- `INVALID_API_KEY`: API key does not exist or has been revoked

### Management Errors (400/404/409/500)
- `VALIDATION_ERROR`: Invalid request data for key management
- `KEY_NOT_FOUND`: Requested API key does not exist
- `DUPLICATE_KEY`: API key already exists (rare)
- `KEY_GENERATION_ERROR`: Failed to generate unique API key
- `INTERNAL_ERROR`: Database or server error during key operations

## Usage Statistics

The API key system tracks usage statistics for each key:
- **Total Requests**: All-time request count for the key
- **Requests Last 24h**: Request count in the last 24 hours
- **Requests Last Hour**: Request count in the last hour

These statistics are updated in real-time as requests are processed and are available through the key details endpoint.