# Kafka Infrastructure Documentation

## Overview

This document describes the Kafka infrastructure setup for the Intelligent API Gateway system, including topic configuration, producer/consumer setup, and message formats.

## Kafka Topics

### 1. gateway.requests

**Purpose**: Stores all gateway request logs for AI analysis and monitoring.

**Configuration**:
- Partitions: 3
- Replication Factor: 1
- Retention: 7 days (604800000 ms)
- Cleanup Policy: delete

**Message Format**:
```json
{
  "timestamp": "2025-11-02T14:05:12.345Z",
  "request_id": "req-abc123",
  "ip": "203.0.113.5",
  "user_id": "user-123",
  "route": "/api/products",
  "method": "GET",
  "status": 200,
  "latency_ms": 26,
  "user_agent": "Mozilla/5.0..."
}
```

**Producers**: API Gateway (RequestLoggingFilter)
**Consumers**: AI Prediction Service

### 2. gateway.predictions

**Purpose**: Stores AI-generated traffic predictions and rate limit recommendations.

**Configuration**:
- Partitions: 1
- Replication Factor: 1
- Retention: 1 day (86400000 ms)
- Cleanup Policy: delete

**Message Format**:
```json
{
  "window_start": "2025-11-02T14:00:00Z",
  "window_end": "2025-11-02T14:05:00Z",
  "service": "product-service",
  "predicted_rps": 420.0,
  "confidence": 0.87,
  "scale_flag": true,
  "new_rate_limit": 600
}
```

**Producers**: AI Prediction Service
**Consumers**: API Gateway (PredictionConsumerService)

## Gateway Configuration

### Producer Configuration

The API Gateway acts as a Kafka producer to send request logs:

```yaml
spring:
  kafka:
    bootstrap-servers: ${KAFKA_BOOTSTRAP_SERVERS:localhost:9092}
    producer:
      key-serializer: org.apache.kafka.common.serialization.StringSerializer
      value-serializer: org.apache.kafka.common.serialization.StringSerializer
      acks: 1
      retries: 3
```

### Consumer Configuration

The API Gateway also acts as a Kafka consumer to receive AI predictions:

```yaml
spring:
  kafka:
    consumer:
      group-id: gateway-prediction-consumer
      key-deserializer: org.apache.kafka.common.serialization.StringDeserializer
      value-deserializer: org.apache.kafka.common.serialization.StringDeserializer
      auto-offset-reset: earliest
      enable-auto-commit: true
```

## AI Service Configuration

The AI service uses Python kafka-python library:

```python
# Producer for predictions
producer = KafkaProducer(
    bootstrap_servers=KAFKA_BOOTSTRAP_SERVERS,
    value_serializer=lambda v: json.dumps(v).encode('utf-8'),
    key_serializer=lambda k: k.encode('utf-8') if k else None
)

# Consumer for gateway requests
consumer = KafkaConsumer(
    'gateway.requests',
    bootstrap_servers=KAFKA_BOOTSTRAP_SERVERS,
    group_id='ai-prediction-service',
    value_deserializer=lambda m: json.loads(m.decode('utf-8')),
    auto_offset_reset='earliest',
    enable_auto_commit=True
)
```

## Message Flow

1. **Request Logging Flow**:
   - Client sends request to Gateway
   - RequestLoggingFilter processes request
   - Request details logged to `gateway.requests` topic
   - AI service consumes and analyzes request patterns

2. **Prediction Flow**:
   - AI service generates traffic predictions
   - Predictions published to `gateway.predictions` topic
   - Gateway PredictionConsumerService receives predictions
   - Rate limits updated dynamically based on predictions

## Error Handling

### Gateway Error Handling

- Kafka logging errors don't fail the request
- Failed messages are logged but request continues
- Circuit breaker pattern for Kafka connectivity

### AI Service Error Handling

- Invalid messages are logged and skipped
- Consumer continues processing on errors
- Dead letter queue for failed predictions (future enhancement)

## Monitoring and Testing

### Topic Verification

Use the provided script to verify topic creation:

```bash
./infra/test-kafka-topics.sh
```

### Message Monitoring

Monitor message flow using Kafka console tools:

```bash
# Monitor gateway requests
docker exec kafka kafka-console-consumer --bootstrap-server localhost:29092 --topic gateway.requests --from-beginning

# Monitor predictions
docker exec kafka kafka-console-consumer --bootstrap-server localhost:29092 --topic gateway.predictions --from-beginning
```

### Health Checks

- Gateway: `/actuator/health` includes Kafka connectivity
- AI Service: `/health` endpoint shows Kafka connection status
- AI Service: `/metrics` endpoint shows buffer and processing stats

## Performance Considerations

### Gateway Performance

- Asynchronous Kafka publishing to avoid blocking requests
- Batch processing for high-throughput scenarios
- Connection pooling for Kafka producers

### AI Service Performance

- Batch consumption of gateway requests
- Efficient data structures for request analysis
- Configurable prediction generation intervals

## Security

- Internal network communication (no external Kafka access)
- No sensitive data in Kafka messages (user IDs are anonymized)
- Retention policies to limit data storage duration

## Troubleshooting

### Common Issues

1. **Topics not created**: Check kafka-init service logs
2. **Consumer lag**: Monitor consumer group status
3. **Connection issues**: Verify network connectivity and bootstrap servers
4. **Serialization errors**: Check message format compatibility

### Debug Commands

```bash
# Check topic status
docker exec kafka kafka-topics --bootstrap-server localhost:29092 --list

# Check consumer group status
docker exec kafka kafka-consumer-groups --bootstrap-server localhost:29092 --describe --group gateway-prediction-consumer

# Check Kafka logs
docker logs kafka
```