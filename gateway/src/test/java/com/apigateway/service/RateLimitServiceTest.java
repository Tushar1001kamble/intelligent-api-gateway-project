package com.apigateway.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.redis.core.ReactiveRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import reactor.core.publisher.Mono;
import reactor.test.StepVerifier;

import java.util.Collections;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RateLimitServiceTest {

    @Mock
    private ReactiveRedisTemplate<String, String> redisTemplate;

    @Mock
    private DefaultRedisScript<Long> rateLimitScript;

    private RateLimitService rateLimitService;

    @BeforeEach
    void setUp() {
        rateLimitService = new RateLimitService(redisTemplate, rateLimitScript);
    }

    @Test
    void testIsAllowedForIp_WhenTokensAvailable_ShouldReturnTrue() {
        // Mock Redis script execution returning positive value (tokens remaining)
        when(redisTemplate.execute(eq(rateLimitScript), anyList(), anyString(), anyString(), anyString(), anyString()))
                .thenReturn(Mono.just(59L)); // 59 tokens remaining

        StepVerifier.create(rateLimitService.isAllowedForIp("192.168.1.1"))
                .expectNext(true)
                .verifyComplete();
    }

    @Test
    void testIsAllowedForIp_WhenRateLimitExceeded_ShouldReturnFalse() {
        // Mock Redis script execution returning -1 (rate limit exceeded)
        when(redisTemplate.execute(eq(rateLimitScript), anyList(), anyString(), anyString(), anyString(), anyString()))
                .thenReturn(Mono.just(-1L));

        StepVerifier.create(rateLimitService.isAllowedForIp("192.168.1.1"))
                .expectNext(false)
                .verifyComplete();
    }

    @Test
    void testIsAllowedForUser_WhenTokensAvailable_ShouldReturnTrue() {
        // Mock Redis script execution returning positive value
        when(redisTemplate.execute(eq(rateLimitScript), anyList(), anyString(), anyString(), anyString(), anyString()))
                .thenReturn(Mono.just(119L)); // 119 tokens remaining

        StepVerifier.create(rateLimitService.isAllowedForUser("user123"))
                .expectNext(true)
                .verifyComplete();
    }

    @Test
    void testIsAllowedForUser_WhenRateLimitExceeded_ShouldReturnFalse() {
        // Mock Redis script execution returning -1 (rate limit exceeded)
        when(redisTemplate.execute(eq(rateLimitScript), anyList(), anyString(), anyString(), anyString(), anyString()))
                .thenReturn(Mono.just(-1L));

        StepVerifier.create(rateLimitService.isAllowedForUser("user123"))
                .expectNext(false)
                .verifyComplete();
    }

    @Test
    void testCheckRateLimit_OnRedisError_ShouldReturnFalse() {
        // Mock Redis error
        when(redisTemplate.execute(eq(rateLimitScript), anyList(), anyString(), anyString(), anyString(), anyString()))
                .thenReturn(Mono.error(new RuntimeException("Redis connection failed")));

        StepVerifier.create(rateLimitService.checkRateLimit("test:key", 100, 1.0))
                .expectNext(false) // Should fail safe
                .verifyComplete();
    }
}