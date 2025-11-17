package com.apigateway.integration;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.http.*;
import org.springframework.stereotype.Component;

import java.util.HashMap;
import java.util.Map;

/**
 * Utility class for managing test data across integration tests
 */
@Component
public class TestDataManager {

    private final TestRestTemplate restTemplate;
    private final ObjectMapper objectMapper;
    private final RedisTemplate<String, Object> redisTemplate;

    public TestDataManager(TestRestTemplate restTemplate, 
                          ObjectMapper objectMapper,
                          RedisTemplate<String, Object> redisTemplate) {
        this.restTemplate = restTemplate;
        this.objectMapper = objectMapper;
        this.redisTemplate = redisTemplate;
    }

    /**
     * Creates a test user and returns authentication token
     */
    public TestUser createTestUser(String baseUrl, String username, String email, String password) throws Exception {
        Map<String, String> registerRequest = new HashMap<>();
        registerRequest.put("username", username);
        registerRequest.put("email", email);
        registerRequest.put("password", password);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        HttpEntity<Map<String, String>> entity = new HttpEntity<>(registerRequest, headers);

        ResponseEntity<String> response = restTemplate.postForEntity(
            baseUrl + "/api/users/register", entity, String.class);

        if (response.getStatusCode() != HttpStatus.CREATED) {
            throw new RuntimeException("Failed to create test user: " + response.getBody());
        }

        JsonNode json = objectMapper.readTree(response.getBody());
        return new TestUser(
            json.get("userId").asLong(),
            username,
            email,
            json.get("token").asText()
        );
    }

    /**
     * Creates a test product and returns product details
     */
    public TestProduct createTestProduct(String baseUrl, String authToken, 
                                       String name, String description, 
                                       double price, int stockQuantity) throws Exception {
        Map<String, Object> productRequest = new HashMap<>();
        productRequest.put("name", name);
        productRequest.put("description", description);
        productRequest.put("price", price);
        productRequest.put("stockQuantity", stockQuantity);
        productRequest.put("categoryId", 1L); // Default category

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setBearerAuth(authToken);
        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(productRequest, headers);

        ResponseEntity<String> response = restTemplate.postForEntity(
            baseUrl + "/api/products", entity, String.class);

        if (response.getStatusCode() != HttpStatus.CREATED) {
            throw new RuntimeException("Failed to create test product: " + response.getBody());
        }

        JsonNode json = objectMapper.readTree(response.getBody());
        return new TestProduct(
            json.get("id").asLong(),
            name,
            description,
            price,
            stockQuantity
        );
    }

    /**
     * Creates a test order and returns order details
     */
    public TestOrder createTestOrder(String baseUrl, String authToken, 
                                   Long userId, Long productId, 
                                   int quantity, double unitPrice) throws Exception {
        Map<String, Object> orderRequest = new HashMap<>();
        orderRequest.put("userId", userId);
        
        Map<String, Object> orderItem = new HashMap<>();
        orderItem.put("productId", productId);
        orderItem.put("quantity", quantity);
        orderItem.put("unitPrice", unitPrice);
        
        orderRequest.put("items", new Object[]{orderItem});

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setBearerAuth(authToken);
        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(orderRequest, headers);

        ResponseEntity<String> response = restTemplate.postForEntity(
            baseUrl + "/api/orders", entity, String.class);

        if (response.getStatusCode() != HttpStatus.CREATED) {
            throw new RuntimeException("Failed to create test order: " + response.getBody());
        }

        JsonNode json = objectMapper.readTree(response.getBody());
        return new TestOrder(
            json.get("id").asLong(),
            userId,
            productId,
            quantity,
            unitPrice,
            json.get("status").asText()
        );
    }

    /**
     * Creates multiple test products for load testing
     */
    public TestProduct[] createMultipleTestProducts(String baseUrl, String authToken, int count) throws Exception {
        TestProduct[] products = new TestProduct[count];
        
        for (int i = 0; i < count; i++) {
            products[i] = createTestProduct(
                baseUrl, 
                authToken,
                "Test Product " + (i + 1),
                "Description for test product " + (i + 1),
                99.99 + i,
                100 + i * 10
            );
        }
        
        return products;
    }

