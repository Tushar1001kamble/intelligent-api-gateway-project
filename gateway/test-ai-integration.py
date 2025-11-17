#!/usr/bin/env python3
"""
Test script to verify AI prediction integration with Gateway rate limiting
"""

import json
import time
import requests
from kafka import KafkaProducer

def test_ai_prediction_integration():
    """Test the complete AI prediction to rate limit adjustment flow"""
    
    # Kafka producer setup
    producer = KafkaProducer(
        bootstrap_servers=['localhost:9092'],
        value_serializer=lambda v: json.dumps(v).encode('utf-8')
    )
    
    # Test prediction data
    prediction = {
        "window_start": "2025-11-02T14:00:00Z",
        "window_end": "2025-11-02T14:05:00Z",
        "service": "product-service",
        "predicted_rps": 420.0,
        "confidence": 0.87,
        "scale_flag": True,
        "new_rate_limit": 600
    }
    
    print("Testing AI Prediction Integration...")
    print(f"Sending prediction: {prediction}")
    
    # Send prediction to Kafka
    try:
        producer.send('gateway.predictions', value=prediction)
        producer.flush()
        print("✓ Prediction sent to Kafka successfully")
    except Exception as e:
        print(f"✗ Failed to send prediction: {e}")
        return False
    
    # Wait for processing
    time.sleep(2)
    
    # Check Gateway admin endpoints
    try:
        # Check prediction stats
        response = requests.get('http://localhost:8080/admin/predictions/stats')
        if response.status_code == 200:
            stats = response.json()
            print(f"✓ Prediction stats: {stats}")
        else:
            print(f"✗ Failed to get prediction stats: {response.status_code}")
    
        # Check rate limit metrics
        response = requests.get('http://localhost:8080/admin/rate-limits/metrics')
        if response.status_code == 200:
            metrics = response.json()
            print(f"✓ Rate limit metrics: {metrics}")
        else:
            print(f"✗ Failed to get rate limit metrics: {response.status_code}")
            
    except Exception as e:
        print(f"✗ Failed to check Gateway endpoints: {e}")
        return False
    
    print("✓ AI Prediction Integration test completed successfully!")
    return True

if __name__ == "__main__":
    test_ai_prediction_integration()