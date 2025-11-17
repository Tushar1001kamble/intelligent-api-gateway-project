package com.apigateway.service;

import com.apigateway.model.PredictionEvent;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PredictionConsumerServiceTest {

    @Mock
    private ObjectMapper objectMapper;

    @Mock
    private RateLimitService rateLimitService;

    @InjectMocks
    private PredictionConsumerService predictionConsumerService;

    private String validPredictionJson;
    private PredictionEvent validPrediction;

    @BeforeEach
    void setUp() {
        validPredictionJson = """
            {
                "window_start": "2025-11-02T14:00:00Z",
                "window_end": "2025-11-02T14:05:00Z",
                "service": "product-service",
                "predicted_rps": 420.0,
                "confidence": 0.87,
                "scale_flag": true,
                "new_rate_limit": 600
            }
            """;

        validPrediction = new PredictionEvent();
        validPrediction.setWindowStart("2025-11-02T14:00:00Z");
        validPrediction.setWindowEnd("2025-11-02T14:05:00Z");
        validPrediction.setService("product-service");
        validPrediction.setPredictedRps(420.0);
        validPrediction.setConfidence(0.87);
        validPrediction.setScaleFlag(true);
        validPrediction.setNewRateLimit(600);
    }

    @Test
    void handlePrediction_ValidHighConfidencePrediction_UpdatesRateLimit() throws Exception {
        // Arrange
        when(objectMapper.readValue(validPredictionJson, PredictionEvent.class))
                .thenReturn(validPrediction);

        // Act
        predictionConsumerService.handlePrediction(validPredictionJson);

        // Assert
        verify(rateLimitService).updateDynamicRateLimit(eq("user"), eq(600));
    }

    @Test
    void handlePrediction_LowConfidencePrediction_DoesNotUpdateRateLimit() throws Exception {
        // Arrange
        validPrediction.setConfidence(0.5); // Low confidence
        when(objectMapper.readValue(validPredictionJson, PredictionEvent.class))
                .thenReturn(validPrediction);

        // Act
        predictionConsumerService.handlePrediction(validPredictionJson);

        // Assert
        verify(rateLimitService, never()).updateDynamicRateLimit(anyString(), anyInt());
    }

    @Test
    void handlePrediction_NoNewRateLimit_DoesNotUpdateRateLimit() throws Exception {
        // Arrange
        validPrediction.setNewRateLimit(null);
        when(objectMapper.readValue(validPredictionJson, PredictionEvent.class))
                .thenReturn(validPrediction);

        // Act
        predictionConsumerService.handlePrediction(validPredictionJson);

        // Assert
        verify(rateLimitService, never()).updateDynamicRateLimit(anyString(), anyInt());
    }

    @Test
    void handlePrediction_InvalidJson_HandlesGracefully() throws Exception {
        // Arrange
        String invalidJson = "invalid json";
        when(objectMapper.readValue(invalidJson, PredictionEvent.class))
                .thenThrow(new RuntimeException("Invalid JSON"));

        // Act & Assert - should not throw exception
        predictionConsumerService.handlePrediction(invalidJson);
        
        verify(rateLimitService, never()).updateDynamicRateLimit(anyString(), anyInt());
    }

    @Test
    void handlePrediction_DuplicatePrediction_SkipsProcessing() throws Exception {
        // Arrange
        when(objectMapper.readValue(validPredictionJson, PredictionEvent.class))
                .thenReturn(validPrediction);

        // Act - process same prediction twice
        predictionConsumerService.handlePrediction(validPredictionJson);
        predictionConsumerService.handlePrediction(validPredictionJson);

        // Assert - rate limit should only be updated once
        verify(rateLimitService, times(1)).updateDynamicRateLimit(eq("user"), eq(600));
    }

    @Test
    void handlePrediction_InvalidPredictionData_DoesNotProcess() throws Exception {
        // Arrange
        PredictionEvent invalidPrediction = new PredictionEvent();
        invalidPrediction.setService(""); // Invalid empty service
        invalidPrediction.setPredictedRps(-1.0); // Invalid negative RPS
        invalidPrediction.setConfidence(1.5); // Invalid confidence > 1.0
        
        when(objectMapper.readValue(anyString(), eq(PredictionEvent.class)))
                .thenReturn(invalidPrediction);

        // Act
        predictionConsumerService.handlePrediction("{}");

        // Assert
        verify(rateLimitService, never()).updateDynamicRateLimit(anyString(), anyInt());
    }

    @Test
    void handlePrediction_ScaleFlagFalse_StillUpdatesRateLimit() throws Exception {
        // Arrange
        validPrediction.setScaleFlag(false);
        when(objectMapper.readValue(validPredictionJson, PredictionEvent.class))
                .thenReturn(validPrediction);

        // Act
        predictionConsumerService.handlePrediction(validPredictionJson);

        // Assert
        verify(rateLimitService).updateDynamicRateLimit(eq("user"), eq(600));
    }
}