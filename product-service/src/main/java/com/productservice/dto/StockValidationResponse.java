package com.productservice.dto;

public class StockValidationResponse {
    
    private Long productId;
    private String productName;
    private Integer availableStock;
    private Integer requestedQuantity;
    private boolean available;
    private String message;
    
    // Constructors
    public StockValidationResponse() {}
    
    public StockValidationResponse(Long productId, String productName, Integer availableStock, 
                                 Integer requestedQuantity, boolean available, String message) {
        this.productId = productId;
        this.productName = productName;
        this.availableStock = availableStock;
        this.requestedQuantity = requestedQuantity;
        this.available = available;
        this.message = message;
    }
    
    // Static factory methods
    public static StockValidationResponse available(Long productId, String productName, 
                                                  Integer availableStock, Integer requestedQuantity) {
        return new StockValidationResponse(productId, productName, availableStock, requestedQuantity, 
                                         true, "Stock available");
    }
    
    public static StockValidationResponse unavailable(Long productId, String productName, 
                                                    Integer availableStock, Integer requestedQuantity) {
        String message = String.format("Insufficient stock. Available: %d, Requested: %d", 
                                     availableStock, requestedQuantity);
        return new StockValidationResponse(productId, productName, availableStock, requestedQuantity, 
                                         false, message);
    }
    
    public static StockValidationResponse notFound(Long productId) {
        return new StockValidationResponse(productId, null, 0, 0, false, "Product not found");
    }
    
    // Getters and Setters
    public Long getProductId() {
        return productId;
    }
    
    public void setProductId(Long productId) {
        this.productId = productId;
    }
    
    public String getProductName() {
        return productName;
    }
    
    public void setProductName(String productName) {
        this.productName = productName;
    }
    
    public Integer getAvailableStock() {
        return availableStock;
    }
    
    public void setAvailableStock(Integer availableStock) {
        this.availableStock = availableStock;
    }
    
    public Integer getRequestedQuantity() {
        return requestedQuantity;
    }
    
    public void setRequestedQuantity(Integer requestedQuantity) {
        this.requestedQuantity = requestedQuantity;
    }
    
    public boolean isAvailable() {
        return available;
    }
    
    public void setAvailable(boolean available) {
        this.available = available;
    }
    
    public String getMessage() {
        return message;
    }
    
    public void setMessage(String message) {
        this.message = message;
    }
}