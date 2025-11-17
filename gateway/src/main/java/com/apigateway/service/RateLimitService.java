package com.apigateway.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.redis.core.ReactiveRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

import java.time.Instant;
import java.util.Collections;

@Service
public class RateLimitService {

    private final ReactiveRedisTemplate<String, String> redisTemplate;
    private final DefaultRedisScript<Long> rateLimitScript;

    // Default rate limits
    private static final int DEFAULT_IP_LIMIT_PER_MINUTE = 60;
    private static final int DEFAULT_USER_LIMIT_PER_MINUTE = 120;
    private static final double IP_REFILL_RATE_PER_SECOND = DEFAULT_IP_LIMIT_PER_MINUTE / 60.0; // 1.0
    private static final double USER_REFILL_RATE_PER_SECOND = DEFAULT_USER_LIMIT_PER_MINUTE / 60.0; // 2.0

    @Autowired
    public RateLimitService(ReactiveRedisTemplate<String, String> redisTemplate,
                           DefaultRedisScript<Long> rateLimitScript) {
        this.redisTemplate = redisTemplate;
        this.rateLimitScript = rateLimitScript;
    }

    /**
     * Check if request is allowed for IP-based rate limiting
     */
    public Mono<Boolean> isAllowedForIp(String ipAddress) {
        String key = "rate:ip:" + ipAddress;
        return getGlobalRateLimit("ip")
                .flatMap(limit -> {
                    double refillRate = limit / 60.0;
                    return checkRateLimit(key, limit, refillRate);
                });
    }

    /**
     * Check if request is allowed for user-based rate limiting
     */
    public Mono<Boolean> isAllowedForUser(String userId) {
        String key = "rate:user:" + userId;
        return getGlobalRateLimit("user")
                .flatMap(limit -> {
                    double refillRate = limit / 60.0;
                    return checkRateLimit(key, limit, refillRate);
                });
    }

    /**
     * Check rate limit with custom parameters
     */
    public Mono<Boolean> checkRateLimit(String key, int capacity, double refillRatePerSecond) {
        long currentTimeMs = Instant.now().toEpochMilli();
        
        return redisTemplate.execute(rateLimitScript,
                Collections.singletonList(key),
                String.valueOf(capacity),
                String.valueOf(refillRatePerSecond),
                String.valueOf(currentTimeMs),
                "1") // requesting 1 token
                .cast(Long.class)
                .map(result -> result >= 0) // -1 means rate limit exceeded
                .onErrorReturn(false); // On Redis error, deny request for safety
    }

    /**
     * Update rate limits dynamically (for AI-based adjustments)
     */
    public Mono<Void> updateRateLimit(String type, String identifier, int newLimit) {
        String key = "rate:" + type + ":" + identifier;
        double newRefillRate = newLimit / 60.0; // Convert per-minute to per-second
        
        // Update the rate limit by setting new capacity and refill rate
        return redisTemplate.opsForHash()
                .putAll(key, java.util.Map.of(
                    "capacity", String.valueOf(newLimit),
                    "refill_rate_per_sec", String.valueOf(newRefillRate)
                ))
                .then();
    }

    /**
     * Update dynamic rate limit for all users (used by AI predictions)
     */
    public void updateDynamicRateLimit(String type, int newLimit) {
        try {
            // Store global rate limit configuration in Redis
            String globalKey = "rate:global:" + type;
            String previousLimitKey = "rate:global:" + type + ":previous";
            
            // Get current limit for logging
            String currentLimitStr = redisTemplate.opsForValue().get(globalKey).block();
            int currentLimit = currentLimitStr != null ? Integer.parseInt(currentLimitStr) : 
                             (type.equals("user") ? DEFAULT_USER_LIMIT_PER_MINUTE : DEFAULT_IP_LIMIT_PER_MINUTE);
            
            // Store previous limit for rollback capability
            redisTemplate.opsForValue()
                    .set(previousLimitKey, String.valueOf(currentLimit))
                    .block();
            
            // Update global rate limit
            redisTemplate.opsForValue()
                    .set(globalKey, String.valueOf(newLimit))
                    .block();
            
            // Store timestamp of the change
            String timestampKey = "rate:global:" + type + ":updated_at";
            redisTemplate.opsForValue()
                    .set(timestampKey, String.valueOf(Instant.now().toEpochMilli()))
                    .block();
            
            System.out.println("Dynamic rate limit update: " + type + " = " + newLimit + 
                             " requests/minute (previous: " + currentLimit + ")");
            
        } catch (Exception e) {
            System.err.println("Failed to update dynamic rate limit for " + type + ": " + e.getMessage());
        }
    }

    /**
     * Get global rate limit configuration
     */
    public Mono<Integer> getGlobalRateLimit(String type) {
        String globalKey = "rate:global:" + type;
        return redisTemplate.opsForValue()
                .get(globalKey)
                .map(Integer::parseInt)
                .onErrorReturn(type.equals("user") ? DEFAULT_USER_LIMIT_PER_MINUTE : DEFAULT_IP_LIMIT_PER_MINUTE);
    }

