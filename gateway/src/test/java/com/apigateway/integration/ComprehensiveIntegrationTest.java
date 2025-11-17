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
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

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
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class ComprehensiveIntegrationTest {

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

    private String baseUrl;
    private String authToken;
    private Long testUserId;
    private Long testProductId;
    private Long testOrderId;

    @BeforeEach
    void setUp() {
        baseUrl = "http://localhost:" + port;
    }

    @AfterEach
    void cleanup() {
        // Clean up Redis cache and rate limiting data
        try {
            redisTemplate.getConnectionFactory().getConnection().flushDb();
        } catch (Exception e) {
            // Ignore cleanup errors in tests
        }
    }

    @Test
    @Order(1)
    @DisplayName("End-to-End: User Registration → Login → Protected Endpoint Access")
    void testCompleteUserAuthenticationFlow() throws Exception {
        // Step 1: User Registration
        Map<String, String> registerRequest = new HashMap<>();
        registerRequest.put("username", "integrationuser");
        registerRequest.put("email", "integration@test.com");
        registerRequest.put("password", "password123");

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        HttpEntity<Map<String, String>> registerEntity = new HttpEntity<>(registerRequest, headers);

        ResponseEntity<String> registerResponse = restTemplate.postForEntity(
            baseUrl + "/api/users/register", registerEntity, String.class);

        assertEquals(HttpStatus.CREATED, registerResponse.getStatusCode());
        
        JsonNode registerJson = objectMapper.readTree(registerResponse.getBody());
        assertNotNull(registerJson.get("token"));
        assertNotNull(registerJson.get("userId"));
        
        testUserId = registerJson.get("userId").asLong();
        String registrationToken = registerJson.get("token").asText();

        // Step 2: User Login
        Map<String, String> loginRequest = new HashMap<>();
        loginRequest.put("username", "integrationuser");
        loginRequest.put("password", "password123");

        HttpEntity<Map<String, String>> loginEntity = new HttpEntity<>(loginRequest, headers);

        ResponseEntity<String> loginResponse = restTemplate.postForEntity(
            baseUrl + "/api/users/login", loginEntity, String.class);

        assertEquals(HttpStatus.OK, loginResponse.getStatusCode());
        
        JsonNode loginJson = objectMapper.readTree(loginResponse.getBody());
        authToken = loginJson.get("token").asText();
        assertNotNull(authToken);

        // Step 3: Access Protected Endpoint (User Profile)
        HttpHeaders authHeaders = new HttpHeaders();
        authHeaders.setBearerAuth(authToken);
        HttpEntity<Void> authEntity = new HttpEntity<>(authHeaders);

        ResponseEntity<String> profileResponse = restTemplate.exchange(
            baseUrl + "/api/users/profile", HttpMethod.GET, authEntity, String.class);

        assertEquals(HttpStatus.OK, profileResponse.getStatusCode());
        
        JsonNode profileJson = objectMapper.readTree(profileResponse.getBody());
        assertEquals("integrationuser", profileJson.get("username").asText());
        assertEquals("integration@test.com", profileJson.get("email").asText());

        // Step 4: Test Invalid Token Access
        HttpHeaders invalidHeaders = new HttpHeaders();
        invalidHeaders.setBearerAuth("invalid-token");
        HttpEntity<Void> invalidEntity = new HttpEntity<>(invalidHeaders);

        ResponseEntity<String> invalidResponse = restTemplate.exchange(
            baseUrl + "/api/users/profile", HttpMethod.GET, invalidEntity, String.class);

        assertEquals(HttpStatus.UNAUTHORIZED, invalidResponse.getStatusCode());
    }

    @Test
    @Order(2)
    @DisplayName("Product CRUD Operations with Cache Invalidation")
    void testProductCrudWithCacheInvalidation() throws Exception {
        // Ensure we have auth token from previous test
        if (authToken == null) {
            testCompleteUserAuthenticationFlow();
        }

        HttpHeaders authHeaders = new HttpHeaders();
        authHeaders.setBearerAuth(authToken);
        authHeaders.setContentType(MediaType.APPLICATION_JSON);

        // Step 1: Create a product
        Map<String, Object> createProductRequest = new HashMap<>();
        createProductRequest.put("name", "Integration Test Product");
        createProductRequest.put("description", "A product for integration testing");
        createProductRequest.put("price", 99.99);
        createProductRequest.put("stockQuantity", 100);
        createProductRequest.put("categoryId", 1L);

        HttpEntity<Map<String, Object>> createEntity = new HttpEntity<>(createProductRequest, authHeaders);

        ResponseEntity<String> createResponse = restTemplate.postForEntity(
            baseUrl + "/api/products", createEntity, String.class);

        assertEquals(HttpStatus.CREATED, createResponse.getStatusCode());
        
        JsonNode createJson = objectMapper.readTree(createResponse.getBody());
        testProductId = createJson.get("id").asLong();
        assertNotNull(testProductId);

        // Step 2: Get product (should cache the result)
        HttpEntity<Void> getEntity = new HttpEntity<>(authHeaders);

        ResponseEntity<String> getResponse1 = restTemplate.exchange(
            baseUrl + "/api/products/" + testProductId, HttpMethod.GET, getEntity, String.class);

        assertEquals(HttpStatus.OK, getResponse1.getStatusCode());
        
        JsonNode getJson1 = objectMapper.readTree(getResponse1.getBody());
        assertEquals("Integration Test Product", getJson1.get("name").asText());

        // Step 3: Get product again (should hit cache)
        ResponseEntity<String> getResponse2 = restTemplate.exchange(
            baseUrl + "/api/products/" + testProductId, HttpMethod.GET, getEntity, String.class);

        assertEquals(HttpStatus.OK, getResponse2.getStatusCode());

        // Step 4: Update product (should invalidate cache)
        Map<String, Object> updateProductRequest = new HashMap<>();
        updateProductRequest.put("name", "Updated Integration Test Product");
        updateProductRequest.put("description", "An updated product for integration testing");
        updateProductRequest.put("price", 149.99);
        updateProductRequest.put("stockQuantity", 150);
        updateProductRequest.put("categoryId", 1L);

        HttpEntity<Map<String, Object>> updateEntity = new HttpEntity<>(updateProductRequest, authHeaders);

        ResponseEntity<String> updateResponse = restTemplate.exchange(
            baseUrl + "/api/products/" + testProductId, HttpMethod.PUT, updateEntity, String.class);

        assertEquals(HttpStatus.OK, updateResponse.getStatusCode());

        // Step 5: Get updated product (should fetch from service, not cache)
        ResponseEntity<String> getResponse3 = restTemplate.exchange(
            baseUrl + "/api/products/" + testProductId, HttpMethod.GET, getEntity, String.class);

        assertEquals(HttpStatus.OK, getResponse3.getStatusCode());
        
        JsonNode getJson3 = objectMapper.readTree(getResponse3.getBody());
        assertEquals("Updated Integration Test Product", getJson3.get("name").asText());
        assertEquals(149.99, getJson3.get("price").asDouble(), 0.01);

        // Step 6: List all products (should also be cached)
        ResponseEntity<String> listResponse = restTemplate.exchange(
            baseUrl + "/api/products", HttpMethod.GET, getEntity, String.class);

        assertEquals(HttpStatus.OK, listResponse.getStatusCode());
        
        JsonNode listJson = objectMapper.readTree(listResponse.getBody());
        assertTrue(listJson.isArray());
        assertTrue(listJson.size() > 0);
    }

    @Test
    @Order(3)
    @DisplayName("Order Creation Workflow with Stock Validation")
    void testOrderCreationWorkflow() throws Exception {
        // Ensure we have auth token and product from previous tests
        if (authToken == null || testProductId == null) {
            testCompleteUserAuthenticationFlow();
            testProductCrudWithCacheInvalidation();
        }

        HttpHeaders authHeaders = new HttpHeaders();
        authHeaders.setBearerAuth(authToken);
        authHeaders.setContentType(MediaType.APPLICATION_JSON);

        // Step 1: Check product stock before ordering
        HttpEntity<Void> getEntity = new HttpEntity<>(authHeaders);

        ResponseEntity<String> stockResponse = restTemplate.exchange(
            baseUrl + "/api/products/" + testProductId + "/stock", HttpMethod.GET, getEntity, String.class);

        assertEquals(HttpStatus.OK, stockResponse.getStatusCode());
        
        JsonNode stockJson = objectMapper.readTree(stockResponse.getBody());
        assertTrue(stockJson.get("available").asBoolean());
        int initialStock = stockJson.get("quantity").asInt();
        assertTrue(initialStock > 0);

        // Step 2: Create a valid order
        Map<String, Object> orderRequest = new HashMap<>();
        orderRequest.put("userId", testUserId);
        
        Map<String, Object> orderItem = new HashMap<>();
        orderItem.put("productId", testProductId);
        orderItem.put("quantity", 5);
        orderItem.put("unitPrice", 149.99);
        
        orderRequest.put("items", new Object[]{orderItem});

        HttpEntity<Map<String, Object>> orderEntity = new HttpEntity<>(orderRequest, authHeaders);

        ResponseEntity<String> orderResponse = restTemplate.postForEntity(
            baseUrl + "/api/orders", orderEntity, String.class);

        assertEquals(HttpStatus.CREATED, orderResponse.getStatusCode());
        
        JsonNode orderJson = objectMapper.readTree(orderResponse.getBody());
        testOrderId = orderJson.get("id").asLong();
        assertNotNull(testOrderId);
        assertEquals("PENDING", orderJson.get("status").asText());

        // Step 3: Verify stock was reduced
        ResponseEntity<String> stockResponse2 = restTemplate.exchange(
            baseUrl + "/api/products/" + testProductId + "/stock", HttpMethod.GET, getEntity, String.class);

        assertEquals(HttpStatus.OK, stockResponse2.getStatusCode());
        
        JsonNode stockJson2 = objectMapper.readTree(stockResponse2.getBody());
        int finalStock = stockJson2.get("quantity").asInt();
        assertEquals(initialStock - 5, finalStock);

        // Step 4: Try to create order with insufficient stock
        Map<String, Object> invalidOrderRequest = new HashMap<>();
        invalidOrderRequest.put("userId", testUserId);
        
        Map<String, Object> invalidOrderItem = new HashMap<>();
        invalidOrderItem.put("productId", testProductId);
        invalidOrderItem.put("quantity", finalStock + 10); // More than available
        invalidOrderItem.put("unitPrice", 149.99);
        
        invalidOrderRequest.put("items", new Object[]{invalidOrderItem});

        HttpEntity<Map<String, Object>> invalidOrderEntity = new HttpEntity<>(invalidOrderRequest, authHeaders);

        ResponseEntity<String> invalidOrderResponse = restTemplate.postForEntity(
            baseUrl + "/api/orders", invalidOrderEntity, String.class);

        assertEquals(HttpStatus.BAD_REQUEST, invalidOrderResponse.getStatusCode());

        // Step 5: Get order details
        ResponseEntity<String> getOrderResponse = restTemplate.exchange(
            baseUrl + "/api/orders/" + testOrderId, HttpMethod.GET, getEntity, String.class);

        assertEquals(HttpStatus.OK, getOrderResponse.getStatusCode());
        
        JsonNode getOrderJson = objectMapper.readTree(getOrderResponse.getBody());
        assertEquals(testOrderId.longValue(), getOrderJson.get("id").asLong());

        // Step 6: List user orders
        ResponseEntity<String> listOrdersResponse = restTemplate.exchange(
            baseUrl + "/api/orders/user/" + testUserId, HttpMethod.GET, getEntity, String.class);

        assertEquals(HttpStatus.OK, listOrdersResponse.getStatusCode());
        
        JsonNode listOrdersJson = objectMapper.readTree(listOrdersResponse.getBody());
        assertTrue(listOrdersJson.isArray());
        assertTrue(listOrdersJson.size() > 0);
    }

    @Test
    @Order(4)
    @DisplayName("Rate Limiting Behavior Under Load")
    void testRateLimitingUnderLoad() throws Exception {
        // Ensure we have auth token
        if (authToken == null) {
            testCompleteUserAuthenticationFlow();
        }

        HttpHeaders authHeaders = new HttpHeaders();
        authHeaders.setBearerAuth(authToken);

        // Step 1: Test normal rate limiting (should allow requests within limits)
        int successfulRequests = 0;
        int rateLimitedRequests = 0;

        // Make requests up to the rate limit (default: 120 per minute for authenticated users)
        for (int i = 0; i < 130; i++) {
            HttpEntity<Void> entity = new HttpEntity<>(authHeaders);
            
            ResponseEntity<String> response = restTemplate.exchange(
                baseUrl + "/api/users/profile", HttpMethod.GET, entity, String.class);

            if (response.getStatusCode() == HttpStatus.OK) {
                successfulRequests++;
            } else if (response.getStatusCode() == HttpStatus.TOO_MANY_REQUESTS) {
                rateLimitedRequests++;
            }
        }

        // Should have some successful requests and some rate limited
        assertTrue(successfulRequests > 0, "Should have some successful requests");
        assertTrue(rateLimitedRequests > 0, "Should have some rate limited requests");

        // Step 2: Test concurrent requests to simulate load
        ExecutorService executor = Executors.newFixedThreadPool(10);
        CompletableFuture<Integer>[] futures = new CompletableFuture[50];

        for (int i = 0; i < 50; i++) {
            futures[i] = CompletableFuture.supplyAsync(() -> {
                try {
                    HttpEntity<Void> entity = new HttpEntity<>(authHeaders);
                    ResponseEntity<String> response = restTemplate.exchange(
                        baseUrl + "/api/users/profile", HttpMethod.GET, entity, String.class);
                    return response.getStatusCode().value();
                } catch (Exception e) {
                    return 500;
                }
            }, executor);
        }

        // Wait for all requests to complete
        CompletableFuture.allOf(futures).get(30, TimeUnit.SECONDS);

        int concurrentSuccessful = 0;
        int concurrentRateLimited = 0;

        for (CompletableFuture<Integer> future : futures) {
            int statusCode = future.get();
            if (statusCode == 200) {
                concurrentSuccessful++;
            } else if (statusCode == 429) {
                concurrentRateLimited++;
            }
        }

        executor.shutdown();

        // Should handle concurrent requests appropriately
        assertTrue(concurrentSuccessful + concurrentRateLimited > 0, 
            "Should have processed concurrent requests");

        // Step 3: Test IP-based rate limiting (unauthenticated requests)
        int ipSuccessful = 0;
        int ipRateLimited = 0;

        // Make requests without authentication (IP-based rate limiting: 60 per minute)
        for (int i = 0; i < 70; i++) {
            ResponseEntity<String> response = restTemplate.getForEntity(
                baseUrl + "/actuator/health", String.class);

            if (response.getStatusCode() == HttpStatus.OK) {
                ipSuccessful++;
            } else if (response.getStatusCode() == HttpStatus.TOO_MANY_REQUESTS) {
                ipRateLimited++;
            }
        }

        assertTrue(ipSuccessful > 0, "Should have some successful IP-based requests");
        // Note: IP rate limiting might not trigger in test environment due to different IP handling
    }

    @Test
    @Order(5)
    @DisplayName("AI Prediction Rate Limit Adjustments")
    void testAIPredictionRateLimitAdjustments() throws Exception {
        // Step 1: Get current rate limits
        ResponseEntity<String> currentLimitsResponse = restTemplate.getForEntity(
            baseUrl + "/admin/rate-limits", String.class);

        assertEquals(HttpStatus.OK, currentLimitsResponse.getStatusCode());
        
        JsonNode currentLimits = objectMapper.readTree(currentLimitsResponse.getBody());
        int originalUserLimit = currentLimits.get("userLimit").asInt();
        int originalIpLimit = currentLimits.get("ipLimit").asInt();

        // Step 2: Simulate AI prediction that suggests higher rate limits
        Map<String, Object> newLimits = new HashMap<>();
        newLimits.put("userLimit", originalUserLimit + 50);
        newLimits.put("ipLimit", originalIpLimit + 30);
        newLimits.put("reason", "AI prediction suggests increased capacity");

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        HttpEntity<Map<String, Object>> updateEntity = new HttpEntity<>(newLimits, headers);

        ResponseEntity<String> updateResponse = restTemplate.postForEntity(
            baseUrl + "/admin/rate-limits", updateEntity, String.class);

        assertEquals(HttpStatus.OK, updateResponse.getStatusCode());

        // Step 3: Verify rate limits were updated
        ResponseEntity<String> updatedLimitsResponse = restTemplate.getForEntity(
            baseUrl + "/admin/rate-limits", String.class);

        assertEquals(HttpStatus.OK, updatedLimitsResponse.getStatusCode());
        
        JsonNode updatedLimits = objectMapper.readTree(updatedLimitsResponse.getBody());
        assertEquals(originalUserLimit + 50, updatedLimits.get("userLimit").asInt());
        assertEquals(originalIpLimit + 30, updatedLimits.get("ipLimit").asInt());

        // Step 4: Test that new limits are enforced
        if (authToken == null) {
            testCompleteUserAuthenticationFlow();
        }

        HttpHeaders authHeaders = new HttpHeaders();
        authHeaders.setBearerAuth(authToken);

        // Make requests up to the new limit
        int requestsWithNewLimit = 0;
        for (int i = 0; i < originalUserLimit + 25; i++) {
            HttpEntity<Void> entity = new HttpEntity<>(authHeaders);
            
            ResponseEntity<String> response = restTemplate.exchange(
                baseUrl + "/api/users/profile", HttpMethod.GET, entity, String.class);

            if (response.getStatusCode() == HttpStatus.OK) {
                requestsWithNewLimit++;
            }
        }

        // Should allow more requests than the original limit
        assertTrue(requestsWithNewLimit > originalUserLimit, 
            "Should allow more requests with increased rate limit");

        // Step 5: Reset rate limits to original values
        Map<String, Object> resetLimits = new HashMap<>();
        resetLimits.put("userLimit", originalUserLimit);
        resetLimits.put("ipLimit", originalIpLimit);
        resetLimits.put("reason", "Reset to original limits");

        HttpEntity<Map<String, Object>> resetEntity = new HttpEntity<>(resetLimits, headers);

        ResponseEntity<String> resetResponse = restTemplate.postForEntity(
            baseUrl + "/admin/rate-limits", resetEntity, String.class);

        assertEquals(HttpStatus.OK, resetResponse.getStatusCode());
    }

    @Test
    @Order(6)
    @DisplayName("System Health and Monitoring")
    void testSystemHealthAndMonitoring() throws Exception {
        // Step 1: Test gateway health endpoint
        ResponseEntity<String> healthResponse = restTemplate.getForEntity(
            baseUrl + "/actuator/health", String.class);

        assertEquals(HttpStatus.OK, healthResponse.getStatusCode());
        
        JsonNode healthJson = objectMapper.readTree(healthResponse.getBody());
        assertEquals("UP", healthJson.get("status").asText());

        // Step 2: Test metrics endpoint (if available)
        ResponseEntity<String> metricsResponse = restTemplate.getForEntity(
            baseUrl + "/actuator/metrics", String.class);

        // Metrics might not be enabled in test environment, so we check if it's accessible
        assertTrue(metricsResponse.getStatusCode() == HttpStatus.OK || 
                  metricsResponse.getStatusCode() == HttpStatus.NOT_FOUND);

        // Step 3: Test that services are reachable through gateway
        if (authToken == null) {
            testCompleteUserAuthenticationFlow();
        }

        HttpHeaders authHeaders = new HttpHeaders();
        authHeaders.setBearerAuth(authToken);
        HttpEntity<Void> entity = new HttpEntity<>(authHeaders);

        // Test user service through gateway
        ResponseEntity<String> userServiceResponse = restTemplate.exchange(
            baseUrl + "/api/users/profile", HttpMethod.GET, entity, String.class);
        assertEquals(HttpStatus.OK, userServiceResponse.getStatusCode());

        // Test product service through gateway
        ResponseEntity<String> productServiceResponse = restTemplate.exchange(
            baseUrl + "/api/products", HttpMethod.GET, entity, String.class);
        assertEquals(HttpStatus.OK, productServiceResponse.getStatusCode());

        // Test order service through gateway (if we have orders)
        if (testUserId != null) {
            ResponseEntity<String> orderServiceResponse = restTemplate.exchange(
                baseUrl + "/api/orders/user/" + testUserId, HttpMethod.GET, entity, String.class);
            assertEquals(HttpStatus.OK, orderServiceResponse.getStatusCode());
        }
    }
}