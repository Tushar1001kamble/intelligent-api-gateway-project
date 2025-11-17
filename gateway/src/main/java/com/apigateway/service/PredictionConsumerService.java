package com.apigateway.service;

import com.apigateway.model.PredictionEvent;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.redis.core.ReactiveRedisTemplate;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

@Service
public class PredictionConsumerService {

    private static final Logger logger = LoggerFactory.getLogger(PredictionConsumerService.class);

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private RateLimitService rateLimitService;

    @Autowired
    private ReactiveRedisTemplate<String, String> redisTemplate;

    // Duplicate detection and feedback tracking
    private final ConcurrentHashMap<String, String> processedPredictions = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, PredictionFeedback> feedbackTracker = new ConcurrentHashMap<>();
    private final AtomicInteger totalPredictionsProcessed = new AtomicInteger(0);
    private final AtomicInteger successfulAdjustments = new AtomicInteger(0);

    // Configuration
    private static final double MIN_CONFIDENCE_THRESHOLD = 0.7;
    private static final long DUPLICATE_DETECTION_WINDOW_MINUTES = 5;
    private static final int MAX_RATE_LIMIT_CHANGE_PERCENT = 200; // Max 200% increase
    private static final int MIN_RATE_LIMIT = 30; // Minimum 30 requests/minute

    @KafkaListener(topics = "gateway.predictions", groupId = "gateway-prediction-consumer")
    public void handlePrediction(String predictionJson) {
        try {
            logger.info("Received prediction event: {}", predictionJson);
            
            PredictionEvent prediction = objectMapper.readValue(predictionJson, PredictionEvent.class);
            totalPredictionsProcessed.incrementAndGet();
            
            // Validate prediction data
            if (!isValidPrediction(prediction)) {
                logger.warn("Invalid prediction received: {}", prediction);
                return;
            }
            
            // Check for duplicates
            if (isDuplicatePrediction(prediction)) {
                logger.info("Duplicate prediction detected for service: {}, skipping", prediction.getService());
                return;
            }
            
            // Process the prediction
            processPrediction(prediction);
            
            // Store prediction for duplicate detection
            storePredictionForDuplicateDetection(prediction);
            
        } catch (Exception e) {
            logger.error("Error processing prediction event: {}", predictionJson, e);
        }
    }

    private boolean isValidPrediction(PredictionEvent prediction) {
        if (prediction == null) {
            logger.warn("Prediction is null");
            return false;
        }
        
        if (prediction.getService() == null || prediction.getService().isEmpty()) {
            logger.warn("Prediction service is null or empty");
            return false;
        }
        
        if (prediction.getPredictedRps() <= 0) {
            logger.warn("Predicted RPS must be positive: {}", prediction.getPredictedRps());
            return false;
        }
        
        if (prediction.getConfidence() < 0.0 || prediction.getConfidence() > 1.0) {
            logger.warn("Confidence must be between 0.0 and 1.0: {}", prediction.getConfidence());
            return false;
        }
        
        if (prediction.getNewRateLimit() != null && prediction.getNewRateLimit() <= 0) {
            logger.warn("New rate limit must be positive if provided: {}", prediction.getNewRateLimit());
            return false;
        }
        
        // Validate time windows
        if (prediction.getWindowStart() == null || prediction.getWindowEnd() == null) {
            logger.warn("Window start and end must be provided");
            return false;
        }
        
        try {
            Instant.parse(prediction.getWindowStart());
            Instant.parse(prediction.getWindowEnd());
        } catch (Exception e) {
            logger.warn("Invalid timestamp format in prediction windows", e);
            return false;
        }
        
        return true;
    }

