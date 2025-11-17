package com.apigateway.integration;

import com.apigateway.service.RateLimitService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.http.*;
import org.springframework.test.context.TestPropertySource;

import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@TestPropertySource(properties = {
    "spring.kafka.bootstrap-servers=localhost:9092",
    "spring.redis.host=localhost",
    "spring.redis.port=6379",
    "user.service.url=http://localhost:8081",
    "product.service.url=http://localhost:8082",
    "order.service.url=http://localhost:8083"
})
class LoadTestingIntegrationTest {

    @LocalServerPort
    private int port;

    @Autowired
    private TestRestTemplate restTemplate;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private RateLimitService rateLimitService;

    @Autowired
    private RedisTemplate<String, Object> redisTemplate;

    @Autowired
    private TestDataManager testDataManager;

    private String baseUrl;

    @BeforeEach
    void setUp() throws InterruptedException {
        baseUrl = "http://localhost:" + port;
        
        // Wait for services to be ready
        testDataManager.waitForServicesReady(baseUrl, 30, 1000);
        
        // Clean up any existing test data
        testDataManager.cleanupRedisData();
        testDataManager.resetRateLimits(baseUrl);
    }

    @AfterEach
    void cleanup() {
        testDataManager.cleanupRedisData();
        testDataManager.resetRateLimits(baseUrl);
    }

    @Test
    @DisplayName("Concurrent User Load Test with Rate Limiting")
    void testConcurrentUserLoadWithRateLimiting() throws Exception {
        // Create multiple test users
        int userCount = 5;
        TestDataManager.TestUser[] users = new TestDataManager.TestUser[userCount];
        
        for (int i = 0; i < userCount; i++) {
            users[i] = testDataManager.createTestUser(
                baseUrl,
                "loaduser" + i,
                "loaduser" + i + "@test.com",
                "password123"
            );
        }

        // Create thread pool for concurrent requests
        ExecutorService executor = Executors.newFixedThreadPool(userCount * 2);
        
        // Counters for tracking results
        AtomicInteger successfulRequests = new AtomicInteger(0);
        AtomicInteger rateLimitedRequests = new AtomicInteger(0);
        AtomicInteger errorRequests = new AtomicInteger(0);

        // Submit concurrent requests for each user
        CompletableFuture<Void>[] futures = new CompletableFuture[userCount * 30]; // 30 requests per user
        
        for (int userIndex = 0; userIndex < userCount; userIndex++) {
            final String authToken = users[userIndex].getToken();
            
            for (int requestIndex = 0; requestIndex < 30; requestIndex++) {
                final int futureIndex = userIndex * 30 + requestIndex;
                
                futures[futureIndex] = CompletableFuture.runAsync(() -> {
                    try {
                        HttpHeaders headers = new HttpHeaders();
                        headers.setBearerAuth(authToken);
                        HttpEntity<Void> entity = new HttpEntity<>(headers);

                        ResponseEntity<String> response = restTemplate.exchange(
                            baseUrl + "/api/users/profile", 
                            HttpMethod.GET, 
                            entity, 
                            String.class
                        );

                        if (response.getStatusCode() == HttpStatus.OK) {
                            successfulRequests.incrementAndGet();
                        } else if (response.getStatusCode() == HttpStatus.TOO_MANY_REQUESTS) {
                            rateLimitedRequests.incrementAndGet();
                        } else {
                            errorRequests.incrementAndGet();
                        }
                    } catch (Exception e) {
                        errorRequests.incrementAndGet();
                    }
                }, executor);
            }
        }

        // Wait for all requests to complete
        CompletableFuture.allOf(futures).get(60, TimeUnit.SECONDS);
        executor.shutdown();

        // Verify results
        int totalRequests = successfulRequests.get() + rateLimitedRequests.get() + errorRequests.get();
        assertEquals(userCount * 30, totalRequests, "All requests should be accounted for");
        
        assertTrue(successfulRequests.get() > 0, "Should have some successful requests");
        assertTrue(rateLimitedRequests.get() > 0, "Should have some rate limited requests");
        
        // Most requests should be successful or rate limited, not errors
        assertTrue(errorRequests.get() < totalRequests * 0.1, 
            "Error rate should be less than 10%");

        System.out.println("Load test results:");
        System.out.println("Successful: " + successfulRequests.get());
        System.out.println("Rate Limited: " + rateLimitedRequests.get());
        System.out.println("Errors: " + errorRequests.get());
    }

