package com.productservice.service;

import com.productservice.dto.ProductRequest;
import com.productservice.dto.ProductResponse;
import com.productservice.dto.StockValidationResponse;
import com.productservice.entity.Category;
import com.productservice.entity.Product;
import com.productservice.event.CacheInvalidationEvent;
import com.productservice.exception.CategoryNotFoundException;
import com.productservice.exception.DuplicateProductException;
import com.productservice.exception.InsufficientStockException;
import com.productservice.exception.ProductNotFoundException;
import com.productservice.repository.CategoryRepository;
import com.productservice.repository.ProductRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional
public class ProductService {
    
    private static final Logger logger = LoggerFactory.getLogger(ProductService.class);
    private static final String CACHE_INVALIDATION_TOPIC = "product.cache.invalidation";
    
    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final KafkaTemplate<String, Object> kafkaTemplate;
    
    @Autowired
    public ProductService(ProductRepository productRepository, 
                         CategoryRepository categoryRepository,
                         KafkaTemplate<String, Object> kafkaTemplate) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.kafkaTemplate = kafkaTemplate;
    }
    
    @Transactional(readOnly = true)
    public List<ProductResponse> getAllProducts() {
        logger.info("Fetching all products");
        return productRepository.findAll()
                .stream()
                .map(ProductResponse::new)
                .collect(Collectors.toList());
    }
    
    @Transactional(readOnly = true)
    public Page<ProductResponse> getAllProducts(Pageable pageable) {
        logger.info("Fetching products with pagination: page={}, size={}", 
                   pageable.getPageNumber(), pageable.getPageSize());
        return productRepository.findAll(pageable)
                .map(ProductResponse::new);
    }
    
    @Transactional(readOnly = true)
    public ProductResponse getProductById(Long id) {
        logger.info("Fetching product with id: {}", id);
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ProductNotFoundException("Product not found with id: " + id));
        return new ProductResponse(product);
    }
    
    @Transactional(readOnly = true)
    public List<ProductResponse> getProductsByCategory(Long categoryId) {
        logger.info("Fetching products for category id: {}", categoryId);
        return productRepository.findByCategoryId(categoryId)
                .stream()
                .map(ProductResponse::new)
                .collect(Collectors.toList());
    }
    
    @Transactional(readOnly = true)
    public List<ProductResponse> searchProductsByName(String name) {
        logger.info("Searching products by name: {}", name);
        return productRepository.findByNameContainingIgnoreCase(name)
                .stream()
                .map(ProductResponse::new)
                .collect(Collectors.toList());
    }
    
    public ProductResponse createProduct(ProductRequest request) {
        logger.info("Creating new product: {}", request.getName());
        
        if (productRepository.existsByName(request.getName())) {
            throw new DuplicateProductException("Product already exists with name: " + request.getName());
        }
        
        Category category = null;
        if (request.getCategoryId() != null) {
            category = categoryRepository.findById(request.getCategoryId())
                    .orElseThrow(() -> new CategoryNotFoundException("Category not found with id: " + request.getCategoryId()));
        }
        
        Product product = new Product(
                request.getName(),
                request.getDescription(),
                request.getPrice(),
                request.getStockQuantity(),
                category
        );
        
        Product savedProduct = productRepository.save(product);
        
        // Publish cache invalidation event
        publishCacheInvalidationEvent(CacheInvalidationEvent.allProductsInvalidated());
        
        logger.info("Created product with id: {}", savedProduct.getId());
        return new ProductResponse(savedProduct);
    }
    
    public ProductResponse updateProduct(Long id, ProductRequest request) {
        logger.info("Updating product with id: {}", id);
        
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ProductNotFoundException("Product not found with id: " + id));
        
        // Check for duplicate name if name is being changed
        if (!product.getName().equals(request.getName()) && 
            productRepository.existsByName(request.getName())) {
            throw new DuplicateProductException("Product already exists with name: " + request.getName());
        }
        
        Category category = null;
        if (request.getCategoryId() != null) {
            category = categoryRepository.findById(request.getCategoryId())
                    .orElseThrow(() -> new CategoryNotFoundException("Category not found with id: " + request.getCategoryId()));
        }
        
        product.setName(request.getName());
        product.setDescription(request.getDescription());
        product.setPrice(request.getPrice());
        product.setStockQuantity(request.getStockQuantity());
        product.setCategory(category);
        
        Product updatedProduct = productRepository.save(product);
        
        // Publish cache invalidation event
        publishCacheInvalidationEvent(CacheInvalidationEvent.productUpdated(id));
        
        logger.info("Updated product with id: {}", id);
        return new ProductResponse(updatedProduct);
    }
    
    public void deleteProduct(Long id) {
        logger.info("Deleting product with id: {}", id);
        
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ProductNotFoundException("Product not found with id: " + id));
        
        productRepository.delete(product);
        
        // Publish cache invalidation event
        publishCacheInvalidationEvent(CacheInvalidationEvent.productDeleted(id));
        
        logger.info("Deleted product with id: {}", id);
    }
    
    @Transactional(readOnly = true)
    public StockValidationResponse validateStock(Long productId, Integer requestedQuantity) {
        logger.info("Validating stock for product id: {}, requested quantity: {}", productId, requestedQuantity);
        
        Product product = productRepository.findById(productId).orElse(null);
        if (product == null) {
            return StockValidationResponse.notFound(productId);
        }
        
        if (product.getStockQuantity() >= requestedQuantity) {
            return StockValidationResponse.available(productId, product.getName(), 
                                                   product.getStockQuantity(), requestedQuantity);
        } else {
            return StockValidationResponse.unavailable(productId, product.getName(), 
                                                     product.getStockQuantity(), requestedQuantity);
        }
    }
    
    public ProductResponse updateStock(Long productId, Integer newStockQuantity) {
        logger.info("Updating stock for product id: {} to quantity: {}", productId, newStockQuantity);
        
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ProductNotFoundException("Product not found with id: " + productId));
        
        if (newStockQuantity < 0) {
            throw new IllegalArgumentException("Stock quantity cannot be negative");
        }
        
        product.setStockQuantity(newStockQuantity);
        Product updatedProduct = productRepository.save(product);
        
        // Publish cache invalidation event
        publishCacheInvalidationEvent(CacheInvalidationEvent.productUpdated(productId));
        
        logger.info("Updated stock for product id: {}", productId);
        return new ProductResponse(updatedProduct);
    }
    
    public ProductResponse reduceStock(Long productId, Integer quantity) {
        logger.info("Reducing stock for product id: {} by quantity: {}", productId, quantity);
        
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ProductNotFoundException("Product not found with id: " + productId));
        
        if (product.getStockQuantity() < quantity) {
            throw new InsufficientStockException(
                String.format("Insufficient stock. Available: %d, Requested: %d", 
                            product.getStockQuantity(), quantity));
        }
        
        product.setStockQuantity(product.getStockQuantity() - quantity);
        Product updatedProduct = productRepository.save(product);
        
        // Publish cache invalidation event
        publishCacheInvalidationEvent(CacheInvalidationEvent.productUpdated(productId));
        
        logger.info("Reduced stock for product id: {} by quantity: {}", productId, quantity);
        return new ProductResponse(updatedProduct);
    }
    
    private void publishCacheInvalidationEvent(CacheInvalidationEvent event) {
        try {
            kafkaTemplate.send(CACHE_INVALIDATION_TOPIC, event);
            logger.debug("Published cache invalidation event: {}", event.getAction());
        } catch (Exception e) {
            logger.error("Failed to publish cache invalidation event", e);
        }
    }
}