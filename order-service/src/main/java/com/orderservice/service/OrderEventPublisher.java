package com.orderservice.service;

import com.orderservice.event.OrderEvent;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.support.SendResult;
import org.springframework.stereotype.Service;

import java.util.concurrent.CompletableFuture;

@Service
public class OrderEventPublisher {
    
    private static final Logger logger = LoggerFactory.getLogger(OrderEventPublisher.class);
    
    private final KafkaTemplate<String, OrderEvent> kafkaTemplate;
    private final String orderEventsTopic;
    
    public OrderEventPublisher(KafkaTemplate<String, OrderEvent> kafkaTemplate,
                              @Value("${kafka.topics.order-events:order-events}") String orderEventsTopic) {
        this.kafkaTemplate = kafkaTemplate;
        this.orderEventsTopic = orderEventsTopic;
    }
    
    public void publishOrderEvent(OrderEvent event) {
        try {
            logger.info("Publishing order event: {} for order: {}", event.getEventType(), event.getOrderId());
            
            CompletableFuture<SendResult<String, OrderEvent>> future = 
                    kafkaTemplate.send(orderEventsTopic, event.getOrderId().toString(), event);
            
            future.whenComplete((result, exception) -> {
                if (exception == null) {
                    logger.info("Successfully published order event: {} for order: {} to topic: {}", 
                               event.getEventType(), event.getOrderId(), orderEventsTopic);
                } else {
                    logger.error("Failed to publish order event: {} for order: {}", 
                                event.getEventType(), event.getOrderId(), exception);
                }
            });
            
        } catch (Exception e) {
            logger.error("Error publishing order event: {} for order: {}", 
                        event.getEventType(), event.getOrderId(), e);
            throw e;
        }
    }
}