    private void processPrediction(PredictionEvent prediction) {
        logger.info("Processing prediction for service: {}, predicted RPS: {}, confidence: {}, scale_flag: {}", 
                   prediction.getService(), prediction.getPredictedRps(), prediction.getConfidence(), prediction.isScaleFlag());

        // Only apply rate limit changes if confidence is high enough and new rate limit is provided
        if (prediction.getConfidence() >= MIN_CONFIDENCE_THRESHOLD && prediction.getNewRateLimit() != null) {
            try {
                // Get current rate limits for comparison
                int currentUserLimit = getCurrentRateLimit("user");
                int currentIpLimit = getCurrentRateLimit("ip");
                
                // Validate and sanitize the new rate limit
                int sanitizedRateLimit = sanitizeRateLimit(prediction.getNewRateLimit(), currentUserLimit);
                
                if (sanitizedRateLimit != prediction.getNewRateLimit()) {
                    logger.info("Rate limit sanitized from {} to {} for safety", 
                               prediction.getNewRateLimit(), sanitizedRateLimit);
                }
                
                // Apply rate limit changes with feedback tracking
                boolean success = applyRateLimitChanges(prediction, sanitizedRateLimit, currentUserLimit, currentIpLimit);
                
                if (success) {
                    successfulAdjustments.incrementAndGet();
                    
                    // Store feedback for effectiveness tracking
                    storeFeedback(prediction, sanitizedRateLimit, currentUserLimit);
                    
                    // Store the adjustment in Redis for monitoring
                    storeRateLimitAdjustment(prediction, sanitizedRateLimit, currentUserLimit);
                }
                
            } catch (Exception e) {
                logger.error("Failed to update rate limits based on prediction for service: {}", 
                           prediction.getService(), e);
            }
        } else {
            logger.info("Prediction confidence {} below threshold {} or no rate limit provided, skipping rate limit update", 
                       prediction.getConfidence(), MIN_CONFIDENCE_THRESHOLD);
        }
    }
}
</content>
    /*
*
     * Check if this prediction is a duplicate within the detection window
     */
    private boolean isDuplicatePrediction(PredictionEvent prediction) {
        String key = generatePredictionKey(prediction);
        String existingTimestamp = processedPredictions.get(key);
        
        if (existingTimestamp == null) {
            return false;
        }
        
        try {
            Instant existing = Instant.parse(existingTimestamp);
            Instant current = Instant.parse(prediction.getWindowStart());
            
            // Check if within duplicate detection window
            Duration timeDiff = Duration.between(existing, current);
            return timeDiff.toMinutes() < DUPLICATE_DETECTION_WINDOW_MINUTES;
            
        } catch (Exception e) {
            logger.warn("Error checking duplicate prediction", e);
            return false;
        }
    }

    /**
     * Store prediction for duplicate detection
     */
    private void storePredictionForDuplicateDetection(PredictionEvent prediction) {
        String key = generatePredictionKey(prediction);
        processedPredictions.put(key, prediction.getWindowStart());
        
        // Clean up old entries to prevent memory leaks
        cleanupOldPredictions();
    }

    /**
     * Generate unique key for prediction
     */
    private String generatePredictionKey(PredictionEvent prediction) {
        return String.format("%s:%s:%.2f:%b", 
                           prediction.getService(), 
                           prediction.getWindowStart().substring(0, 16), // Minute precision
                           prediction.getPredictedRps(),
                           prediction.isScaleFlag());
    }

    /**
     * Clean up old prediction entries
     */
    private void cleanupOldPredictions() {
        if (processedPredictions.size() > 1000) { // Prevent memory leaks
            Instant cutoff = Instant.now().minus(Duration.ofMinutes(DUPLICATE_DETECTION_WINDOW_MINUTES * 2));
            
            processedPredictions.entrySet().removeIf(entry -> {
                try {
                    Instant timestamp = Instant.parse(entry.getValue());
                    return timestamp.isBefore(cutoff);
                } catch (Exception e) {
                    return true; // Remove invalid entries
                }
            });
        }
    }

    /**
     * Get current rate limit from Redis or default
     */
    private int getCurrentRateLimit(String type) {
        try {
            return rateLimitService.getGlobalRateLimit(type).block();
        } catch (Exception e) {
            logger.warn("Failed to get current rate limit for {}, using default", type, e);
            return type.equals("user") ? 120 : 60; // Default values
        }
    }

    /**
     * Sanitize rate limit to prevent extreme values
     */
    private int sanitizeRateLimit(int proposedLimit, int currentLimit) {
        // Ensure minimum rate limit
        if (proposedLimit < MIN_RATE_LIMIT) {
            return MIN_RATE_LIMIT;
        }
        
        // Prevent extreme increases
        int maxAllowedIncrease = (int) (currentLimit * (MAX_RATE_LIMIT_CHANGE_PERCENT / 100.0));
        if (proposedLimit > maxAllowedIncrease) {
            return maxAllowedIncrease;
        }
        
        return proposedLimit;
    }

    /**
     * Apply rate limit changes with proper error handling
     */
    private boolean applyRateLimitChanges(PredictionEvent prediction, int newRateLimit, 
                                        int currentUserLimit, int currentIpLimit) {
        try {
            if (prediction.isScaleFlag()) {
                // Scale up both user and IP limits proportionally
                rateLimitService.updateDynamicRateLimit("user", newRateLimit);
                
                // Scale IP limit proportionally (typically 50% of user limit)
                int newIpLimit = Math.max(MIN_RATE_LIMIT, newRateLimit / 2);
                rateLimitService.updateDynamicRateLimit("ip", newIpLimit);
                
                logger.info("Scaled UP rate limits based on AI prediction for service: {} - User: {} -> {}, IP: {} -> {}", 
                           prediction.getService(), currentUserLimit, newRateLimit, currentIpLimit, newIpLimit);
            } else {
                // Scale down or maintain current limits
                rateLimitService.updateDynamicRateLimit("user", newRateLimit);
                
                logger.info("Adjusted rate limits based on AI prediction for service: {} - User: {} -> {}", 
                           prediction.getService(), currentUserLimit, newRateLimit);
            }
            
            return true;
            
        } catch (Exception e) {
            logger.error("Failed to apply rate limit changes for service: {}", prediction.getService(), e);
            return false;
        }
    }

    /**
     * Store feedback for effectiveness tracking
     */
    private void storeFeedback(PredictionEvent prediction, int appliedRateLimit, int previousRateLimit) {
        String feedbackKey = prediction.getService() + ":" + prediction.getWindowStart();
        
        PredictionFeedback feedback = new PredictionFeedback(
                prediction.getService(),
                prediction.getWindowStart(),
                prediction.getPredictedRps(),
                prediction.getConfidence(),
                appliedRateLimit,
                previousRateLimit,
                Instant.now().toString()
        );
        
        feedbackTracker.put(feedbackKey, feedback);
        
        // Clean up old feedback entries
        cleanupOldFeedback();
    }

    /**
     * Store rate limit adjustment in Redis for monitoring
     */
    private void storeRateLimitAdjustment(PredictionEvent prediction, int newRateLimit, int previousRateLimit) {
        try {
            String adjustmentKey = "rate:adjustment:" + prediction.getService() + ":" + 
                                 LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd:HH:mm"));
            
            String adjustmentData = String.format(
                "{\"service\":\"%s\",\"timestamp\":\"%s\",\"predicted_rps\":%.2f,\"confidence\":%.2f," +
                "\"previous_limit\":%d,\"new_limit\":%d,\"scale_flag\":%b}",
                prediction.getService(),
                prediction.getWindowStart(),
                prediction.getPredictedRps(),
                prediction.getConfidence(),
                previousRateLimit,
                newRateLimit,
                prediction.isScaleFlag()
            );
            
            redisTemplate.opsForValue()
                    .set(adjustmentKey, adjustmentData, Duration.ofHours(24))
                    .subscribe();
                    
        } catch (Exception e) {
            logger.warn("Failed to store rate limit adjustment in Redis", e);
        }
    }

    /**
     * Clean up old feedback entries
     */
    private void cleanupOldFeedback() {
        if (feedbackTracker.size() > 500) { // Prevent memory leaks
            Instant cutoff = Instant.now().minus(Duration.ofHours(2));
            
            feedbackTracker.entrySet().removeIf(entry -> {
                try {
                    Instant timestamp = Instant.parse(entry.getValue().getAppliedTimestamp());
                    return timestamp.isBefore(cutoff);
                } catch (Exception e) {
                    return true; // Remove invalid entries
                }
            });
        }
    }

    /**
     * Get prediction processing statistics for monitoring
     */
    public PredictionStats getStats() {
        return new PredictionStats(
                totalPredictionsProcessed.get(),
                successfulAdjustments.get(),
                feedbackTracker.size(),
                processedPredictions.size()
        );
    }

    /**
     * Get feedback effectiveness metrics
     */
    public FeedbackEffectiveness getFeedbackEffectiveness() {
        if (feedbackTracker.isEmpty()) {
            return new FeedbackEffectiveness(0, 0.0, 0.0, 0);
        }
        
        double avgConfidence = feedbackTracker.values().stream()
                .mapToDouble(PredictionFeedback::getConfidence)
                .average()
                .orElse(0.0);
        
        double avgPredictedRps = feedbackTracker.values().stream()
                .mapToDouble(PredictionFeedback::getPredictedRps)
                .average()
                .orElse(0.0);
        
        return new FeedbackEffectiveness(
                feedbackTracker.size(),
                avgConfidence,
                avgPredictedRps,
                successfulAdjustments.get()
        );
    }

    /**
     * Data classes for feedback and statistics
     */
    public static class PredictionFeedback {
        private final String service;
        private final String windowStart;
        private final double predictedRps;
        private final double confidence;
        private final int appliedRateLimit;
        private final int previousRateLimit;
        private final String appliedTimestamp;

        public PredictionFeedback(String service, String windowStart, double predictedRps, 
                                double confidence, int appliedRateLimit, int previousRateLimit, 
                                String appliedTimestamp) {
            this.service = service;
            this.windowStart = windowStart;
            this.predictedRps = predictedRps;
            this.confidence = confidence;
            this.appliedRateLimit = appliedRateLimit;
            this.previousRateLimit = previousRateLimit;
            this.appliedTimestamp = appliedTimestamp;
        }

        // Getters
        public String getService() { return service; }
        public String getWindowStart() { return windowStart; }
        public double getPredictedRps() { return predictedRps; }
        public double getConfidence() { return confidence; }
        public int getAppliedRateLimit() { return appliedRateLimit; }
        public int getPreviousRateLimit() { return previousRateLimit; }
        public String getAppliedTimestamp() { return appliedTimestamp; }
    }

    public static class PredictionStats {
        private final int totalProcessed;
        private final int successfulAdjustments;
        private final int activeFeedbackEntries;
        private final int duplicateDetectionEntries;

        public PredictionStats(int totalProcessed, int successfulAdjustments, 
                             int activeFeedbackEntries, int duplicateDetectionEntries) {
            this.totalProcessed = totalProcessed;
            this.successfulAdjustments = successfulAdjustments;
            this.activeFeedbackEntries = activeFeedbackEntries;
            this.duplicateDetectionEntries = duplicateDetectionEntries;
        }

        // Getters
        public int getTotalProcessed() { return totalProcessed; }
        public int getSuccessfulAdjustments() { return successfulAdjustments; }
        public int getActiveFeedbackEntries() { return activeFeedbackEntries; }
        public int getDuplicateDetectionEntries() { return duplicateDetectionEntries; }
        public double getSuccessRate() { 
            return totalProcessed > 0 ? (double) successfulAdjustments / totalProcessed : 0.0; 
        }
    }

    public static class FeedbackEffectiveness {
        private final int totalFeedbackEntries;
        private final double averageConfidence;
        private final double averagePredictedRps;
        private final int successfulAdjustments;

        public FeedbackEffectiveness(int totalFeedbackEntries, double averageConfidence, 
                                   double averagePredictedRps, int successfulAdjustments) {
            this.totalFeedbackEntries = totalFeedbackEntries;
            this.averageConfidence = averageConfidence;
            this.averagePredictedRps = averagePredictedRps;
            this.successfulAdjustments = successfulAdjustments;
        }

        // Getters
        public int getTotalFeedbackEntries() { return totalFeedbackEntries; }
        public double getAverageConfidence() { return averageConfidence; }
        public double getAveragePredictedRps() { return averagePredictedRps; }
        public int getSuccessfulAdjustments() { return successfulAdjustments; }
    }
}