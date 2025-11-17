package com.apigateway.integration;

import com.apigateway.model.PredictionEvent;
import com.apigateway.service.PredictionConsumerService;
import com.apigateway.service.RateLimitService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.TestPropertySource;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@TestPropertySource(properties = {
    "spring.kafka.bootstrap-servers=localhost:9092",
    "spring.redis.host=localhost",
    "spring.redis.port=6379"
})
class PredictionIntegrationTest {

    @Autowired
    private PredictionConsumerService predictionConsumerService;

    @Autowired
    private RateLimitService rateLimitService;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void testPredictionProcessingIntegration() throws Exception {
        // Create a test prediction
        PredictionEvent prediction = new PredictionEvent();
        prediction.setWindowStart("2025-11-02T14:00:00Z");
        prediction.setWindowEnd("2025-11-02T14:05:00Z");
        prediction.setService("product-service");
        prediction.setPredictedRps(420.0);
        prediction.setConfidence(0.87);
        prediction.setScaleFlag(true);
        prediction.setNewRateLimit(600);

        // Convert to JSON
        String predictionJson = objectMapper.writeValueAsString(prediction);

        // Process the prediction
        predictionConsumerService.handlePrediction(predictionJson);

        // Verify stats are updated
        PredictionConsumerService.PredictionStats stats = predictionConsumerService.getStats();
        assertTrue(stats.getTotalProcessed() > 0);
        
        // Verify feedback effectiveness
        PredictionConsumerService.FeedbackEffectiveness effectiveness = 
            predictionConsumerService.getFeedbackEffectiveness();
        assertNotNull(effectiveness);
    }

    @Test
    void testDuplicateDetection() throws Exception {
        // Create identical predictions
        PredictionEvent prediction1 = createTestPrediction();
        PredictionEvent prediction2 = createTestPrediction();

        String predictionJson1 = objectMapper.writeValueAsString(prediction1);
        String predictionJson2 = objectMapper.writeValueAsString(prediction2);

        // Get initial stats
        int initialProcessed = predictionConsumerService.getStats().getTotalProcessed();

        // Process both predictions
        predictionConsumerService.handlePrediction(predictionJson1);
        predictionConsumerService.handlePrediction(predictionJson2);

        // Verify only one was processed (duplicate detection)
        int finalProcessed = predictionConsumerService.getStats().getTotalProcessed();
        assertEquals(1, finalProcessed - initialProcessed);
    }

    @Test
    void testInvalidPredictionHandling() throws Exception {
        // Create invalid prediction
        PredictionEvent invalidPrediction = new PredictionEvent();
        invalidPrediction.setService(""); // Invalid empty service
        invalidPrediction.setPredictedRps(-1.0); // Invalid negative RPS
        invalidPrediction.setConfidence(1.5); // Invalid confidence

        String invalidJson = objectMapper.writeValueAsString(invalidPrediction);

        // Get initial stats
        int initialProcessed = predictionConsumerService.getStats().getTotalProcessed();

        // Process invalid prediction
        predictionConsumerService.handlePrediction(invalidJson);

        // Verify it was not processed
        int finalProcessed = predictionConsumerService.getStats().getTotalProcessed();
        assertEquals(0, finalProcessed - initialProcessed);
    }

    private PredictionEvent createTestPrediction() {
        PredictionEvent prediction = new PredictionEvent();
        prediction.setWindowStart("2025-11-02T15:00:00Z");
        prediction.setWindowEnd("2025-11-02T15:05:00Z");
        prediction.setService("user-service");
        prediction.setPredictedRps(300.0);
        prediction.setConfidence(0.85);
        prediction.setScaleFlag(true);
        prediction.setNewRateLimit(450);
        return prediction;
    }
}