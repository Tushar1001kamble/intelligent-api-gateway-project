package com.orderservice.controller;

import com.orderservice.dto.CreateOrderRequest;
import com.orderservice.dto.OrderResponse;
import com.orderservice.dto.UpdateOrderStatusRequest;
import com.orderservice.service.OrderService;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
public class OrderController {
    
    private static final Logger logger = LoggerFactory.getLogger(OrderController.class);
    
    private final OrderService orderService;
    
    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }
    
    @PostMapping
    public ResponseEntity<OrderResponse> createOrder(@Valid @RequestBody CreateOrderRequest request) {
        logger.info("Received create order request for user: {}", request.getUserId());
        
        OrderResponse response = orderService.createOrder(request);
        
        logger.info("Order created successfully with ID: {}", response.getId());
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
    
    @GetMapping("/{orderId}")
    public ResponseEntity<OrderResponse> getOrder(@PathVariable Long orderId) {
        logger.info("Received get order request for ID: {}", orderId);
        
        OrderResponse response = orderService.getOrder(orderId);
        
        return ResponseEntity.ok(response);
    }
    
    @GetMapping("/user/{userId}")
    public ResponseEntity<List<OrderResponse>> getUserOrders(@PathVariable Long userId) {
        logger.info("Received get user orders request for user: {}", userId);
        
        List<OrderResponse> responses = orderService.getUserOrders(userId);
        
        logger.info("Found {} orders for user: {}", responses.size(), userId);
        return ResponseEntity.ok(responses);
    }
    
    @PutMapping("/{orderId}/status")
    public ResponseEntity<OrderResponse> updateOrderStatus(
            @PathVariable Long orderId,
            @Valid @RequestBody UpdateOrderStatusRequest request) {
        logger.info("Received update order status request for order: {} to status: {}", 
                   orderId, request.getStatus());
        
        OrderResponse response = orderService.updateOrderStatus(orderId, request);
        
        logger.info("Order status updated successfully for order: {}", orderId);
        return ResponseEntity.ok(response);
    }
}