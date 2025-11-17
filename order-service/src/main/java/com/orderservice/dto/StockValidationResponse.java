package com.orderservice.dto;

public class StockValidationResponse {
    
    private boolean available;
    private Integer availableQuantity;
    private String message;
    
    public StockValidationResponse() {}
    
    public StockValidationResponse(boolean available, Integer availableQuantity, String message) {
        this.available = available;
        this.availableQuantity = availableQuantity;
        this.message = message;
    }
    
    // Getters and Setters
    public boolean isAvailable() {
        return available;
    }
    
    public void setAvailable(boolean available) {
        this.available = available;
    }
    
    public Integer getAvailableQuantity() {
        return availableQuantity;
    }
    
    public void setAvailableQuantity(Integer availableQuantity) {
        this.availableQuantity = availableQuantity;
    }
    
    public String getMessage() {
        return message;
    }
    
    public void setMessage(String message) {
        this.message = message;
    }
}