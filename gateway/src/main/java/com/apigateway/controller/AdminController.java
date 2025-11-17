package com.apigateway.controller;

import com.apigateway.service.RateLimitService;
import com.apigateway.service.PredictionConsumerService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Mono;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/admin")
public class AdminController {

    private static final Logger logger = LoggerFactory.getLogger(AdminController.class);
    
    private final RateLimitService rateLimitService;
    private final PredictionConsumerService predictionConsumerService;

    @Autowired
    public AdminController(RateLimitService rateLimitService, 
                          PredictionConsumerService predictionConsumerService) {
        this.rateLimitService = rateLimitService;
        this.predictionConsumerService = predictionConsumerService;
    }

    @PostMapping("/rate-limits")
    public Mono<ResponseEntity<Map<String, Object>>> updateRateLimits(@RequestBody RateLimitUpdateRequest request) {
        logger.info("Received rate limit update request: {}", request);
        
        return Mono.fromCallable(() -> {
            // Validate request
            if (request.getType() == null || request.getIdentifier() == null || request.getNewLimit() <= 0) {
                Map<String, Object> errorResponse = new HashMap<>();
                errorResponse.put("error", "INVALID_REQUEST");
                errorResponse.put("message", "Type, identifier, and positive newLimit are required");
                errorResponse.put("timestamp", System.currentTimeMillis());
                return ResponseEntity.badRequest().body(errorResponse);
            }

            if (!request.getType().equals("ip") && !request.getType().equals("user")) {
                Map<String, Object> errorResponse = new HashMap<>();
                errorResponse.put("error", "INVALID_TYPE");
                errorResponse.put("message", "Type must be 'ip' or 'user'");
                errorResponse.put("timestamp", System.currentTimeMillis());
                return ResponseEntity.badRequest().body(errorResponse);
            }

            return null; // Continue processing
        })
        .then(rateLimitService.updateRateLimit(request.getType(), request.getIdentifier(), request.getNewLimit()))
        .then(Mono.fromCallable(() -> {
            Map<String, Object> response = new HashMap<>();
            response.put("message", "Rate limit updated successfully");
            response.put("type", request.getType());
            response.put("identifier", request.getIdentifier());
            response.put("new_limit_per_minute", request.getNewLimit());
            response.put("timestamp", System.currentTimeMillis());
            
            logger.info("Successfully updated rate limit for {}:{} to {}", 
                       request.getType(), request.getIdentifier(), request.getNewLimit());
            
            return ResponseEntity.ok(response);
        }))
        .onErrorResume(throwable -> {
            logger.error("Error updating rate limit", throwable);
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("error", "UPDATE_FAILED");
            errorResponse.put("message", "Failed to update rate limit: " + throwable.getMessage());
            errorResponse.put("timestamp", System.currentTimeMillis());
            return Mono.just(ResponseEntity.internalServerError().body(errorResponse));
        });
    }

    @GetMapping("/rate-limits")
    public Mono<ResponseEntity<Map<String, Object>>> getCurrentRateLimits(
            @RequestParam(required = false) String type,
            @RequestParam(required = false) String identifier) {
        
        if (type != null && identifier != null) {
            // Get specific rate limit status
            String key = "rate:" + type + ":" + identifier;
            return rateLimitService.getRateLimitStatus(key)
                    .map(status -> {
                        Map<String, Object> response = new HashMap<>();
                        response.put("key", status.getKey());
                        response.put("remaining_tokens", status.getRemainingTokens());
                        response.put("capacity", status.getCapacity());
                        response.put("refill_rate_per_second", status.getRefillRatePerSecond());
                        response.put("usage_percentage", status.getUsagePercentage());
                        response.put("last_refill_timestamp", status.getLastRefillTimestamp());
                        response.put("timestamp", System.currentTimeMillis());
                        return ResponseEntity.ok(response);
                    })
                    .onErrorResume(throwable -> {
                        logger.error("Error getting rate limit status", throwable);
                        Map<String, Object> errorResponse = new HashMap<>();
                        errorResponse.put("error", "FETCH_FAILED");
                        errorResponse.put("message", "Failed to fetch rate limit status");
                        errorResponse.put("timestamp", System.currentTimeMillis());
                        return Mono.just(ResponseEntity.internalServerError().body(errorResponse));
                    });
        } else {
            // Return default rate limit configuration
            return Mono.fromCallable(() -> {
                Map<String, Object> response = new HashMap<>();
                response.put("defaultIpLimitPerMinute", 60);
                response.put("defaultUserLimitPerMinute", 120);
                response.put("windowSizeSeconds", 60);
                response.put("algorithm", "token_bucket");
                response.put("timestamp", System.currentTimeMillis());
                return ResponseEntity.ok(response);
            });
        }
    }

