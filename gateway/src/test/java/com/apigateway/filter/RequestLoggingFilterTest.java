package com.apigateway.filter;

import com.apigateway.service.JwtService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.http.server.reactive.ServerHttpResponse;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.mock.http.server.reactive.MockServerHttpRequest;
import org.springframework.mock.web.server.MockServerWebExchange;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;
import reactor.test.StepVerifier;

import java.net.InetSocketAddress;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class RequestLoggingFilterTest {

    @Mock
    private KafkaTemplate<String, String> kafkaTemplate;

    @Mock
    private JwtService jwtService;

    @Mock
    private ObjectMapper objectMapper;

    @Mock
    private GatewayFilterChain chain;

    @InjectMocks
    private RequestLoggingFilter requestLoggingFilter;

    private ServerWebExchange exchange;

    @BeforeEach
    void setUp() {
        ServerHttpRequest request = MockServerHttpRequest
                .method(HttpMethod.GET, "/api/products")
                .remoteAddress(new InetSocketAddress("192.168.1.1", 8080))
                .header("User-Agent", "Test-Agent")
                .build();

        exchange = MockServerWebExchange.from(request);
        exchange.getResponse().setStatusCode(HttpStatus.OK);
    }

    @Test
    void filter_SuccessfulRequest_LogsToKafka() throws Exception {
        // Arrange
        when(chain.filter(any(ServerWebExchange.class))).thenReturn(Mono.empty());
        when(objectMapper.writeValueAsString(any())).thenReturn("{}");
        when(kafkaTemplate.send(anyString(), anyString(), anyString())).thenReturn(null);

        // Act
        Mono<Void> result = requestLoggingFilter.filter(exchange, chain);

        // Assert
        StepVerifier.create(result)
                .verifyComplete();

        verify(kafkaTemplate).send(eq("gateway.requests"), anyString(), anyString());
    }

    @Test
    void filter_WithJwtToken_ExtractsUserId() throws Exception {
        // Arrange
        ServerHttpRequest requestWithAuth = MockServerHttpRequest
                .method(HttpMethod.GET, "/api/products")
                .header("Authorization", "Bearer valid-jwt-token")
                .remoteAddress(new InetSocketAddress("192.168.1.1", 8080))
                .build();

        ServerWebExchange exchangeWithAuth = MockServerWebExchange.from(requestWithAuth);
        exchangeWithAuth.getResponse().setStatusCode(HttpStatus.OK);

        when(chain.filter(any(ServerWebExchange.class))).thenReturn(Mono.empty());
        when(jwtService.validateToken("valid-jwt-token")).thenReturn(true);
        when(jwtService.extractUserId("valid-jwt-token")).thenReturn("user123");
        when(objectMapper.writeValueAsString(any())).thenReturn("{}");
        when(kafkaTemplate.send(anyString(), anyString(), anyString())).thenReturn(null);

        // Act
        Mono<Void> result = requestLoggingFilter.filter(exchangeWithAuth, chain);

        // Assert
        StepVerifier.create(result)
                .verifyComplete();

        verify(jwtService).validateToken("valid-jwt-token");
        verify(jwtService).extractUserId("valid-jwt-token");
        verify(kafkaTemplate).send(eq("gateway.requests"), anyString(), anyString());
    }

    @Test
    void filter_KafkaError_DoesNotFailRequest() throws Exception {
        // Arrange
        when(chain.filter(any(ServerWebExchange.class))).thenReturn(Mono.empty());
        when(objectMapper.writeValueAsString(any())).thenThrow(new RuntimeException("Kafka error"));

        // Act
        Mono<Void> result = requestLoggingFilter.filter(exchange, chain);

        // Assert - Should complete successfully even with Kafka error
        StepVerifier.create(result)
                .verifyComplete();
    }

    @Test
    void getOrder_ReturnsCorrectOrder() {
        // Act & Assert
        assert requestLoggingFilter.getOrder() == 100;
    }
}