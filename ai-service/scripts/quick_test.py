#!/usr/bin/env python3
"""
Quick test script for ML prediction models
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

def generate_small_test_data() -> pd.DataFrame:
    """Generate small synthetic test data"""
    start_time = datetime.now() - timedelta(hours=2)
    timestamps = pd.date_range(start=start_time, periods=50, freq='2min')
    
    n_points = len(timestamps)
    hours = np.array([ts.hour for ts in timestamps])
    
    # Simple pattern
    daily_pattern = 1 + 0.3 * np.sin(2 * np.pi * hours / 24)
    noise = np.random.normal(0, 0.05, n_points)
    
    base_rps = 10
    rps = base_rps * daily_pattern + noise
    rps = np.maximum(rps, 0.1)
    
    latency = 50 + rps * 1.2 + np.random.normal(0, 2, n_points)
    latency = np.maximum(latency, 10)
    
    error_rate = 0.01 + (rps / 100) * 0.02 + np.random.normal(0, 0.002, n_points)
    error_rate = np.clip(error_rate, 0, 0.05)
    
    return pd.DataFrame({
        'timestamp': timestamps,
        'rps': rps,
        'latency': latency,
        'error_rate': error_rate
    })

def quick_test():
    """Quick test of ML models"""
    logger.info("Running quick ML model test...")
    
    # Generate test data
    data = generate_small_test_data()
    logger.info(f"Generated {len(data)} data points")
    
    try:
        # Test LSTM with small epochs
        logger.info("Testing LSTM model...")
        lstm = LSTMPredictor(sequence_length=5, features=3)
        lstm_metrics = lstm.train(data, epochs=5, batch_size=8)
        logger.info(f"LSTM training completed: {lstm_metrics}")
        
        # Test prediction
        recent_data = data.tail(10)
        lstm_prediction = lstm.predict(recent_data)
        logger.info(f"LSTM prediction: RPS={lstm_prediction['predicted_rps']:.2f}, confidence={lstm_prediction['confidence']:.2f}")
        
        # Test Prophet
        logger.info("Testing Prophet model...")
        prophet = ProphetPredictor()
        prophet_metrics = prophet.train(data)
        logger.info(f"Prophet training completed: {prophet_metrics}")
        
        # Test prediction
        prophet_prediction = prophet.predict(recent_data)
        logger.info(f"Prophet prediction: RPS={prophet_prediction['predicted_rps']:.2f}, confidence={prophet_prediction['confidence']:.2f}")
        
        # Test training pipeline
        logger.info("Testing training pipeline...")
        pipeline = ModelTrainingPipeline()
        
        # Test ensemble prediction
        ensemble_prediction = pipeline.generate_ensemble_prediction('test-service', recent_data)
        logger.info(f"Ensemble prediction: RPS={ensemble_prediction['predicted_rps']:.2f}, confidence={ensemble_prediction['confidence']:.2f}, type={ensemble_prediction['model_type']}")
        
        logger.info("✓ All ML models working correctly!")
        return True
        
    except Exception as e:
        logger.error(f"Quick test failed: {e}")
        return False

if __name__ == "__main__":
    success = quick_test()
    print(f"\nQuick test result: {'PASSED' if success else 'FAILED'}")
    sys.exit(0 if success else 1)