    @GetMapping("/rate-limits/status")
    public Mono<ResponseEntity<Map<String, Object>>> getRateLimitSystemStatus() {
        return Mono.fromCallable(() -> {
            Map<String, Object> response = new HashMap<>();
            response.put("rateLimitingEnabled", true);
            response.put("algorithm", "redis_token_bucket");
            response.put("defaultLimits", Map.of(
                "ipPerMinute", 60,
                "userPerMinute", 120
            ));
            response.put("features", Map.of(
                "dynamicUpdates", true,
                "aiPredictions", true,
                "atomicOperations", true
            ));
            response.put("timestamp", System.currentTimeMillis());
            return ResponseEntity.ok(response);
        });
    }

    // AI Prediction Integration Endpoints

    @GetMapping("/predictions/stats")
    public Mono<ResponseEntity<Map<String, Object>>> getPredictionStats() {
        return Mono.fromCallable(() -> {
            PredictionConsumerService.PredictionStats stats = predictionConsumerService.getStats();
            
            Map<String, Object> response = new HashMap<>();
            response.put("totalPredictionsProcessed", stats.getTotalProcessed());
            response.put("successfulAdjustments", stats.getSuccessfulAdjustments());
            response.put("successRate", stats.getSuccessRate());
            response.put("activeFeedbackEntries", stats.getActiveFeedbackEntries());
            response.put("duplicateDetectionEntries", stats.getDuplicateDetectionEntries());
            response.put("timestamp", System.currentTimeMillis());
            
            return ResponseEntity.ok(response);
        });
    }

    @GetMapping("/predictions/effectiveness")
    public Mono<ResponseEntity<Map<String, Object>>> getPredictionEffectiveness() {
        return Mono.fromCallable(() -> {
            PredictionConsumerService.FeedbackEffectiveness effectiveness = 
                predictionConsumerService.getFeedbackEffectiveness();
            
            Map<String, Object> response = new HashMap<>();
            response.put("totalFeedbackEntries", effectiveness.getTotalFeedbackEntries());
            response.put("averageConfidence", effectiveness.getAverageConfidence());
            response.put("averagePredictedRps", effectiveness.getAveragePredictedRps());
            response.put("successfulAdjustments", effectiveness.getSuccessfulAdjustments());
            response.put("timestamp", System.currentTimeMillis());
            
            return ResponseEntity.ok(response);
        });
    }

    @GetMapping("/rate-limits/metrics")
    public Mono<ResponseEntity<Map<String, Object>>> getRateLimitMetrics() {
        return rateLimitService.getRateLimitMetrics()
                .map(metrics -> {
                    Map<String, Object> response = new HashMap<>();
                    response.put("currentLimits", Map.of(
                        "userLimitPerMinute", metrics.getUserLimit(),
                        "ipLimitPerMinute", metrics.getIpLimit()
                    ));
                    
                    response.put("userHistory", Map.of(
                        "currentLimit", metrics.getUserHistory().getCurrentLimit(),
                        "previousLimit", metrics.getUserHistory().getPreviousLimit(),
                        "hasChanged", metrics.getUserHistory().hasChanged(),
                        "changePercentage", metrics.getUserHistory().getChangePercentage(),
                        "updatedAt", metrics.getUserHistory().getUpdatedAt()
                    ));
                    
                    response.put("ipHistory", Map.of(
                        "currentLimit", metrics.getIpHistory().getCurrentLimit(),
                        "previousLimit", metrics.getIpHistory().getPreviousLimit(),
                        "hasChanged", metrics.getIpHistory().hasChanged(),
                        "changePercentage", metrics.getIpHistory().getChangePercentage(),
                        "updatedAt", metrics.getIpHistory().getUpdatedAt()
                    ));
                    
                    response.put("timestamp", System.currentTimeMillis());
                    return ResponseEntity.ok(response);
                })
                .onErrorResume(throwable -> {
                    logger.error("Error getting rate limit metrics", throwable);
                    Map<String, Object> errorResponse = new HashMap<>();
                    errorResponse.put("error", "METRICS_FETCH_FAILED");
                    errorResponse.put("message", "Failed to fetch rate limit metrics");
                    errorResponse.put("timestamp", System.currentTimeMillis());
                    return Mono.just(ResponseEntity.internalServerError().body(errorResponse));
                });
    }

