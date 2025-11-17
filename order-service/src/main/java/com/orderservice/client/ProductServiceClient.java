package com.orderservice.client;

import com.orderservice.dto.ProductDto;
import com.orderservice.dto.StockValidationResponse;
import com.orderservice.exception.ProductServiceException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;

@Component
public class ProductServiceClient {
    
    private static final Logger logger = LoggerFactory.getLogger(ProductServiceClient.class);
    
    private final RestTemplate restTemplate;
    private final String productServiceUrl;
    
    public ProductServiceClient(RestTemplate restTemplate, 
                               @Value("${product-service.url:http://product-service:8082}") String productServiceUrl) {
        this.restTemplate = restTemplate;
        this.productServiceUrl = productServiceUrl;
    }
    
    public ProductDto getProduct(Long productId) {
        try {
            String url = productServiceUrl + "/api/products/" + productId;
            logger.info("Fetching product with ID: {} from URL: {}", productId, url);
            
            ResponseEntity<ProductDto> response = restTemplate.getForEntity(url, ProductDto.class);
            
            if (response.getStatusCode() == HttpStatus.OK && response.getBody() != null) {
                return response.getBody();
            } else {
                throw new ProductServiceException("Product not found with ID: " + productId);
            }
        } catch (RestClientException e) {
            logger.error("Error fetching product with ID: {}", productId, e);
            throw new ProductServiceException("Failed to fetch product: " + e.getMessage());
        }
    }
    
    public StockValidationResponse validateStock(Long productId, Integer requestedQuantity) {
        try {
            String url = productServiceUrl + "/api/products/" + productId + "/stock?quantity=" + requestedQuantity;
            logger.info("Validating stock for product ID: {} with quantity: {} from URL: {}", 
                       productId, requestedQuantity, url);
            
            ResponseEntity<StockValidationResponse> response = restTemplate.getForEntity(url, StockValidationResponse.class);
            
            if (response.getStatusCode() == HttpStatus.OK && response.getBody() != null) {
                return response.getBody();
            } else {
                return new StockValidationResponse(false, 0, "Stock validation failed");
            }
        } catch (RestClientException e) {
            logger.error("Error validating stock for product ID: {} with quantity: {}", productId, requestedQuantity, e);
            return new StockValidationResponse(false, 0, "Stock validation service unavailable");
        }
    }
}