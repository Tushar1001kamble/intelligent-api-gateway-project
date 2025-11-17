# Redis-backed Rate Limiting Implementation

## Overview

This implementation provides a production-ready rate limiting system using Redis and the token bucket algorithm with Lua scripts for atomic operations.

## Features

- **Token Bucket Algorithm**: Smooth rate limiting with burst capacity
- **Atomic Operations**: Redis Lua scripts ensure thread-safe operations
- **Dual Rate Limiting**: Per-IP and per-user limits
- **Dynamic Updates**: Real-time rate limit adjustments via admin API
- **Fail-Safe Design**: Allows requests on Redis errors for availability
- **Comprehensive Monitoring**: Rate limit status and metrics endpoints

## Default Rate Limits

- **IP-based**: 60 requests per minute (1 request per second refill rate)
- **User-based**: 120 requests per minute (2 requests per second refill rate)

## Architecture

### Components

1. **RateLimitService**: Core service handling Redis operations
2. **RateLimitingFilter**: Gateway filter integrating with request processing
3. **AdminController**: REST endpoints for rate limit management
4. **RedisConfig**: Redis configuration and Lua script setup

### Token Bucket Algorithm

The implementation uses a token bucket with the following parameters:
- **Capacity**: Maximum number of tokens (rate limit)
- **Refill Rate**: Tokens added per second
- **Current Tokens**: Available tokens for consumption

### Lua Script Logic

```lua
-- Atomic token bucket operations
1. Get current bucket state (tokens, last_refill_timestamp)
2. Calculate elapsed time since last refill
3. Add tokens based on elapsed time and refill rate
4. Check if enough tokens available for request
5. If yes: consume tokens and allow request
6. If no: deny request and return -1
7. Update bucket state with new values
```

## API Endpoints

### Update Rate Limits
```http
POST /admin/rate-limits
Content-Type: application/json

{
  "type": "ip|user",
  "identifier": "192.168.1.1|user123",
  "newLimit": 100
}
```

### Get Rate Limit Status
```http
GET /admin/rate-limits?type=ip&identifier=192.168.1.1
```

### Get System Status
```http
GET /admin/rate-limits/status
```

## Configuration

### Application Properties
```yaml
rate-limiting:
  enabled: true
  default-limits:
    ip-per-minute: 60
    user-per-minute: 120
  redis:
    key-prefix: "rate:"
    expiration-multiplier: 2
```

### Redis Keys
- IP limits: `rate:ip:{ip_address}`
- User limits: `rate:user:{user_id}`

### Key Structure
```json
{
  "tokens": 45,
  "last_refill_ts": 1699012345678,
  "capacity": 60,
  "refill_rate_per_sec": 1.0
}
```

## Integration with Gateway

### Filter Order
1. JWT Authentication Filter (order: -100)
2. Rate Limiting Filter (order: -1)
3. Request Logging Filter (order: 0)

### Request Flow
1. Extract client IP and user ID (if authenticated)
2. Check IP-based rate limit
3. If authenticated, check user-based rate limit
4. If either limit exceeded, return 429 Too Many Requests
5. If allowed, add rate limit headers and continue

### Response Headers
- `X-RateLimit-IP-Limit`: IP rate limit
- `X-RateLimit-User-Limit`: User rate limit
- `X-RateLimit-IP`: Client IP address
- `X-RateLimit-User-ID`: User ID (if authenticated)
- `X-RateLimit-Exceeded`: Set to "true" when limit exceeded

## Error Handling

### Rate Limit Exceeded (429)
```json
{
  "error": "RATE_LIMIT_EXCEEDED",
  "message": "IP rate limit exceeded",
  "timestamp": "2025-11-02T14:05:12.345Z"
}
```

### Redis Connection Failure
- Logs error and allows request (fail-open for availability)
- Monitoring should alert on Redis connectivity issues

## Monitoring and Metrics

### Key Metrics
- Rate limit hit rate per IP/user
- Redis operation latency
- Rate limit effectiveness
- Token bucket utilization

### Health Checks
- Redis connectivity
- Lua script execution
- Rate limit filter performance

## AI Integration Ready

The system is designed to integrate with AI predictions:
- Dynamic rate limit updates via admin API
- Real-time adjustments based on traffic predictions
- Feedback loop for rate limit effectiveness

## Testing

### Unit Tests
- Token bucket logic validation
- Redis script execution
- Error handling scenarios

### Integration Tests
- Gateway filter integration
- End-to-end rate limiting flow
- Admin API functionality

### Load Testing
```bash
# Test rate limiting under load
for i in {1..100}; do
  curl -H "Authorization: Bearer $JWT_TOKEN" \
       http://localhost:8080/api/products &
done
```

## Performance Considerations

### Redis Optimization
- Connection pooling configured
- Lua scripts minimize round trips
- Key expiration prevents memory leaks

### Scalability
- Stateless design allows horizontal scaling
- Redis cluster support for high availability
- Efficient key structure for fast lookups

## Security Considerations

- IP extraction handles proxy headers (X-Forwarded-For)
- Rate limits prevent DDoS and abuse
- Admin endpoints should be secured in production
- Fail-safe design maintains availability