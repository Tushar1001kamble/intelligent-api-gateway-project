package com.productservice.controller;

import com.productservice.dto.ProductRequest;
import com.productservice.dto.ProductResponse;
import com.productservice.dto.StockValidationResponse;
import com.productservice.service.ProductService;
import javax.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/products")
public class ProductController {
    
    private static final Logger logger = LoggerFactory.getLogger(ProductController.class);
    
    private final ProductService productService;
    
    @Autowired
    public ProductController(ProductService productService) {
        this.productService = productService;
    }
    
    @GetMapping
    public ResponseEntity<List<ProductResponse>> getAllProducts(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Long categoryId) {
        
        logger.info("GET /api/products - search: {}, categoryId: {}", search, categoryId);
        
        List<ProductResponse> products;
        
        if (search != null && !search.trim().isEmpty()) {
            products = productService.searchProductsByName(search.trim());
        } else if (categoryId != null) {
            products = productService.getProductsByCategory(categoryId);
        } else {
            products = productService.getAllProducts();
        }
        
        return ResponseEntity.ok(products);
    }
    
    @GetMapping("/paged")
    public ResponseEntity<Page<ProductResponse>> getAllProductsPaged(Pageable pageable) {
        logger.info("GET /api/products/paged - page: {}, size: {}", 
                   pageable.getPageNumber(), pageable.getPageSize());
        
        Page<ProductResponse> products = productService.getAllProducts(pageable);
        return ResponseEntity.ok(products);
    }
    
    @GetMapping("/{id}")
    public ResponseEntity<ProductResponse> getProductById(@PathVariable Long id) {
        logger.info("GET /api/products/{}", id);
        
        ProductResponse product = productService.getProductById(id);
        return ResponseEntity.ok(product);
    }
    
    @PostMapping
    public ResponseEntity<ProductResponse> createProduct(@Valid @RequestBody ProductRequest request) {
        logger.info("POST /api/products - name: {}", request.getName());
        
        ProductResponse product = productService.createProduct(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(product);
    }
    
    @PutMapping("/{id}")
    public ResponseEntity<ProductResponse> updateProduct(
            @PathVariable Long id, 
            @Valid @RequestBody ProductRequest request) {
        
        logger.info("PUT /api/products/{} - name: {}", id, request.getName());
        
        ProductResponse product = productService.updateProduct(id, request);
        return ResponseEntity.ok(product);
    }
    
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteProduct(@PathVariable Long id) {
        logger.info("DELETE /api/products/{}", id);
        
        productService.deleteProduct(id);
        return ResponseEntity.noContent().build();
    }
    
    @GetMapping("/{id}/stock")
    public ResponseEntity<StockValidationResponse> validateStock(
            @PathVariable Long id,
            @RequestParam Integer quantity) {
        
        logger.info("GET /api/products/{}/stock - quantity: {}", id, quantity);
        
        StockValidationResponse response = productService.validateStock(id, quantity);
        return ResponseEntity.ok(response);
    }
    
    @PutMapping("/{id}/stock")
    public ResponseEntity<ProductResponse> updateStock(
            @PathVariable Long id,
            @RequestParam Integer quantity) {
        
        logger.info("PUT /api/products/{}/stock - quantity: {}", id, quantity);
        
        ProductResponse product = productService.updateStock(id, quantity);
        return ResponseEntity.ok(product);
    }
    
    @PostMapping("/{id}/reduce-stock")
    public ResponseEntity<ProductResponse> reduceStock(
            @PathVariable Long id,
            @RequestParam Integer quantity) {
        
        logger.info("POST /api/products/{}/reduce-stock - quantity: {}", id, quantity);
        
        ProductResponse product = productService.reduceStock(id, quantity);
        return ResponseEntity.ok(product);
    }
}