    @PostMapping("/rate-limits/rollback")
    public Mono<ResponseEntity<Map<String, Object>>> rollbackRateLimit(@RequestParam String type) {
        if (!type.equals("user") && !type.equals("ip")) {
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("error", "INVALID_TYPE");
            errorResponse.put("message", "Type must be 'user' or 'ip'");
            errorResponse.put("timestamp", System.currentTimeMillis());
            return Mono.just(ResponseEntity.badRequest().body(errorResponse));
        }

        return rateLimitService.rollbackRateLimit(type)
                .map(success -> {
                    Map<String, Object> response = new HashMap<>();
                    if (success) {
                        response.put("message", "Rate limit rolled back successfully");
                        response.put("type", type);
                        response.put("status", "success");
                    } else {
                        response.put("message", "No previous rate limit found to rollback to");
                        response.put("type", type);
                        response.put("status", "no_action");
                    }
                    response.put("timestamp", System.currentTimeMillis());
                    return ResponseEntity.ok(response);
                })
                .onErrorResume(throwable -> {
                    logger.error("Error rolling back rate limit for type: " + type, throwable);
                    Map<String, Object> errorResponse = new HashMap<>();
                    errorResponse.put("error", "ROLLBACK_FAILED");
                    errorResponse.put("message", "Failed to rollback rate limit: " + throwable.getMessage());
                    errorResponse.put("timestamp", System.currentTimeMillis());
                    return Mono.just(ResponseEntity.internalServerError().body(errorResponse));
                });
    }

    @PostMapping("/rate-limits/global")
    public Mono<ResponseEntity<Map<String, Object>>> updateGlobalRateLimit(@RequestBody GlobalRateLimitUpdateRequest request) {
        logger.info("Received global rate limit update request: {}", request);
        
        return Mono.fromCallable(() -> {
            // Validate request
            if (request.getType() == null || request.getNewLimit() <= 0) {
                Map<String, Object> errorResponse = new HashMap<>();
                errorResponse.put("error", "INVALID_REQUEST");
                errorResponse.put("message", "Type and positive newLimit are required");
                errorResponse.put("timestamp", System.currentTimeMillis());
                return ResponseEntity.badRequest().body(errorResponse);
            }

            if (!request.getType().equals("ip") && !request.getType().equals("user")) {
                Map<String, Object> errorResponse = new HashMap<>();
                errorResponse.put("error", "INVALID_TYPE");
                errorResponse.put("message", "Type must be 'ip' or 'user'");
                errorResponse.put("timestamp", System.currentTimeMillis());
                return ResponseEntity.badRequest().body(errorResponse);
            }

            // Apply the global rate limit update
            rateLimitService.updateDynamicRateLimit(request.getType(), request.getNewLimit());
            
            Map<String, Object> response = new HashMap<>();
            response.put("message", "Global rate limit updated successfully");
            response.put("type", request.getType());
            response.put("newLimitPerMinute", request.getNewLimit());
            response.put("timestamp", System.currentTimeMillis());
            
            logger.info("Successfully updated global rate limit for {} to {}", 
                       request.getType(), request.getNewLimit());
            
            return ResponseEntity.ok(response);
        })
        .onErrorResume(throwable -> {
            logger.error("Error updating global rate limit", throwable);
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("error", "UPDATE_FAILED");
            errorResponse.put("message", "Failed to update global rate limit: " + throwable.getMessage());
            errorResponse.put("timestamp", System.currentTimeMillis());
            return Mono.just(ResponseEntity.internalServerError().body(errorResponse));
        });
    }

    // Request DTOs
    public static class RateLimitUpdateRequest {
        private String type; // "ip" or "user"
        private String identifier; // IP address or user ID
        private int newLimit; // New limit per minute

        // Constructors
        public RateLimitUpdateRequest() {}

        public RateLimitUpdateRequest(String type, String identifier, int newLimit) {
            this.type = type;
            this.identifier = identifier;
            this.newLimit = newLimit;
        }

        // Getters and setters
        public String getType() { return type; }
        public void setType(String type) { this.type = type; }

        public String getIdentifier() { return identifier; }
        public void setIdentifier(String identifier) { this.identifier = identifier; }

        public int getNewLimit() { return newLimit; }
        public void setNewLimit(int newLimit) { this.newLimit = newLimit; }

        @Override
        public String toString() {
            return String.format("RateLimitUpdateRequest{type='%s', identifier='%s', newLimit=%d}", 
                               type, identifier, newLimit);
        }
    }

    public static class GlobalRateLimitUpdateRequest {
        private String type; // "ip" or "user"
        private int newLimit; // New limit per minute

        // Constructors
        public GlobalRateLimitUpdateRequest() {}

        public GlobalRateLimitUpdateRequest(String type, int newLimit) {
            this.type = type;
            this.newLimit = newLimit;
        }

        // Getters and setters
        public String getType() { return type; }
        public void setType(String type) { this.type = type; }

        public int getNewLimit() { return newLimit; }
        public void setNewLimit(int newLimit) { this.newLimit = newLimit; }

        @Override
        public String toString() {
            return String.format("GlobalRateLimitUpdateRequest{type='%s', newLimit=%d}", 
                               type, newLimit);
        }
    }
}