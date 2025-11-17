package com.orderservice.service;

import com.orderservice.client.ProductServiceClient;
import com.orderservice.dto.*;
import com.orderservice.entity.Order;
import com.orderservice.entity.OrderItem;
import com.orderservice.entity.OrderStatus;
import com.orderservice.event.OrderEvent;
import com.orderservice.event.OrderItemEvent;
import com.orderservice.exception.InsufficientStockException;
import com.orderservice.exception.OrderNotFoundException;
import com.orderservice.exception.ProductServiceException;
import com.orderservice.repository.OrderRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional
public class OrderService {
    
    private static final Logger logger = LoggerFactory.getLogger(OrderService.class);
    
    private final OrderRepository orderRepository;
    private final ProductServiceClient productServiceClient;
    private final OrderEventPublisher orderEventPublisher;
    
    public OrderService(OrderRepository orderRepository, 
                       ProductServiceClient productServiceClient,
                       OrderEventPublisher orderEventPublisher) {
        this.orderRepository = orderRepository;
        this.productServiceClient = productServiceClient;
        this.orderEventPublisher = orderEventPublisher;
    }
    
    public OrderResponse createOrder(CreateOrderRequest request) {
        logger.info("Creating order for user: {}", request.getUserId());
        
        // Validate stock for all items
        validateStockForAllItems(request.getItems());
        
        // Create order entity
        Order order = new Order();
        order.setUserId(request.getUserId());
        order.setStatus(OrderStatus.PENDING);
        
        BigDecimal totalAmount = BigDecimal.ZERO;
        
        // Process each order item
        for (OrderItemRequest itemRequest : request.getItems()) {
            ProductDto product = productServiceClient.getProduct(itemRequest.getProductId());
            
            OrderItem orderItem = new OrderItem();
            orderItem.setProductId(itemRequest.getProductId());
            orderItem.setQuantity(itemRequest.getQuantity());
            orderItem.setUnitPrice(product.getPrice());
            
            order.addOrderItem(orderItem);
            totalAmount = totalAmount.add(orderItem.getTotalPrice());
        }
        
        order.setTotalAmount(totalAmount);
        
        // Save order
        Order savedOrder = orderRepository.save(order);
        logger.info("Order created with ID: {}", savedOrder.getId());
        
        // Publish order created event
        publishOrderEvent("ORDER_CREATED", savedOrder);
        
        return convertToOrderResponse(savedOrder);
    }
    
    @Transactional(readOnly = true)
    public OrderResponse getOrder(Long orderId) {
        logger.info("Fetching order with ID: {}", orderId);
        
        Order order = orderRepository.findByIdWithItems(orderId);
        if (order == null) {
            throw new OrderNotFoundException("Order not found with ID: " + orderId);
        }
        
        return convertToOrderResponse(order);
    }
    
    @Transactional(readOnly = true)
    public List<OrderResponse> getUserOrders(Long userId) {
        logger.info("Fetching orders for user: {}", userId);
        
        List<Order> orders = orderRepository.findByUserIdWithItemsOrderByCreatedAtDesc(userId);
        return orders.stream()
                .map(this::convertToOrderResponse)
                .collect(Collectors.toList());
    }
    
    public OrderResponse updateOrderStatus(Long orderId, UpdateOrderStatusRequest request) {
        logger.info("Updating order {} status to: {}", orderId, request.getStatus());
        
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new OrderNotFoundException("Order not found with ID: " + orderId));
        
        OrderStatus oldStatus = order.getStatus();
        order.setStatus(request.getStatus());
        
        Order updatedOrder = orderRepository.save(order);
        logger.info("Order {} status updated from {} to {}", orderId, oldStatus, request.getStatus());
        
        // Publish order status updated event
        publishOrderEvent("ORDER_STATUS_UPDATED", updatedOrder);
        
        return convertToOrderResponse(updatedOrder);
    }
    
    private void validateStockForAllItems(List<OrderItemRequest> items) {
        for (OrderItemRequest item : items) {
            StockValidationResponse stockValidation = productServiceClient.validateStock(
                    item.getProductId(), item.getQuantity());
            
            if (!stockValidation.isAvailable()) {
                throw new InsufficientStockException(
                        String.format("Insufficient stock for product %d. Requested: %d, Available: %d", 
                                item.getProductId(), item.getQuantity(), stockValidation.getAvailableQuantity()));
            }
        }
    }
    
    private void publishOrderEvent(String eventType, Order order) {
        try {
            List<OrderItemEvent> itemEvents = order.getOrderItems().stream()
                    .map(item -> new OrderItemEvent(
                            item.getProductId(),
                            item.getQuantity(),
                            item.getUnitPrice(),
                            item.getTotalPrice()))
                    .collect(Collectors.toList());
            
            OrderEvent event = new OrderEvent(
                    eventType,
                    order.getId(),
                    order.getUserId(),
                    order.getTotalAmount(),
                    order.getStatus(),
                    itemEvents
            );
            
            orderEventPublisher.publishOrderEvent(event);
        } catch (Exception e) {
            logger.error("Failed to publish order event for order: {}", order.getId(), e);
            // Don't fail the order operation if event publishing fails
        }
    }
    
    private OrderResponse convertToOrderResponse(Order order) {
        List<OrderItemResponse> itemResponses = order.getOrderItems().stream()
                .map(item -> new OrderItemResponse(
                        item.getId(),
                        item.getProductId(),
                        item.getQuantity(),
                        item.getUnitPrice(),
                        item.getTotalPrice()))
                .collect(Collectors.toList());
        
        return new OrderResponse(
                order.getId(),
                order.getUserId(),
                order.getTotalAmount(),
                order.getStatus(),
                order.getCreatedAt(),
                order.getUpdatedAt(),
                itemResponses
        );
    }
}