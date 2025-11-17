package com.apigateway.filter;

import com.apigateway.model.GatewayRequestEvent;
import com.apigateway.service.JwtService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import java.time.Instant;
import java.util.UUID;

@Component
public class RequestLoggingFilter implements GlobalFilter, Ordered {

    @Autowired
    private KafkaTemplate<String, String> kafkaTemplate;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private ObjectMapper objectMapper;

    private static final String KAFKA_TOPIC = "gateway.requests";

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        ServerHttpRequest request = exchange.getRequest();
        long startTime = System.currentTimeMillis();
        String requestId = UUID.randomUUID().toString();

        // Add request ID to headers for tracing
        ServerHttpRequest modifiedRequest = request.mutate()
                .header("X-Request-Id", requestId)
                .build();

        return chain.filter(exchange.mutate().request(modifiedRequest).build())
                .doFinally(signalType -> {
                    long endTime = System.currentTimeMillis();
                    long latency = endTime - startTime;

                    // Create request log event
                    GatewayRequestEvent event = createRequestEvent(
                            modifiedRequest, 
                            exchange.getResponse().getStatusCode().value(),
                            latency,
                            requestId
                    );

                    // Send to Kafka asynchronously
                    try {
                        String eventJson = objectMapper.writeValueAsString(event);
                        kafkaTemplate.send(KAFKA_TOPIC, requestId, eventJson);
                    } catch (Exception e) {
                        // Log error but don't fail the request
                        System.err.println("Failed to send request log to Kafka: " + e.getMessage());
                    }
                });
    }

    private GatewayRequestEvent createRequestEvent(ServerHttpRequest request, int status, long latency, String requestId) {
        GatewayRequestEvent event = new GatewayRequestEvent();
        event.setTimestamp(Instant.now().toString());
        event.setRequestId(requestId);
        event.setIp(getClientIp(request));
        event.setRoute(request.getURI().getPath());
        event.setMethod(request.getMethod().name());
        event.setStatus(status);
        event.setLatencyMs(latency);
        event.setUserAgent(request.getHeaders().getFirst("User-Agent"));

        // Extract user information from JWT if present
        String authHeader = request.getHeaders().getFirst("Authorization");
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            try {
                String token = authHeader.substring(7);
                if (jwtService.validateToken(token)) {
                    event.setUserId(jwtService.extractUserId(token));
                }
            } catch (Exception e) {
                // Ignore JWT parsing errors for logging
            }
        }

        return event;
    }

    private String getClientIp(ServerHttpRequest request) {
        String xForwardedFor = request.getHeaders().getFirst("X-Forwarded-For");
        if (xForwardedFor != null && !xForwardedFor.isEmpty()) {
            return xForwardedFor.split(",")[0].trim();
        }
        
        String xRealIp = request.getHeaders().getFirst("X-Real-IP");
        if (xRealIp != null && !xRealIp.isEmpty()) {
            return xRealIp;
        }
        
        return request.getRemoteAddress() != null ? 
                request.getRemoteAddress().getAddress().getHostAddress() : "unknown";
    }

    @Override
    public int getOrder() {
        return 100; // Execute after authentication filter
    }
}