    @Test
    @DisplayName("Product Service Load Test with Cache Performance")
    void testProductServiceLoadWithCache() throws Exception {
        // Create test user and products
        TestDataManager.TestUser user = testDataManager.createTestUser(
            baseUrl, "cacheuser", "cache@test.com", "password123");
        
        TestDataManager.TestProduct[] products = testDataManager.createMultipleTestProducts(
            baseUrl, user.getToken(), 10);

        // Test concurrent product reads (should benefit from caching)
        ExecutorService executor = Executors.newFixedThreadPool(20);
        
        AtomicInteger cacheHits = new AtomicInteger(0);
        AtomicInteger cacheMisses = new AtomicInteger(0);
        
        // First, warm up the cache
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(user.getToken());
        HttpEntity<Void> entity = new HttpEntity<>(headers);
        
        for (TestDataManager.TestProduct product : products) {
            restTemplate.exchange(
                baseUrl + "/api/products/" + product.getId(),
                HttpMethod.GET,
                entity,
                String.class
            );
        }

        // Now perform concurrent reads
        CompletableFuture<Long>[] futures = new CompletableFuture[100];
        
        for (int i = 0; i < 100; i++) {
            final int productIndex = i % products.length;
            final Long productId = products[productIndex].getId();
            
            futures[i] = CompletableFuture.supplyAsync(() -> {
                try {
                    long startTime = System.currentTimeMillis();
                    
                    ResponseEntity<String> response = restTemplate.exchange(
                        baseUrl + "/api/products/" + productId,
                        HttpMethod.GET,
                        entity,
                        String.class
                    );
                    
                    long responseTime = System.currentTimeMillis() - startTime;
                    
                    if (response.getStatusCode() == HttpStatus.OK) {
                        // Fast responses likely indicate cache hits
                        if (responseTime < 50) {
                            cacheHits.incrementAndGet();
                        } else {
                            cacheMisses.incrementAndGet();
                        }
                    }
                    
                    return responseTime;
                } catch (Exception e) {
                    return -1L;
                }
            }, executor);
        }

        // Wait for completion and calculate average response time
        CompletableFuture.allOf(futures).get(30, TimeUnit.SECONDS);
        
        long totalResponseTime = 0;
        int validResponses = 0;
        
        for (CompletableFuture<Long> future : futures) {
            Long responseTime = future.get();
            if (responseTime > 0) {
                totalResponseTime += responseTime;
                validResponses++;
            }
        }
        
        executor.shutdown();

        // Verify cache performance
        assertTrue(validResponses > 90, "Should have mostly successful responses");
        
        double averageResponseTime = (double) totalResponseTime / validResponses;
        assertTrue(averageResponseTime < 100, 
            "Average response time should be fast due to caching: " + averageResponseTime + "ms");

        System.out.println("Cache performance results:");
        System.out.println("Cache hits (fast responses): " + cacheHits.get());
        System.out.println("Cache misses (slow responses): " + cacheMisses.get());
        System.out.println("Average response time: " + averageResponseTime + "ms");

        // Clean up test products
        for (TestDataManager.TestProduct product : products) {
            testDataManager.deleteTestProduct(baseUrl, user.getToken(), product.getId());
        }
    }

