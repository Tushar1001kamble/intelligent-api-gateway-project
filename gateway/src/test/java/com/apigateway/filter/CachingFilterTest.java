package com.apigateway.filter;

import com.apigateway.service.CacheService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.mock.http.server.reactive.MockServerHttpRequest;
import org.springframework.mock.web.server.MockServerWebExchange;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;
import reactor.test.StepVerifier;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CachingFilterTest {

    @Mock
    private CacheService cacheService;

    @Mock
    private GatewayFilterChain chain;

    private CachingFilter cachingFilter;

    @BeforeEach
    void setUp() {
        cachingFilter = new CachingFilter(cacheService);
    }

    @Test
    void filter_WhenNonCacheableRequest_ShouldProceedWithoutCaching() {
        // Given
        MockServerHttpRequest request = MockServerHttpRequest
                .method(HttpMethod.POST, "/api/users")
                .build();
        ServerWebExchange exchange = MockServerWebExchange.from(request);
        
        when(cacheService.shouldCache("POST", "/api/users")).thenReturn(false);
        when(chain.filter(exchange)).thenReturn(Mono.empty());

        // When & Then
        StepVerifier.create(cachingFilter.filter(exchange, chain))
                .verifyComplete();

        verify(chain).filter(exchange);
        verify(cacheService, never()).getCachedResponse(anyString());
    }

    @Test
    void filter_WhenCacheableRequestWithCacheHit_ShouldReturnCachedResponse() {
        // Given
        MockServerHttpRequest request = MockServerHttpRequest
                .method(HttpMethod.GET, "/api/products")
                .build();
        ServerWebExchange exchange = MockServerWebExchange.from(request);
        
        String cachedResponse = "{\"products\":[{\"id\":1,\"name\":\"Test Product\"}]}";
        
        when(cacheService.shouldCache("GET", "/api/products")).thenReturn(true);
        when(cacheService.generateProductsListKey(null)).thenReturn("products:list");
        when(cacheService.getCachedResponse("products:list")).thenReturn(Mono.just(cachedResponse));

        // When & Then
        StepVerifier.create(cachingFilter.filter(exchange, chain))
                .verifyComplete();

        // Verify cache was checked
        verify(cacheService).getCachedResponse("products:list");
        verify(chain, never()).filter(any());
        
        // Verify response status and headers
        assertEquals(HttpStatus.OK, exchange.getResponse().getStatusCode());
        assertEquals("HIT", exchange.getResponse().getHeaders().getFirst("X-Cache-Status"));
    }

    @Test
    void filter_WhenCacheableRequestWithCacheMiss_ShouldProceedWithRequest() {
        // Given
        MockServerHttpRequest request = MockServerHttpRequest
                .method(HttpMethod.GET, "/api/products")
                .build();
        ServerWebExchange exchange = MockServerWebExchange.from(request);
        
        when(cacheService.shouldCache("GET", "/api/products")).thenReturn(true);
        when(cacheService.generateProductsListKey(null)).thenReturn("products:list");
        when(cacheService.getCachedResponse("products:list")).thenReturn(Mono.just(""));
        when(chain.filter(any())).thenReturn(Mono.empty());

        // When & Then
        StepVerifier.create(cachingFilter.filter(exchange, chain))
                .verifyComplete();

        // Verify cache was checked and request proceeded
        verify(cacheService).getCachedResponse("products:list");
        verify(chain).filter(any());
    }

    @Test
    void filter_WhenCacheError_ShouldProceedWithRequest() {
        // Given
        MockServerHttpRequest request = MockServerHttpRequest
                .method(HttpMethod.GET, "/api/products")
                .build();
        ServerWebExchange exchange = MockServerWebExchange.from(request);
        
        when(cacheService.shouldCache("GET", "/api/products")).thenReturn(true);
        when(cacheService.generateProductsListKey(null)).thenReturn("products:list");
        when(cacheService.getCachedResponse("products:list")).thenReturn(Mono.error(new RuntimeException("Redis error")));
        when(chain.filter(exchange)).thenReturn(Mono.empty());

        // When & Then
        StepVerifier.create(cachingFilter.filter(exchange, chain))
                .verifyComplete();

        // Verify fallback to normal request processing
        verify(chain).filter(exchange);
    }

    @Test
    void getOrder_ShouldReturnCorrectOrder() {
        // When
        int order = cachingFilter.getOrder();

        // Then
        assertEquals(-1, order);
    }
}