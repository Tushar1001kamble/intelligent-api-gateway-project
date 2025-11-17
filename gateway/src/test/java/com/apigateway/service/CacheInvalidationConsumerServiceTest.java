package com.apigateway.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import reactor.core.publisher.Mono;

import java.time.LocalDateTime;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CacheInvalidationConsumerServiceTest {

    @Mock
    private CacheService cacheService;

    private CacheInvalidationConsumerService consumerService;
    private ObjectMapper objectMapper;

    @BeforeEach
    void setUp() {
        objectMapper = new ObjectMapper();
        consumerService = new CacheInvalidationConsumerService(cacheService, objectMapper);
    }

    @Test
    void handleCacheInvalidationEvent_WhenProductUpdate_ShouldInvalidateProduct() throws Exception {
        // Given
        CacheInvalidationConsumerService.CacheInvalidationEvent event = 
                new CacheInvalidationConsumerService.CacheInvalidationEvent();
        event.setEventType("CACHE_INVALIDATION");
        event.setEntityType("PRODUCT");
        event.setEntityId(123L);
        event.setAction("UPDATE");
        event.setTimestamp(LocalDateTime.now());

        String eventJson = objectMapper.writeValueAsString(event);
        when(cacheService.invalidateProduct(123L)).thenReturn(Mono.just(2L));

        // When
        consumerService.handleCacheInvalidationEvent(eventJson, "product.cache.invalidation", 0, 100L);

        // Then
        verify(cacheService).invalidateProduct(123L);
    }

    @Test
    void handleCacheInvalidationEvent_WhenProductDelete_ShouldInvalidateProduct() throws Exception {
        // Given
        CacheInvalidationConsumerService.CacheInvalidationEvent event = 
                new CacheInvalidationConsumerService.CacheInvalidationEvent();
        event.setEventType("CACHE_INVALIDATION");
        event.setEntityType("PRODUCT");
        event.setEntityId(456L);
        event.setAction("DELETE");
        event.setTimestamp(LocalDateTime.now());

        String eventJson = objectMapper.writeValueAsString(event);
        when(cacheService.invalidateProduct(456L)).thenReturn(Mono.just(2L));

        // When
        consumerService.handleCacheInvalidationEvent(eventJson, "product.cache.invalidation", 0, 101L);

        // Then
        verify(cacheService).invalidateProduct(456L);
    }

    @Test
    void handleCacheInvalidationEvent_WhenInvalidateAll_ShouldInvalidateAllProducts() throws Exception {
        // Given
        CacheInvalidationConsumerService.CacheInvalidationEvent event = 
                new CacheInvalidationConsumerService.CacheInvalidationEvent();
        event.setEventType("CACHE_INVALIDATION");
        event.setEntityType("PRODUCT");
        event.setEntityId(null);
        event.setAction("INVALIDATE_ALL");
        event.setTimestamp(LocalDateTime.now());

        String eventJson = objectMapper.writeValueAsString(event);
        when(cacheService.invalidateAllProducts()).thenReturn(Mono.just(5L));

        // When
        consumerService.handleCacheInvalidationEvent(eventJson, "product.cache.invalidation", 0, 102L);

        // Then
        verify(cacheService).invalidateAllProducts();
    }

    @Test
    void handleCacheInvalidationEvent_WhenCategoryUpdate_ShouldInvalidateCategory() throws Exception {
        // Given
        CacheInvalidationConsumerService.CacheInvalidationEvent event = 
                new CacheInvalidationConsumerService.CacheInvalidationEvent();
        event.setEventType("CACHE_INVALIDATION");
        event.setEntityType("CATEGORY");
        event.setEntityId(789L);
        event.setAction("UPDATE");
        event.setTimestamp(LocalDateTime.now());

        String eventJson = objectMapper.writeValueAsString(event);
        when(cacheService.invalidateCategory(789L)).thenReturn(Mono.just(2L));

        // When
        consumerService.handleCacheInvalidationEvent(eventJson, "product.cache.invalidation", 0, 103L);

        // Then
        verify(cacheService).invalidateCategory(789L);
    }

    @Test
    void handleCacheInvalidationEvent_WhenInvalidJson_ShouldNotCallCacheService() {
        // Given
        String invalidJson = "{invalid json}";

        // When
        consumerService.handleCacheInvalidationEvent(invalidJson, "product.cache.invalidation", 0, 104L);

        // Then
        verify(cacheService, never()).invalidateProduct(any());
        verify(cacheService, never()).invalidateCategory(any());
        verify(cacheService, never()).invalidateAllProducts();
    }

    @Test
    void handleCacheInvalidationEvent_WhenUnknownEntityType_ShouldNotCallCacheService() throws Exception {
        // Given
        CacheInvalidationConsumerService.CacheInvalidationEvent event = 
                new CacheInvalidationConsumerService.CacheInvalidationEvent();
        event.setEventType("CACHE_INVALIDATION");
        event.setEntityType("UNKNOWN");
        event.setEntityId(123L);
        event.setAction("UPDATE");
        event.setTimestamp(LocalDateTime.now());

        String eventJson = objectMapper.writeValueAsString(event);

        // When
        consumerService.handleCacheInvalidationEvent(eventJson, "product.cache.invalidation", 0, 105L);

        // Then
        verify(cacheService, never()).invalidateProduct(any());
        verify(cacheService, never()).invalidateCategory(any());
        verify(cacheService, never()).invalidateAllProducts();
    }
}