    @Test
    @DisplayName("AI Prediction Simulation and Rate Limit Adaptation")
    void testAIPredictionSimulationAndAdaptation() throws Exception {
        // Step 1: Get baseline rate limits
        ResponseEntity<String> baselineResponse = restTemplate.getForEntity(
            baseUrl + "/admin/rate-limits", String.class);
        
        assertEquals(HttpStatus.OK, baselineResponse.getStatusCode());
        JsonNode baseline = objectMapper.readTree(baselineResponse.getBody());
        int baselineUserLimit = baseline.get("userLimit").asInt();

        // Step 2: Simulate high traffic scenario
        TestDataManager.TestUser user = testDataManager.createTestUser(
            baseUrl, "aiuser", "ai@test.com", "password123");

        // Generate some load to simulate traffic
        ExecutorService loadExecutor = Executors.newFixedThreadPool(5);
        AtomicInteger loadRequests = new AtomicInteger(0);
        
        for (int i = 0; i < 50; i++) {
            loadExecutor.submit(() -> {
                try {
                    HttpHeaders headers = new HttpHeaders();
                    headers.setBearerAuth(user.getToken());
                    HttpEntity<Void> entity = new HttpEntity<>(headers);

                    restTemplate.exchange(
                        baseUrl + "/api/users/profile",
                        HttpMethod.GET,
                        entity,
                        String.class
                    );
                    
                    loadRequests.incrementAndGet();
                } catch (Exception e) {
                    // Ignore individual request failures
                }
            });
        }

        // Wait a bit for load generation
        Thread.sleep(2000);
        loadExecutor.shutdown();

        // Step 3: Simulate AI prediction that suggests higher limits
        Map<String, Object> aiPrediction = new HashMap<>();
        aiPrediction.put("userLimit", baselineUserLimit + 100);
        aiPrediction.put("ipLimit", 100);
        aiPrediction.put("reason", "AI prediction: High traffic expected");

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        HttpEntity<Map<String, Object>> predictionEntity = new HttpEntity<>(aiPrediction, headers);

        ResponseEntity<String> predictionResponse = restTemplate.postForEntity(
            baseUrl + "/admin/rate-limits", predictionEntity, String.class);

        assertEquals(HttpStatus.OK, predictionResponse.getStatusCode());

        // Step 4: Verify new limits are applied
        ResponseEntity<String> updatedResponse = restTemplate.getForEntity(
            baseUrl + "/admin/rate-limits", String.class);
        
        JsonNode updated = objectMapper.readTree(updatedResponse.getBody());
        assertEquals(baselineUserLimit + 100, updated.get("userLimit").asInt());

        // Step 5: Test that new limits allow more requests
        AtomicInteger successfulWithNewLimits = new AtomicInteger(0);
        AtomicInteger rateLimitedWithNewLimits = new AtomicInteger(0);

        ExecutorService testExecutor = Executors.newFixedThreadPool(3);
        
        for (int i = 0; i < baselineUserLimit + 50; i++) {
            testExecutor.submit(() -> {
                try {
                    HttpHeaders testHeaders = new HttpHeaders();
                    testHeaders.setBearerAuth(user.getToken());
                    HttpEntity<Void> entity = new HttpEntity<>(testHeaders);

                    ResponseEntity<String> response = restTemplate.exchange(
                        baseUrl + "/api/users/profile",
                        HttpMethod.GET,
                        entity,
                        String.class
                    );

                    if (response.getStatusCode() == HttpStatus.OK) {
                        successfulWithNewLimits.incrementAndGet();
                    } else if (response.getStatusCode() == HttpStatus.TOO_MANY_REQUESTS) {
                        rateLimitedWithNewLimits.incrementAndGet();
                    }
                } catch (Exception e) {
                    // Ignore individual request failures
                }
            });
        }

        testExecutor.shutdown();
        testExecutor.awaitTermination(30, TimeUnit.SECONDS);

        // Should allow more requests than baseline
        assertTrue(successfulWithNewLimits.get() > baselineUserLimit,
            "Should allow more requests with AI-adjusted limits");

        System.out.println("AI prediction adaptation results:");
        System.out.println("Baseline limit: " + baselineUserLimit);
        System.out.println("New limit: " + (baselineUserLimit + 100));
        System.out.println("Successful requests with new limit: " + successfulWithNewLimits.get());
        System.out.println("Rate limited requests: " + rateLimitedWithNewLimits.get());

        // Step 6: Simulate AI prediction suggesting lower limits (traffic decreased)
        Map<String, Object> lowerPrediction = new HashMap<>();
        lowerPrediction.put("userLimit", baselineUserLimit - 20);
        lowerPrediction.put("ipLimit", 40);
        lowerPrediction.put("reason", "AI prediction: Traffic decreased");

        HttpEntity<Map<String, Object>> lowerEntity = new HttpEntity<>(lowerPrediction, headers);

        ResponseEntity<String> lowerResponse = restTemplate.postForEntity(
            baseUrl + "/admin/rate-limits", lowerEntity, String.class);

        assertEquals(HttpStatus.OK, lowerResponse.getStatusCode());

        // Verify lower limits are applied
        ResponseEntity<String> finalResponse = restTemplate.getForEntity(
            baseUrl + "/admin/rate-limits", String.class);
        
        JsonNode finalLimits = objectMapper.readTree(finalResponse.getBody());
        assertEquals(baselineUserLimit - 20, finalLimits.get("userLimit").asInt());
    }

