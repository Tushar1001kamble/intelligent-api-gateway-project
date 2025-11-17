# Intelligent Caching Implementation

## Overview

The API Gateway implements intelligent caching for GET requests to `/api/products/**` endpoints using Redis as the cache store. The caching system includes automatic cache invalidation based on events from the Product Service.

## Architecture

### Components

1. **CacheService**: Core service for cache operations (get, set, invalidate)
2. **CachingFilter**: Global filter that intercepts requests and implements cache-first logic
3. **CacheInvalidationConsumerService**: Kafka consumer that handles cache invalidation events

### Cache Flow

```
1. Request → CachingFilter
2. Check if cacheable (GET /api/products/*)
3. Generate cache key
4. Try Redis cache
5. If HIT: Return cached response
6. If MISS: Forward to service → Cache response → Return
```

## Cache Keys

- **Products List**: `cache:products:list` or `cache:products:list:{queryHash}`
- **Individual Product**: `cache:products:{productId}`
- **Categories List**: `cache:categories:list`

## TTL Configuration

- Default TTL: 15 minutes
- Configurable via `cache.default-ttl` property
- Products TTL: Configurable via `cache.products.ttl`

## Cache Invalidation

### Events Processed

The gateway consumes events from `product.cache.invalidation` topic:

```json
{
  "eventType": "CACHE_INVALIDATION",
  "entityType": "PRODUCT|CATEGORY", 
  "entityId": 123,
  "action": "UPDATE|DELETE|INVALIDATE_ALL",
  "timestamp": "2025-11-02T14:05:12"
}
```

### Invalidation Logic

- **Product UPDATE/DELETE**: Invalidates specific product + products list
- **Category UPDATE/DELETE**: Invalidates categories list + products list  
- **INVALIDATE_ALL**: Removes all product-related cache entries

## Configuration

### Application Properties

```yaml
cache:
  enabled: true
  default-ttl: PT15M
  redis:
    key-prefix: "cache:"
  products:
    ttl: PT15M
```

### Redis Configuration

- Uses `ReactiveRedisTemplate<String, String>`
- String serialization for keys and values
- Connection pooling via Lettuce

## Performance Benefits

1. **Reduced Latency**: Cache hits return in ~1-2ms vs ~50-100ms service calls
2. **Lower Load**: Reduces backend service load for frequently accessed data
3. **Scalability**: Handles traffic spikes with cached responses

## Monitoring

### Cache Headers

- `X-Cache-Status: HIT` - Response served from cache
- `X-Cache-Status: MISS` - Response fetched from service and cached

### Metrics

Cache performance can be monitored via:
- Redis INFO commands
- Application logs (cache hit/miss rates)
- Response time metrics

## Error Handling

- **Redis Unavailable**: Falls back to service calls
- **Serialization Errors**: Logs error and proceeds without caching
- **Kafka Consumer Errors**: Uses dead letter queue pattern

## Testing

### Unit Tests

- `CacheServiceTest`: Tests core cache operations
- `CachingFilterTest`: Tests filter logic and cache integration
- `CacheInvalidationConsumerServiceTest`: Tests event processing

### Integration Testing

Test cache behavior with:
1. GET /api/products (should cache)
2. Product update via Product Service (should invalidate)
3. Subsequent GET /api/products (should be cache miss)

## Future Enhancements

1. **Cache Warming**: Pre-populate cache with popular products
2. **Smart TTL**: Dynamic TTL based on product popularity
3. **Cache Compression**: Compress large responses
4. **Multi-level Caching**: Add application-level cache layer