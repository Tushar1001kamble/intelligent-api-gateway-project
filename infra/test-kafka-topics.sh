#!/bin/bash

echo "Testing Kafka topic creation..."

# Wait for Kafka to be ready
echo "Waiting for Kafka to be ready..."
until docker exec kafka kafka-topics --bootstrap-server localhost:29092 --list > /dev/null 2>&1; do
  echo "Kafka not ready yet, waiting..."
  sleep 2
done

echo "Kafka is ready. Listing topics..."

# List all topics
echo "Current topics:"
docker exec kafka kafka-topics --bootstrap-server localhost:29092 --list

# Check if required topics exist
echo ""
echo "Checking required topics..."

if docker exec kafka kafka-topics --bootstrap-server localhost:29092 --list | grep -q "gateway.requests"; then
    echo "✓ gateway.requests topic exists"
else
    echo "✗ gateway.requests topic missing"
fi

if docker exec kafka kafka-topics --bootstrap-server localhost:29092 --list | grep -q "gateway.predictions"; then
    echo "✓ gateway.predictions topic exists"
else
    echo "✗ gateway.predictions topic missing"
fi

# Show topic details
echo ""
echo "Topic details:"
echo "gateway.requests:"
docker exec kafka kafka-topics --bootstrap-server localhost:29092 --describe --topic gateway.requests

echo ""
echo "gateway.predictions:"
docker exec kafka kafka-topics --bootstrap-server localhost:29092 --describe --topic gateway.predictions

echo ""
echo "Kafka topic test completed!"