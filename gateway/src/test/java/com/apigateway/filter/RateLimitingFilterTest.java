package com.apigateway.filter;

import com.apigateway.service.RateLimitService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.http.HttpStatus;
import org.springframework.mock.http.server.reactive.MockServerHttpRequest;
import org.springframework.mock.web.server.MockServerWebExchange;
import reactor.core.publisher.Mono;
import reactor.test.StepVerifier;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RateLimitingFilterTest {

    @Mock
    private RateLimitService rateLimitService;

    @Mock
    private GatewayFilterChain filterChain;

    private RateLimitingFilter rateLimitingFilter;

    @BeforeEach
    void setUp() {
        rateLimitingFilter = new RateLimitingFilter(rateLimitService);
    }

    @Test
    void testFilter_WhenRateLimitAllowed_ShouldContinueChain() {
        // Setup
        MockServerHttpRequest request = MockServerHttpRequest
                .get("/api/products")
                .remoteAddress("192.168.1.1", 8080)
                .build();
        MockServerWebExchange exchange = MockServerWebExchange.from(request);

        when(rateLimitService.isAllowedForIp(anyString())).thenReturn(Mono.just(true));
        when(filterChain.filter(exchange)).thenReturn(Mono.empty());

        // Execute and verify
        StepVerifier.create(rateLimitingFilter.filter(exchange, filterChain))
                .verifyComplete();
    }

    @Test
    void testFilter_WhenIpRateLimitExceeded_ShouldReturn429() {
        // Setup
        MockServerHttpRequest request = MockServerHttpRequest
                .get("/api/products")
                .remoteAddress("192.168.1.1", 8080)
                .build();
        MockServerWebExchange exchange = MockServerWebExchange.from(request);

        when(rateLimitService.isAllowedForIp(anyString())).thenReturn(Mono.just(false));

        // Execute
        StepVerifier.create(rateLimitingFilter.filter(exchange, filterChain))
                .verifyComplete();

        // Verify response
        assertEquals(HttpStatus.TOO_MANY_REQUESTS, exchange.getResponse().getStatusCode());
    }

    @Test
    void testFilter_WhenAdminEndpoint_ShouldSkipRateLimit() {
        // Setup
        MockServerHttpRequest request = MockServerHttpRequest
                .get("/admin/rate-limits")
                .remoteAddress("192.168.1.1", 8080)
                .build();
        MockServerWebExchange exchange = MockServerWebExchange.from(request);

        when(filterChain.filter(exchange)).thenReturn(Mono.empty());

        // Execute and verify - should not call rate limit service
        StepVerifier.create(rateLimitingFilter.filter(exchange, filterChain))
                .verifyComplete();
    }

    @Test
    void testFilter_WhenHealthEndpoint_ShouldSkipRateLimit() {
        // Setup
        MockServerHttpRequest request = MockServerHttpRequest
                .get("/actuator/health")
                .remoteAddress("192.168.1.1", 8080)
                .build();
        MockServerWebExchange exchange = MockServerWebExchange.from(request);

        when(filterChain.filter(exchange)).thenReturn(Mono.empty());

        // Execute and verify - should not call rate limit service
        StepVerifier.create(rateLimitingFilter.filter(exchange, filterChain))
                .verifyComplete();
    }
}