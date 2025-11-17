package com.apigateway.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.redis.core.ReactiveRedisTemplate;
import org.springframework.data.redis.core.ReactiveValueOperations;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import reactor.test.StepVerifier;

import java.time.Duration;
import java.util.Arrays;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CacheServiceTest {

    @Mock
    private ReactiveRedisTemplate<String, String> redisTemplate;

    @Mock
    private ReactiveValueOperations<String, String> valueOperations;

    private CacheService cacheService;
    private ObjectMapper objectMapper;

    @BeforeEach
    void setUp() {
        objectMapper = new ObjectMapper();
        cacheService = new CacheService(redisTemplate, objectMapper);
        when(redisTemplate.opsForValue()).thenReturn(valueOperations);
    }

    @Test
    void getCachedResponse_WhenCacheHit_ShouldReturnCachedValue() {
        // Given
        String key = "products:list";
        String cachedValue = "{\"products\":[]}";
        when(valueOperations.get("cache:" + key)).thenReturn(Mono.just(cachedValue));

        // When & Then
        StepVerifier.create(cacheService.getCachedResponse(key))
                .expectNext(cachedValue)
                .verifyComplete();
    }

    @Test
    void getCachedResponse_WhenCacheMiss_ShouldReturnEmpty() {
        // Given
        String key = "products:list";
        when(valueOperations.get("cache:" + key)).thenReturn(Mono.empty());

        // When & Then
        StepVerifier.create(cacheService.getCachedResponse(key))
                .expectNext("")
                .verifyComplete();
    }

    @Test
    void cacheResponse_WhenSuccessful_ShouldReturnTrue() {
        // Given
        String key = "products:list";
        String response = "{\"products\":[]}";
        when(valueOperations.set(eq("cache:" + key), eq(response), any(Duration.class)))
                .thenReturn(Mono.just(true));

        // When & Then
        StepVerifier.create(cacheService.cacheResponse(key, response))
                .expectNext(true)
                .verifyComplete();
    }

    @Test
    void invalidateProduct_ShouldDeleteProductAndListKeys() {
        // Given
        Long productId = 123L;
        when(redisTemplate.delete("cache:products:123", "cache:products:list"))
                .thenReturn(Mono.just(2L));

        // When & Then
        StepVerifier.create(cacheService.invalidateProduct(productId))
                .expectNext(2L)
                .verifyComplete();
    }

    @Test
    void invalidateAllProducts_ShouldDeleteAllProductKeys() {
        // Given
        when(redisTemplate.keys("cache:products:*"))
                .thenReturn(Flux.fromIterable(Arrays.asList("cache:products:1", "cache:products:2")));
        when(redisTemplate.delete("cache:products:1", "cache:products:2", "cache:products:list"))
                .thenReturn(Mono.just(3L));

        // When & Then
        StepVerifier.create(cacheService.invalidateAllProducts())
                .expectNext(3L)
                .verifyComplete();
    }

    @Test
    void shouldCache_WhenGetProducts_ShouldReturnTrue() {
        // When & Then
        assertTrue(cacheService.shouldCache("GET", "/api/products"));
        assertTrue(cacheService.shouldCache("GET", "/api/products/123"));
    }

    @Test
    void shouldCache_WhenNotGetOrNotProducts_ShouldReturnFalse() {
        // When & Then
        assertFalse(cacheService.shouldCache("POST", "/api/products"));
        assertFalse(cacheService.shouldCache("GET", "/api/users"));
        assertFalse(cacheService.shouldCache("PUT", "/api/products/123"));
    }

    @Test
    void shouldCacheResponse_WhenSuccessStatus_ShouldReturnTrue() {
        // When & Then
        assertTrue(cacheService.shouldCacheResponse(200));
        assertTrue(cacheService.shouldCacheResponse(201));
        assertTrue(cacheService.shouldCacheResponse(299));
    }

    @Test
    void shouldCacheResponse_WhenErrorStatus_ShouldReturnFalse() {
        // When & Then
        assertFalse(cacheService.shouldCacheResponse(400));
        assertFalse(cacheService.shouldCacheResponse(404));
        assertFalse(cacheService.shouldCacheResponse(500));
    }

    @Test
    void generateProductsListKey_WithoutQuery_ShouldReturnBasicKey() {
        // When
        String key = cacheService.generateProductsListKey(null);

        // Then
        assertEquals("products:list", key);
    }

    @Test
    void generateProductsListKey_WithQuery_ShouldIncludeQueryHash() {
        // When
        String key = cacheService.generateProductsListKey("category=electronics&sort=name");

        // Then
        assertTrue(key.startsWith("products:list:"));
        assertNotEquals("products:list", key);
    }

    @Test
    void generateProductKey_ShouldReturnCorrectKey() {
        // When
        String key = cacheService.generateProductKey("123");

        // Then
        assertEquals("products:123", key);
    }
}