    @Test
    @DisplayName("Order Processing Under Load")
    void testOrderProcessingUnderLoad() throws Exception {
        // Create test user and products
        TestDataManager.TestUser user = testDataManager.createTestUser(
            baseUrl, "orderuser", "order@test.com", "password123");
        
        TestDataManager.TestProduct product = testDataManager.createTestProduct(
            baseUrl, user.getToken(), "Load Test Product", "For load testing", 99.99, 1000);

        // Test concurrent order creation
        ExecutorService executor = Executors.newFixedThreadPool(10);
        
        AtomicInteger successfulOrders = new AtomicInteger(0);
        AtomicInteger failedOrders = new AtomicInteger(0);
        AtomicInteger stockErrors = new AtomicInteger(0);

        CompletableFuture<Void>[] futures = new CompletableFuture[50];
        
        for (int i = 0; i < 50; i++) {
            futures[i] = CompletableFuture.runAsync(() -> {
                try {
                    TestDataManager.TestOrder order = testDataManager.createTestOrder(
                        baseUrl, user.getToken(), user.getId(), product.getId(), 5, 99.99);
                    
                    if (order != null) {
                        successfulOrders.incrementAndGet();
                    }
                } catch (Exception e) {
                    if (e.getMessage().contains("stock") || e.getMessage().contains("inventory")) {
                        stockErrors.incrementAndGet();
                    } else {
                        failedOrders.incrementAndGet();
                    }
                }
            }, executor);
        }

        // Wait for all orders to complete
        CompletableFuture.allOf(futures).get(60, TimeUnit.SECONDS);
        executor.shutdown();

        // Verify results
        int totalAttempts = successfulOrders.get() + failedOrders.get() + stockErrors.get();
        assertEquals(50, totalAttempts, "All order attempts should be accounted for");
        
        assertTrue(successfulOrders.get() > 0, "Should have some successful orders");
        
        // Stock errors are expected when we run out of inventory
        assertTrue(successfulOrders.get() + stockErrors.get() >= failedOrders.get(),
            "Most failures should be due to stock issues, not system errors");

        System.out.println("Order processing load test results:");
        System.out.println("Successful orders: " + successfulOrders.get());
        System.out.println("Stock errors: " + stockErrors.get());
        System.out.println("Other failures: " + failedOrders.get());

        // Clean up
        testDataManager.deleteTestProduct(baseUrl, user.getToken(), product.getId());
    }
}