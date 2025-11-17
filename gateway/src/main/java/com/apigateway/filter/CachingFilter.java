package com.apigateway.filter;

import com.apigateway.service.CacheService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.core.io.buffer.DataBuffer;
import org.springframework.core.io.buffer.DataBufferFactory;
import org.springframework.core.io.buffer.DataBufferUtils;
import org.springframework.core.io.buffer.DefaultDataBufferFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.http.server.reactive.ServerHttpResponse;
import org.springframework.http.server.reactive.ServerHttpResponseDecorator;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.nio.charset.StandardCharsets;

@Component
public class CachingFilter implements GlobalFilter, Ordered {
    
    private static final Logger logger = LoggerFactory.getLogger(CachingFilter.class);
    
    private final CacheService cacheService;
    private final DataBufferFactory dataBufferFactory = new DefaultDataBufferFactory();
    
    @Autowired
    public CachingFilter(CacheService cacheService) {
        this.cacheService = cacheService;
    }
    
    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        ServerHttpRequest request = exchange.getRequest();
        String method = request.getMethod().name();
        String path = request.getPath().value();
        
        // Only process cacheable requests
        if (!cacheService.shouldCache(method, path)) {
            return chain.filter(exchange);
        }
        
        // Generate cache key
        String queryString = request.getURI().getQuery();
        String cacheKey = cacheService.generateProductsListKey(queryString);
        
        // Try to get from cache first
        return cacheService.getCachedResponse(cacheKey)
                .flatMap(cachedResponse -> {
                    if (cachedResponse != null && !cachedResponse.isEmpty()) {
                        // Cache hit - return cached response
                        logger.debug("Cache HIT for request: {} {}", method, path);
                        return returnCachedResponse(exchange, cachedResponse);
                    } else {
                        // Cache miss - proceed with request and cache response
                        logger.debug("Cache MISS for request: {} {}", method, path);
                        return handleCacheMiss(exchange, chain, cacheKey);
                    }
                })
                .onErrorResume(error -> {
                    logger.error("Cache error for request: {} {}", method, path, error);
                    // On cache error, proceed with normal request
                    return chain.filter(exchange);
                });
    }
    
    private Mono<Void> returnCachedResponse(ServerWebExchange exchange, String cachedResponse) {
        ServerHttpResponse response = exchange.getResponse();
        
        // Set response headers
        response.setStatusCode(HttpStatus.OK);
        response.getHeaders().add("Content-Type", "application/json");
        response.getHeaders().add("X-Cache-Status", "HIT");
        
        // Write cached response
        DataBuffer buffer = dataBufferFactory.wrap(cachedResponse.getBytes(StandardCharsets.UTF_8));
        return response.writeWith(Mono.just(buffer));
    }
    
    private Mono<Void> handleCacheMiss(ServerWebExchange exchange, GatewayFilterChain chain, String cacheKey) {
        ServerHttpResponse originalResponse = exchange.getResponse();
        
        // Create a response decorator to capture the response body
        ServerHttpResponseDecorator decoratedResponse = new ServerHttpResponseDecorator(originalResponse) {
            @Override
            public Mono<Void> writeWith(org.reactivestreams.Publisher<? extends DataBuffer> body) {
                if (body instanceof Flux) {
                    Flux<? extends DataBuffer> fluxBody = (Flux<? extends DataBuffer>) body;
                    
                    return super.writeWith(fluxBody.buffer().map(dataBuffers -> {
                        // Combine all data buffers into one
                        DataBufferFactory dataBufferFactory = new DefaultDataBufferFactory();
                        DataBuffer joinedBuffer = dataBufferFactory.join(dataBuffers);
                        
                        // Extract response body as string
                        byte[] content = new byte[joinedBuffer.readableByteCount()];
                        joinedBuffer.read(content);
                        DataBufferUtils.release(joinedBuffer);
                        
                        String responseBody = new String(content, StandardCharsets.UTF_8);
                        
                        // Cache the response if it's successful
                        HttpStatus statusCode = getStatusCode();
                        if (statusCode != null && cacheService.shouldCacheResponse(statusCode.value())) {
                            cacheService.cacheResponse(cacheKey, responseBody)
                                    .subscribe(
                                            success -> {
                                                if (success) {
                                                    logger.debug("Successfully cached response for key: {}", cacheKey);
                                                } else {
                                                    logger.warn("Failed to cache response for key: {}", cacheKey);
                                                }
                                            },
                                            error -> logger.error("Error caching response for key: {}", cacheKey, error)
                                    );
                            
                            // Add cache status header
                            getHeaders().add("X-Cache-Status", "MISS");
                        }
                        
                        // Return the original content
                        return dataBufferFactory.wrap(content);
                    }));
                }
                return super.writeWith(body);
            }
        };
        
        // Continue with the decorated response
        return chain.filter(exchange.mutate().response(decoratedResponse).build());
    }
    
    @Override
    public int getOrder() {
        // Run after authentication but before rate limiting
        return -1;
    }
}