    /**
     * Get current rate limit status for monitoring
     */
    public Mono<RateLimitStatus> getRateLimitStatus(String key) {
        return redisTemplate.opsForHash()
                .multiGet(key, java.util.List.of("tokens", "capacity", "refill_rate_per_sec", "last_refill_ts"))
                .map(values -> {
                    if (values.get(0) == null) {
                        return new RateLimitStatus(key, 0, 0, 0.0, 0L);
                    }
                    
                    int tokens = Integer.parseInt((String) values.get(0));
                    int capacity = Integer.parseInt((String) values.get(1));
                    double refillRate = Double.parseDouble((String) values.get(2));
                    long lastRefillTs = Long.parseLong((String) values.get(3));
                    
                    return new RateLimitStatus(key, tokens, capacity, refillRate, lastRefillTs);
                })
                .onErrorReturn(new RateLimitStatus(key, 0, 0, 0.0, 0L));
    }

    /**
     * Rate limit status data class
     */
    public static class RateLimitStatus {
        private final String key;
        private final int tokens;
        private final int capacity;
        private final double refillRatePerSecond;
        private final long lastRefillTimestamp;

        public RateLimitStatus(String key, int tokens, int capacity, 
                              double refillRatePerSecond, long lastRefillTimestamp) {
            this.key = key;
            this.tokens = tokens;
            this.capacity = capacity;
            this.refillRatePerSecond = refillRatePerSecond;
            this.lastRefillTimestamp = lastRefillTimestamp;
        }

        // Getters
        public String getKey() { return key; }
        public int getTokens() { return tokens; }
        public int getCapacity() { return capacity; }
        public double getRefillRatePerSecond() { return refillRatePerSecond; }
        public long getLastRefillTimestamp() { return lastRefillTimestamp; }
        public int getRemainingTokens() { return tokens; }
        public double getUsagePercentage() { 
            return capacity > 0 ? ((double)(capacity - tokens) / capacity) * 100 : 0; 
        }
    }
}

    /**
     * Rollback to previous rate limit (for emergency situations)
     */
    public Mono<Boolean> rollbackRateLimit(String type) {
        String globalKey = "rate:global:" + type;
        String previousLimitKey = "rate:global:" + type + ":previous";
        
        return redisTemplate.opsForValue()
                .get(previousLimitKey)
                .flatMap(previousLimitStr -> {
                    if (previousLimitStr != null) {
                        return redisTemplate.opsForValue()
                                .set(globalKey, previousLimitStr)
                                .thenReturn(true);
                    }
                    return Mono.just(false);
                })
                .onErrorReturn(false);
    }

    /**
     * Get rate limit change history
     */
    public Mono<RateLimitHistory> getRateLimitHistory(String type) {
        String globalKey = "rate:global:" + type;
        String previousLimitKey = "rate:global:" + type + ":previous";
        String timestampKey = "rate:global:" + type + ":updated_at";
        
        return Mono.zip(
                redisTemplate.opsForValue().get(globalKey).onErrorReturn("0"),
                redisTemplate.opsForValue().get(previousLimitKey).onErrorReturn("0"),
                redisTemplate.opsForValue().get(timestampKey).onErrorReturn("0")
        ).map(tuple -> {
            int currentLimit = Integer.parseInt(tuple.getT1());
            int previousLimit = Integer.parseInt(tuple.getT2());
            long updatedAt = Long.parseLong(tuple.getT3());
            
            return new RateLimitHistory(type, currentLimit, previousLimit, updatedAt);
        });
    }

    /**
     * Get comprehensive rate limit metrics for monitoring
     */
    public Mono<RateLimitMetrics> getRateLimitMetrics() {
        return Mono.zip(
                getGlobalRateLimit("user"),
                getGlobalRateLimit("ip"),
                getRateLimitHistory("user"),
                getRateLimitHistory("ip")
        ).map(tuple -> new RateLimitMetrics(
                tuple.getT1(), // user limit
                tuple.getT2(), // ip limit
                tuple.getT3(), // user history
                tuple.getT4()  // ip history
        ));
    }

    /**
     * Data classes for monitoring and history
     */
    public static class RateLimitHistory {
        private final String type;
        private final int currentLimit;
        private final int previousLimit;
        private final long updatedAt;

        public RateLimitHistory(String type, int currentLimit, int previousLimit, long updatedAt) {
            this.type = type;
            this.currentLimit = currentLimit;
            this.previousLimit = previousLimit;
            this.updatedAt = updatedAt;
        }

        // Getters
        public String getType() { return type; }
        public int getCurrentLimit() { return currentLimit; }
        public int getPreviousLimit() { return previousLimit; }
        public long getUpdatedAt() { return updatedAt; }
        public boolean hasChanged() { return currentLimit != previousLimit; }
        public double getChangePercentage() {
            if (previousLimit == 0) return 0.0;
            return ((double)(currentLimit - previousLimit) / previousLimit) * 100.0;
        }
    }

    public static class RateLimitMetrics {
        private final int userLimit;
        private final int ipLimit;
        private final RateLimitHistory userHistory;
        private final RateLimitHistory ipHistory;

        public RateLimitMetrics(int userLimit, int ipLimit, 
                              RateLimitHistory userHistory, RateLimitHistory ipHistory) {
            this.userLimit = userLimit;
            this.ipLimit = ipLimit;
            this.userHistory = userHistory;
            this.ipHistory = ipHistory;
        }

        // Getters
        public int getUserLimit() { return userLimit; }
        public int getIpLimit() { return ipLimit; }
        public RateLimitHistory getUserHistory() { return userHistory; }
        public RateLimitHistory getIpHistory() { return ipHistory; }
    }