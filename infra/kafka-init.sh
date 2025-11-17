#!/bin/bash

# Wait for Kafka to be ready
echo "Waiting for Kafka to be ready..."
until kafka-topics --bootstrap-server kafka:29092 --list > /dev/null 2>&1; do
  echo "Kafka not ready yet, waiting..."
  sleep 5
done

echo "Kafka is ready. Creating topics..."

# Create gateway.requests topic
kafka-topics --bootstrap-server kafka:29092 \
  --create \
  --if-not-exists \
  --topic gateway.requests \
  --partitions 3 \
  --replication-factor 1 \
  --config retention.ms=604800000 \
  --config cleanup.policy=delete

echo "Created topic: gateway.requests"

# Create gateway.predictions topic
kafka-topics --bootstrap-server kafka:29092 \
  --create \
  --if-not-exists \
  --topic gateway.predictions \
  --partitions 1 \
  --replication-factor 1 \
  --config retention.ms=86400000 \
  --config cleanup.policy=delete

echo "Created topic: gateway.predictions"

# Create product.cache.invalidation topic
kafka-topics --bootstrap-server kafka:29092 \
  --create \
  --if-not-exists \
  --topic product.cache.invalidation \
  --partitions 1 \
  --replication-factor 1 \
  --config retention.ms=3600000 \
  --config cleanup.policy=delete

echo "Created topic: product.cache.invalidation"

# List all topics to verify
echo "Current topics:"
kafka-topics --bootstrap-server kafka:29092 --list

echo "Kafka topic initialization completed!"