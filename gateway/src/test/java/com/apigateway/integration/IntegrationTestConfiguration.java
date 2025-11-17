package com.apigateway.integration;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.data.redis.core.RedisTemplate;

/**
 * Test configuration for integration tests
 */
@TestConfiguration
public class IntegrationTestConfiguration {

    @Bean
    @Primary
    public TestDataManager testDataManager(TestRestTemplate restTemplate, 
                                         ObjectMapper objectMapper,
                                         RedisTemplate<String, Object> redisTemplate) {
        return new TestDataManager(restTemplate, objectMapper, redisTemplate);
    }
}