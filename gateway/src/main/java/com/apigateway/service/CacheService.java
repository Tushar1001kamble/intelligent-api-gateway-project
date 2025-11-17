package com.apigateway.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.redis.core.ReactiveRedisTemplate;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

import java.time.Duration;
import java.util.List;

@Service
public class CacheService {
    
    private static final Logger logger = LoggerFactory.getLogger(CacheService.class);
    
    private final ReactiveRedisTemplate<String, String> redisTemplate;
    private final ObjectMapper objectMapper;
    
    // Cache configuration
    private static final String CACHE_PREFIX = "cache:";
    private static final String PRODUCTS_LIST_KEY = CACHE_PREFIX + "products:list";
    private static final String PRODUCT_KEY_PREFIX = CACHE_PREFIX + "products:";
    private static final String CATEGORIES_LIST_KEY = CACHE_PREFIX + "categories:list";
    private static final Duration DEFAULT_TTL = Duration.ofMinutes(15); // 15 minutes TTL
    
    @Autowired
    public CacheService(ReactiveRedisTemplate<String, String> redisTemplate, ObjectMapper objectMapper) {
        this.redisTemplate = redisTemplate;
        this.objectMapper = objectMapper;
    }
    
    /**
     * Get cached response for a given key
     */
    public Mono<String> getCachedResponse(String key) {
        String cacheKey = CACHE_PREFIX + key;
        return redisTemplate.opsForValue()
                .get(cacheKey)
                .doOnNext(value -> logger.debug("Cache HIT for key: {}", cacheKey))
                .doOnError(error -> logger.error("Cache GET error for key: {}", cacheKey, error))
                .onErrorReturn("");
    }
    
    /**
     * Cache a response with TTL
     */
    public Mono<Boolean> cacheResponse(String key, String response) {
        String cacheKey = CACHE_PREFIX + key;
        return redisTemplate.opsForValue()
                .set(cacheKey, response, DEFAULT_TTL)
                .doOnNext(success -> {
                    if (success) {
                        logger.debug("Cache SET successful for key: {}", cacheKey);
                    } else {
                        logger.warn("Cache SET failed for key: {}", cacheKey);
                    }
                })
                .doOnError(error -> logger.error("Cache SET error for key: {}", cacheKey, error))
                .onErrorReturn(false);
    }
    
    /**
     * Cache a response with custom TTL
     */
    public Mono<Boolean> cacheResponse(String key, String response, Duration ttl) {
        String cacheKey = CACHE_PREFIX + key;
        return redisTemplate.opsForValue()
                .set(cacheKey, response, ttl)
                .doOnNext(success -> {
                    if (success) {
                        logger.debug("Cache SET successful for key: {} with TTL: {}", cacheKey, ttl);
                    } else {
                        logger.warn("Cache SET failed for key: {}", cacheKey);
                    }
                })
                .doOnError(error -> logger.error("Cache SET error for key: {}", cacheKey, error))
                .onErrorReturn(false);
    }
    
    /**
     * Invalidate cache for a specific product
     */
    public Mono<Long> invalidateProduct(Long productId) {
        String productKey = PRODUCT_KEY_PREFIX + productId;
        
        return redisTemplate.delete(productKey, PRODUCTS_LIST_KEY)
                .doOnNext(deletedCount -> 
                    logger.info("Invalidated cache for product {}, deleted {} keys", productId, deletedCount))
                .doOnError(error -> 
                    logger.error("Error invalidating cache for product {}", productId, error))
                .onErrorReturn(0L);
    }
    
    /**
     * Invalidate cache for a specific category
     */
    public Mono<Long> invalidateCategory(Long categoryId) {
        // Categories affect product listings, so invalidate products list and categories list
        return redisTemplate.delete(CATEGORIES_LIST_KEY, PRODUCTS_LIST_KEY)
                .doOnNext(deletedCount -> 
                    logger.info("Invalidated cache for category {}, deleted {} keys", categoryId, deletedCount))
                .doOnError(error -> 
                    logger.error("Error invalidating cache for category {}", categoryId, error))
                .onErrorReturn(0L);
    }
    
    /**
     * Invalidate all product-related cache
     */
    public Mono<Long> invalidateAllProducts() {
        return redisTemplate.keys(PRODUCT_KEY_PREFIX + "*")
                .collectList()
                .flatMap(keys -> {
                    // Add the products list key to the deletion list
                    keys.add(PRODUCTS_LIST_KEY);
                    if (keys.isEmpty()) {
                        return Mono.just(0L);
                    }
                    return redisTemplate.delete(keys.toArray(new String[0]));
                })
                .doOnNext(deletedCount -> 
                    logger.info("Invalidated all product cache, deleted {} keys", deletedCount))
                .doOnError(error -> 
                    logger.error("Error invalidating all product cache", error))
                .onErrorReturn(0L);
    }
    
    /**
     * Generate cache key for GET /api/products requests
     */
    public String generateProductsListKey(String queryString) {
        if (queryString == null || queryString.isEmpty()) {
            return "products:list";
        }
        // Include query parameters in cache key for different filtered results
        return "products:list:" + queryString.hashCode();
    }
    
    /**
     * Generate cache key for individual product requests
     */
    public String generateProductKey(String productId) {
        return "products:" + productId;
    }
    
    /**
     * Check if a request path should be cached
     */
    public boolean shouldCache(String method, String path) {
        // Only cache GET requests to /api/products
        return "GET".equalsIgnoreCase(method) && 
               (path.startsWith("/api/products") || path.equals("/api/products"));
    }
    
    /**
     * Check if response should be cached based on status code
     */
    public boolean shouldCacheResponse(int statusCode) {
        // Only cache successful responses
        return statusCode >= 200 && statusCode < 300;
    }
}