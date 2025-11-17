package com.apigateway.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.support.KafkaHeaders;
import org.springframework.messaging.handler.annotation.Header;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
public class CacheInvalidationConsumerService {
    
    private static final Logger logger = LoggerFactory.getLogger(CacheInvalidationConsumerService.class);
    
    private final CacheService cacheService;
    private final ObjectMapper objectMapper;
    
    @Autowired
    public CacheInvalidationConsumerService(CacheService cacheService, ObjectMapper objectMapper) {
        this.cacheService = cacheService;
        this.objectMapper = objectMapper;
    }
    
    @KafkaListener(
            topics = "product.cache.invalidation", 
            groupId = "gateway-cache-consumer",
            containerFactory = "cacheKafkaListenerContainerFactory"
    )
    public void handleCacheInvalidationEvent(
            @Payload String eventJson,
            @Header(KafkaHeaders.RECEIVED_TOPIC) String topic,
            @Header(KafkaHeaders.RECEIVED_PARTITION_ID) int partition,
            @Header(KafkaHeaders.OFFSET) long offset) {
        
        logger.info("Received cache invalidation event from topic: {}, partition: {}, offset: {}", 
                   topic, partition, offset);
        
        try {
            CacheInvalidationEvent event = objectMapper.readValue(eventJson, CacheInvalidationEvent.class);
            processCacheInvalidationEvent(event);
        } catch (JsonProcessingException e) {
            logger.error("Failed to parse cache invalidation event: {}", eventJson, e);
        } catch (Exception e) {
            logger.error("Error processing cache invalidation event: {}", eventJson, e);
        }
    }
    
    private void processCacheInvalidationEvent(CacheInvalidationEvent event) {
        logger.info("Processing cache invalidation event: entityType={}, entityId={}, action={}", 
                   event.getEntityType(), event.getEntityId(), event.getAction());
        
        try {
            switch (event.getEntityType().toUpperCase()) {
                case "PRODUCT":
                    handleProductInvalidation(event);
                    break;
                case "CATEGORY":
                    handleCategoryInvalidation(event);
                    break;
                default:
                    logger.warn("Unknown entity type for cache invalidation: {}", event.getEntityType());
            }
        } catch (Exception e) {
            logger.error("Error handling cache invalidation for event: {}", event, e);
        }
    }
    
    private void handleProductInvalidation(CacheInvalidationEvent event) {
        String action = event.getAction().toUpperCase();
        
        switch (action) {
            case "UPDATE":
            case "DELETE":
                if (event.getEntityId() != null) {
                    cacheService.invalidateProduct(event.getEntityId())
                            .subscribe(
                                    deletedCount -> logger.info("Invalidated product cache for ID {}, deleted {} keys", 
                                                               event.getEntityId(), deletedCount),
                                    error -> logger.error("Failed to invalidate product cache for ID {}", 
                                                         event.getEntityId(), error)
                            );
                } else {
                    logger.warn("Product invalidation event missing entity ID: {}", event);
                }
                break;
                
            case "INVALIDATE_ALL":
                cacheService.invalidateAllProducts()
                        .subscribe(
                                deletedCount -> logger.info("Invalidated all product cache, deleted {} keys", deletedCount),
                                error -> logger.error("Failed to invalidate all product cache", error)
                        );
                break;
                
            default:
                logger.warn("Unknown action for product cache invalidation: {}", action);
        }
    }
    
    private void handleCategoryInvalidation(CacheInvalidationEvent event) {
        String action = event.getAction().toUpperCase();
        
        switch (action) {
            case "UPDATE":
            case "DELETE":
                if (event.getEntityId() != null) {
                    cacheService.invalidateCategory(event.getEntityId())
                            .subscribe(
                                    deletedCount -> logger.info("Invalidated category cache for ID {}, deleted {} keys", 
                                                               event.getEntityId(), deletedCount),
                                    error -> logger.error("Failed to invalidate category cache for ID {}", 
                                                         event.getEntityId(), error)
                            );
                } else {
                    logger.warn("Category invalidation event missing entity ID: {}", event);
                }
                break;
                
            default:
                logger.warn("Unknown action for category cache invalidation: {}", action);
        }
    }
    
    /**
     * Inner class to represent cache invalidation events
     */
    public static class CacheInvalidationEvent {
        private String eventType;
        private String entityType;
        private Long entityId;
        private String action;
        private LocalDateTime timestamp;
        
        // Default constructor for Jackson
        public CacheInvalidationEvent() {}
        
        // Getters and setters
        public String getEventType() {
            return eventType;
        }
        
        public void setEventType(String eventType) {
            this.eventType = eventType;
        }
        
        public String getEntityType() {
            return entityType;
        }
        
        public void setEntityType(String entityType) {
            this.entityType = entityType;
        }
        
        public Long getEntityId() {
            return entityId;
        }
        
        public void setEntityId(Long entityId) {
            this.entityId = entityId;
        }
        
        public String getAction() {
            return action;
        }
        
        public void setAction(String action) {
            this.action = action;
        }
        
        public LocalDateTime getTimestamp() {
            return timestamp;
        }
        
        public void setTimestamp(LocalDateTime timestamp) {
            this.timestamp = timestamp;
        }
        
        @Override
        public String toString() {
            return "CacheInvalidationEvent{" +
                    "eventType='" + eventType + '\'' +
                    ", entityType='" + entityType + '\'' +
                    ", entityId=" + entityId +
                    ", action='" + action + '\'' +
                    ", timestamp=" + timestamp +
                    '}';
        }
    }
}