    /**
     * Cleans up all test data from Redis
     */
    public void cleanupRedisData() {
        try {
            // Clear all cache keys
            redisTemplate.getConnectionFactory().getConnection().flushDb();
        } catch (Exception e) {
            // Ignore cleanup errors in tests
            System.err.println("Warning: Failed to cleanup Redis data: " + e.getMessage());
        }
    }

    /**
     * Deletes a test product
     */
    public void deleteTestProduct(String baseUrl, String authToken, Long productId) {
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setBearerAuth(authToken);
            HttpEntity<Void> entity = new HttpEntity<>(headers);

            restTemplate.exchange(
                baseUrl + "/api/products/" + productId, 
                HttpMethod.DELETE, 
                entity, 
                String.class
            );
        } catch (Exception e) {
            // Ignore cleanup errors
            System.err.println("Warning: Failed to delete test product " + productId + ": " + e.getMessage());
        }
    }

    /**
     * Resets rate limits to default values
     */
    public void resetRateLimits(String baseUrl) {
        try {
            Map<String, Object> defaultLimits = new HashMap<>();
            defaultLimits.put("userLimit", 120);
            defaultLimits.put("ipLimit", 60);
            defaultLimits.put("reason", "Reset to default limits");

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(defaultLimits, headers);

            restTemplate.postForEntity(baseUrl + "/admin/rate-limits", entity, String.class);
        } catch (Exception e) {
            // Ignore cleanup errors
            System.err.println("Warning: Failed to reset rate limits: " + e.getMessage());
        }
    }

    /**
     * Waits for services to be ready
     */
    public void waitForServicesReady(String baseUrl, int maxAttempts, int delayMs) throws InterruptedException {
        for (int i = 0; i < maxAttempts; i++) {
            try {
                ResponseEntity<String> response = restTemplate.getForEntity(
                    baseUrl + "/actuator/health", String.class);
                
                if (response.getStatusCode() == HttpStatus.OK) {
                    JsonNode health = objectMapper.readTree(response.getBody());
                    if ("UP".equals(health.get("status").asText())) {
                        return; // Services are ready
                    }
                }
            } catch (Exception e) {
                // Service not ready yet
            }
            
            Thread.sleep(delayMs);
        }
        
        throw new RuntimeException("Services did not become ready within timeout");
    }

    // Data classes for test entities
    public static class TestUser {
        private final Long id;
        private final String username;
        private final String email;
        private final String token;

        public TestUser(Long id, String username, String email, String token) {
            this.id = id;
            this.username = username;
            this.email = email;
            this.token = token;
        }

        public Long getId() { return id; }
        public String getUsername() { return username; }
        public String getEmail() { return email; }
        public String getToken() { return token; }
    }

    public static class TestProduct {
        private final Long id;
        private final String name;
        private final String description;
        private final double price;
        private final int stockQuantity;

        public TestProduct(Long id, String name, String description, double price, int stockQuantity) {
            this.id = id;
            this.name = name;
            this.description = description;
            this.price = price;
            this.stockQuantity = stockQuantity;
        }

        public Long getId() { return id; }
        public String getName() { return name; }
        public String getDescription() { return description; }
        public double getPrice() { return price; }
        public int getStockQuantity() { return stockQuantity; }
    }

    public static class TestOrder {
        private final Long id;
        private final Long userId;
        private final Long productId;
        private final int quantity;
        private final double unitPrice;
        private final String status;

        public TestOrder(Long id, Long userId, Long productId, int quantity, double unitPrice, String status) {
            this.id = id;
            this.userId = userId;
            this.productId = productId;
            this.quantity = quantity;
            this.unitPrice = unitPrice;
            this.status = status;
        }

        public Long getId() { return id; }
        public Long getUserId() { return userId; }
        public Long getProductId() { return productId; }
        public int getQuantity() { return quantity; }
        public double getUnitPrice() { return unitPrice; }
        public String getStatus() { return status; }
    }
}