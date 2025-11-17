package com.productservice.service;

import com.productservice.dto.CategoryRequest;
import com.productservice.dto.CategoryResponse;
import com.productservice.entity.Category;
import com.productservice.event.CacheInvalidationEvent;
import com.productservice.exception.CategoryNotFoundException;
import com.productservice.exception.DuplicateCategoryException;
import com.productservice.repository.CategoryRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional
public class CategoryService {
    
    private static final Logger logger = LoggerFactory.getLogger(CategoryService.class);
    private static final String CACHE_INVALIDATION_TOPIC = "product.cache.invalidation";
    
    private final CategoryRepository categoryRepository;
    private final KafkaTemplate<String, Object> kafkaTemplate;
    
    @Autowired
    public CategoryService(CategoryRepository categoryRepository, KafkaTemplate<String, Object> kafkaTemplate) {
        this.categoryRepository = categoryRepository;
        this.kafkaTemplate = kafkaTemplate;
    }
    
    @Transactional(readOnly = true)
    public List<CategoryResponse> getAllCategories() {
        logger.info("Fetching all categories");
        return categoryRepository.findAllOrderByName()
                .stream()
                .map(CategoryResponse::new)
                .collect(Collectors.toList());
    }
    
    @Transactional(readOnly = true)
    public CategoryResponse getCategoryById(Long id) {
        logger.info("Fetching category with id: {}", id);
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new CategoryNotFoundException("Category not found with id: " + id));
        return new CategoryResponse(category);
    }
    
    public CategoryResponse createCategory(CategoryRequest request) {
        logger.info("Creating new category: {}", request.getName());
        
        if (categoryRepository.existsByName(request.getName())) {
            throw new DuplicateCategoryException("Category already exists with name: " + request.getName());
        }
        
        Category category = new Category(request.getName(), request.getDescription());
        Category savedCategory = categoryRepository.save(category);
        
        // Publish cache invalidation event
        publishCacheInvalidationEvent(CacheInvalidationEvent.allProductsInvalidated());
        
        logger.info("Created category with id: {}", savedCategory.getId());
        return new CategoryResponse(savedCategory);
    }
    
    public CategoryResponse updateCategory(Long id, CategoryRequest request) {
        logger.info("Updating category with id: {}", id);
        
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new CategoryNotFoundException("Category not found with id: " + id));
        
        // Check for duplicate name if name is being changed
        if (!category.getName().equals(request.getName()) && 
            categoryRepository.existsByName(request.getName())) {
            throw new DuplicateCategoryException("Category already exists with name: " + request.getName());
        }
        
        category.setName(request.getName());
        category.setDescription(request.getDescription());
        
        Category updatedCategory = categoryRepository.save(category);
        
        // Publish cache invalidation event
        publishCacheInvalidationEvent(CacheInvalidationEvent.categoryUpdated(id));
        
        logger.info("Updated category with id: {}", id);
        return new CategoryResponse(updatedCategory);
    }
    
    public void deleteCategory(Long id) {
        logger.info("Deleting category with id: {}", id);
        
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new CategoryNotFoundException("Category not found with id: " + id));
        
        categoryRepository.delete(category);
        
        // Publish cache invalidation event
        publishCacheInvalidationEvent(CacheInvalidationEvent.categoryDeleted(id));
        
        logger.info("Deleted category with id: {}", id);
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