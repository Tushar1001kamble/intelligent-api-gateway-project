package com.apigateway.filter;

import com.apigateway.service.RateLimitService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.http.HttpStatus;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.http.server.reactive.ServerHttpResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import java.net.InetSocketAddress;
import java.util.Optional;

@Component
public class RateLimitingFilter implements GlobalFilter, Ordered {

    private static final Logger logger = LoggerFactory.getLogger(RateLimitingFilter.class);
    
    private final RateLimitService rateLimitService;

    @Autowired
    public RateLimitingFilter(RateLimitService rateLimitService) {
        this.rateLimitService = rateLimitService;
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        ServerHttpRequest request = exchange.getRequest();
        ServerHttpResponse response = exchange.getResponse();

        // Skip rate limiting for admin endpoints and health checks
        String path = request.getPath().value();
        if (path.startsWith("/admin") || path.startsWith("/actuator")) {
            return chain.filter(exchange);
        }

        // Extract IP address
        String clientIp = getClientIpAddress(request);
        
        // Extract user ID from JWT token if present
        String userId = extractUserIdFromRequest(exchange);

        logger.debug("Rate limiting check for IP: {} and User: {}", clientIp, userId);

        // Check IP-based rate limit first
        return rateLimitService.isAllowedForIp(clientIp)
                .flatMap(ipAllowed -> {
                    if (!ipAllowed) {
                        logger.warn("IP rate limit exceeded for: {}", clientIp);
                        return handleRateLimitExceeded(response, "IP rate limit exceeded");
                    }

                    // If user is authenticated, also check user-based rate limit
                    if (userId != null && !userId.isEmpty()) {
                        return rateLimitService.isAllowedForUser(userId)
                                .flatMap(userAllowed -> {
                                    if (!userAllowed) {
                                        logger.warn("User rate limit exceeded for: {}", userId);
                                        return handleRateLimitExceeded(response, "User rate limit exceeded");
                                    }
                                    
                                    // Both limits passed, continue with request
                                    addRateLimitHeaders(response, clientIp, userId);
                                    return chain.filter(exchange);
                                });
                    } else {
                        // Only IP limit applies for unauthenticated requests
                        addRateLimitHeaders(response, clientIp, null);
                        return chain.filter(exchange);
                    }
                })
                .onErrorResume(throwable -> {
                    logger.error("Error during rate limiting check", throwable);
                    // On error, allow request to proceed (fail open for availability)
                    return chain.filter(exchange);
                });
    }

    private String getClientIpAddress(ServerHttpRequest request) {
        // Check X-Forwarded-For header first (for load balancers/proxies)
        String xForwardedFor = request.getHeaders().getFirst("X-Forwarded-For");
        if (xForwardedFor != null && !xForwardedFor.isEmpty()) {
            // Take the first IP in the chain
            return xForwardedFor.split(",")[0].trim();
        }

        // Check X-Real-IP header
        String xRealIp = request.getHeaders().getFirst("X-Real-IP");
        if (xRealIp != null && !xRealIp.isEmpty()) {
            return xRealIp;
        }

        // Fall back to remote address
        InetSocketAddress remoteAddress = request.getRemoteAddress();
        return remoteAddress != null ? remoteAddress.getAddress().getHostAddress() : "unknown";
    }

    private String extractUserIdFromRequest(ServerWebExchange exchange) {
        // Try to get user ID from exchange attributes (set by JWT filter)
        return exchange.getAttribute("userId");
    }

    private Mono<Void> handleRateLimitExceeded(ServerHttpResponse response, String message) {
        response.setStatusCode(HttpStatus.TOO_MANY_REQUESTS);
        response.getHeaders().add("Content-Type", "application/json");
        response.getHeaders().add("X-RateLimit-Exceeded", "true");
        
        String body = String.format("""
            {
                "error": "RATE_LIMIT_EXCEEDED",
                "message": "%s",
                "timestamp": "%s"
            }
            """, message, java.time.Instant.now().toString());

        return response.writeWith(
            Mono.just(response.bufferFactory().wrap(body.getBytes()))
        );
    }

    private void addRateLimitHeaders(ServerHttpResponse response, String clientIp, String userId) {
        // Add rate limit information headers for client awareness
        response.getHeaders().add("X-RateLimit-IP-Limit", "60");
        response.getHeaders().add("X-RateLimit-User-Limit", "120");
        
        if (userId != null) {
            response.getHeaders().add("X-RateLimit-User-ID", userId);
        }
        response.getHeaders().add("X-RateLimit-IP", clientIp);
    }

    @Override
    public int getOrder() {
        // Run after JWT authentication filter but before request logging
        return -1;
    }
}