#!/usr/bin/env python3
"""
Test script for ML prediction models
"""

import sys
import os
import pandas as pd
import numpy as np
from datetime import datetime, timedelta
import logging

# Add parent directory to path to import models
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from model.lstm_predictor import LSTMPredictor
from model.prophet_predictor import ProphetPredictor
from model.training_pipeline import ModelTrainingPipeline

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def generate_test_data(days: int = 7) -> pd.DataFrame:
    """Generate synthetic test data"""
    start_time = datetime.now() - timedelta(days=days)
    timestamps = pd.date_range(start=start_time, periods=days*24*12, freq='5min')
    
    n_points = len(timestamps)
    hours = np.array([ts.hour for ts in timestamps])
    
    # Daily pattern
    daily_pattern = 1 + 0.5 * np.sin(2 * np.pi * hours / 24 - np.pi/2)
    
    # Random noise
    noise = np.random.normal(0, 0.1, n_points)
    
    # Generate RPS values
    base_rps = 15
    rps = base_rps * daily_pattern + noise
    rps = np.maximum(rps, 0.1)
    
    # Generate correlated latency and error rate
    latency = 50 + rps * 1.5 + np.random.normal(0, 3, n_points)
    latency = np.maximum(latency, 10)
    
    error_rate = 0.01 + (rps / 100) * 0.03 + np.random.normal(0, 0.003, n_points)
    error_rate = np.clip(error_rate, 0, 0.1)
    
    return pd.DataFrame({
        'timestamp': timestamps,
        'rps': rps,
        'latency': latency,
        'error_rate': error_rate
    })

def test_lstm_model():
    """Test LSTM model training and prediction"""
    logger.info("Testing LSTM model...")
    
    # Generate test data
    data = generate_test_data(days=5)
    logger.info(f"Generated {len(data)} data points for LSTM testing")
    
    # Initialize and train model
    lstm = LSTMPredictor(sequence_length=10, features=3)
    
    try:
        # Train model
        metrics = lstm.train(data, epochs=20, batch_size=16)
        logger.info(f"LSTM training metrics: {metrics}")
        
        # Make prediction
        recent_data = data.tail(15)  # Use last 15 points for prediction
        prediction = lstm.predict(recent_data)
        logger.info(f"LSTM prediction: {prediction}")
        
        # Test model persistence
        save_success = lstm.save_model("test_service")
        logger.info(f"Model save successful: {save_success}")
        
        # Test model loading
        new_lstm = LSTMPredictor()
        load_success = new_lstm.load_model("test_service")
        logger.info(f"Model load successful: {load_success}")
        
        if load_success:
            # Test prediction with loaded model
            loaded_prediction = new_lstm.predict(recent_data)
            logger.info(f"Loaded model prediction: {loaded_prediction}")
        
        return True
        
    except Exception as e:
        logger.error(f"LSTM test failed: {e}")
        return False

def test_prophet_model():
    """Test Prophet model training and prediction"""
    logger.info("Testing Prophet model...")
    
    # Generate test data
    data = generate_test_data(days=14)  # Prophet works better with more data
    logger.info(f"Generated {len(data)} data points for Prophet testing")
    
    # Initialize and train model
    prophet = ProphetPredictor()
    
    try:
        # Train model
        metrics = prophet.train(data)
        logger.info(f"Prophet training metrics: {metrics}")
        
        # Make prediction
        recent_data = data.tail(50)  # Use last 50 points for prediction
        prediction = prophet.predict(recent_data)
        logger.info(f"Prophet prediction: {prediction}")
        
        # Test model persistence
        save_success = prophet.save_model("test_service")
        logger.info(f"Model save successful: {save_success}")
        
        # Test model loading
        new_prophet = ProphetPredictor()
        load_success = new_prophet.load_model("test_service")
        logger.info(f"Model load successful: {load_success}")
        
        if load_success:
            # Test prediction with loaded model
            loaded_prediction = new_prophet.predict(recent_data)
            logger.info(f"Loaded model prediction: {loaded_prediction}")
        
        # Test forecast components
        components = prophet.get_forecast_components(recent_data, periods=12)
        if components is not None:
            logger.info(f"Forecast components shape: {components.shape}")
        
        return True
        
    except Exception as e:
        logger.error(f"Prophet test failed: {e}")
        return False

def test_training_pipeline():
    """Test the complete training pipeline"""
    logger.info("Testing training pipeline...")
    
    # Generate test data for multiple services
    services = ['user-service', 'product-service', 'order-service']
    
    pipeline = ModelTrainingPipeline()
    
    try:
        for service in services:
            logger.info(f"Testing pipeline for {service}")
            
            # Generate service-specific data
            data = generate_test_data(days=10)
            
            # Train models
            training_result = pipeline.train_models_for_service(service, data, force_retrain=True)
            logger.info(f"Training result for {service}: {training_result}")
            
            # Test ensemble prediction
            recent_data = data.tail(20)
            ensemble_prediction = pipeline.generate_ensemble_prediction(service, recent_data)
            logger.info(f"Ensemble prediction for {service}: {ensemble_prediction}")
        
        # Test model status
        status = pipeline.get_model_status()
        logger.info(f"Pipeline status: {status}")
        
        return True
        
    except Exception as e:
        logger.error(f"Training pipeline test failed: {e}")
        return False

def main():
    """Run all tests"""
    logger.info("Starting ML model tests...")
    
    tests = [
        ("LSTM Model", test_lstm_model),
        ("Prophet Model", test_prophet_model),
        ("Training Pipeline", test_training_pipeline)
    ]
    
    results = {}
    
    for test_name, test_func in tests:
        logger.info(f"\n{'='*50}")
        logger.info(f"Running {test_name} test...")
        logger.info(f"{'='*50}")
        
        try:
            results[test_name] = test_func()
        except Exception as e:
            logger.error(f"Test {test_name} failed with exception: {e}")
            results[test_name] = False
    
    # Print summary
    logger.info(f"\n{'='*50}")
    logger.info("TEST SUMMARY")
    logger.info(f"{'='*50}")
    
    for test_name, success in results.items():
        status = "PASSED" if success else "FAILED"
        logger.info(f"{test_name}: {status}")
    
    all_passed = all(results.values())
    logger.info(f"\nOverall result: {'ALL TESTS PASSED' if all_passed else 'SOME TESTS FAILED'}")
    
    return all_passed

if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)