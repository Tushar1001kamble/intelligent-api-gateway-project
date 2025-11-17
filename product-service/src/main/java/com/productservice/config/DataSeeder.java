package com.productservice.config;

import com.productservice.entity.Category;
import com.productservice.entity.Product;
import com.productservice.repository.CategoryRepository;
import com.productservice.repository.ProductRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;

@Component
@Profile("!test") // Don't run in test environment
public class DataSeeder implements CommandLineRunner {
    
    private static final Logger logger = LoggerFactory.getLogger(DataSeeder.class);
    
    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;
    
    @Autowired
    public DataSeeder(CategoryRepository categoryRepository, ProductRepository productRepository) {
        this.categoryRepository = categoryRepository;
        this.productRepository = productRepository;
    }
    
    @Override
    public void run(String... args) throws Exception {
        if (categoryRepository.count() == 0) {
            seedData();
        }
    }
    
    private void seedData() {
        logger.info("Seeding initial data...");
        
        // Create categories
        Category electronics = new Category("Electronics", "Electronic devices and gadgets");
        Category clothing = new Category("Clothing", "Apparel and fashion items");
        Category books = new Category("Books", "Books and educational materials");
        
        categoryRepository.save(electronics);
        categoryRepository.save(clothing);
        categoryRepository.save(books);
        
        // Create products
        Product laptop = new Product("Gaming Laptop", "High-performance gaming laptop with RTX graphics", 
                                   new BigDecimal("1299.99"), 15, electronics);
        Product smartphone = new Product("Smartphone", "Latest Android smartphone with 5G connectivity", 
                                       new BigDecimal("699.99"), 25, electronics);
        Product headphones = new Product("Wireless Headphones", "Noise-cancelling wireless headphones", 
                                       new BigDecimal("199.99"), 50, electronics);
        
        Product tshirt = new Product("Cotton T-Shirt", "100% cotton comfortable t-shirt", 
                                   new BigDecimal("29.99"), 100, clothing);
        Product jeans = new Product("Denim Jeans", "Classic blue denim jeans", 
                                  new BigDecimal("79.99"), 75, clothing);
        
        Product novel = new Product("Programming Book", "Learn Java programming from scratch", 
                                  new BigDecimal("49.99"), 30, books);
        Product cookbook = new Product("Cooking Guide", "Complete guide to international cuisine", 
                                     new BigDecimal("34.99"), 20, books);
        
        productRepository.save(laptop);
        productRepository.save(smartphone);
        productRepository.save(headphones);
        productRepository.save(tshirt);
        productRepository.save(jeans);
        productRepository.save(novel);
        productRepository.save(cookbook);
        
        logger.info("Initial data seeded successfully. Created {} categories and {} products.", 
                   categoryRepository.count(), productRepository.count());
    }
}