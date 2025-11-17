package com.productservice.event;

import java.time.LocalDateTime;

public class CacheInvalidationEvent {
    
    private String eventType;
    private String entityType;
    private Long entityId;
    private String action;
    private LocalDateTime timestamp;
    
    // Constructors
    public CacheInvalidationEvent() {}
    
    public CacheInvalidationEvent(String eventType, String entityType, Long entityId, String action) {
        this.eventType = eventType;
        this.entityType = entityType;
        this.entityId = entityId;
        this.action = action;
        this.timestamp = LocalDateTime.now();
    }
    
    // Static factory methods
    public static CacheInvalidationEvent productUpdated(Long productId) {
        return new CacheInvalidationEvent("CACHE_INVALIDATION", "PRODUCT", productId, "UPDATE");
    }
    
    public static CacheInvalidationEvent productDeleted(Long productId) {
        return new CacheInvalidationEvent("CACHE_INVALIDATION", "PRODUCT", productId, "DELETE");
    }
    
    public static CacheInvalidationEvent categoryUpdated(Long categoryId) {
        return new CacheInvalidationEvent("CACHE_INVALIDATION", "CATEGORY", categoryId, "UPDATE");
    }
    
    public static CacheInvalidationEvent categoryDeleted(Long categoryId) {
        return new CacheInvalidationEvent("CACHE_INVALIDATION", "CATEGORY", categoryId, "DELETE");
    }
    
    public static CacheInvalidationEvent allProductsInvalidated() {
        return new CacheInvalidationEvent("CACHE_INVALIDATION", "PRODUCT", null, "INVALIDATE_ALL");
    }
    
    // Getters and Setters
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
}