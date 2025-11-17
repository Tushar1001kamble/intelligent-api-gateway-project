#!/usr/bin/env python3
"""
Test script to verify ML model imports and basic functionality
"""

import sys
import os
import logging

# Add parent directory to path to import models
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def test_imports():
    """Test if all required modules can be imported"""
    logger.info("Testing imports...")
    
    try:
        # Test basic imports
        import pandas as pd
        import numpy as np
        from datetime import datetime, timedelta
        logger.info("✓ Basic dependencies imported successfully")
        
        # Test TensorFlow import
        try:
            import tensorflow as tf
            logger.info("✓ TensorFlow imported successfully")
            tf_available = True
        except ImportError as e:
            logger.warning(f"✗ TensorFlow not available: {e}")
            tf_available = False
        
        # Test Prophet import
        try:
            from prophet import Prophet
            logger.info("✓ Prophet imported successfully")
            prophet_available = True
        except ImportError as e:
            logger.warning(f"✗ Prophet not available: {e}")
            prophet_available = False
        
        # Test model imports (should work even without TF/Prophet if structured correctly)
        try:
            from model.training_pipeline import ModelTrainingPipeline
            logger.info("✓ Training pipeline imported successfully")
        except ImportError as e:
            logger.error(f"✗ Training pipeline import failed: {e}")
            return False
        
        if tf_available:
            try:
                from model.lstm_predictor import LSTMPredictor
                logger.info("✓ LSTM predictor imported successfully")
            except ImportError as e:
                logger.error(f"✗ LSTM predictor import failed: {e}")
        
        if prophet_available:
            try:
                from model.prophet_predictor import ProphetPredictor
                logger.info("✓ Prophet predictor imported successfully")
            except ImportError as e:
                logger.error(f"✗ Prophet predictor import failed: {e}")
        
        return True
        
    except Exception as e:
        logger.error(f"Import test failed: {e}")
        return False

def test_basic_functionality():
    """Test basic functionality without requiring ML libraries"""
    logger.info("Testing basic functionality...")
    
    try:
        import pandas as pd
        import numpy as np
        from datetime import datetime, timedelta
        
        # Test data generation
        start_time = datetime.now() - timedelta(days=1)
        timestamps = pd.date_range(start=start_time, periods=100, freq='1min')
        
        data = pd.DataFrame({
            'timestamp': timestamps,
            'rps': np.random.uniform(5, 20, 100),
            'latency': np.random.uniform(30, 100, 100),
            'error_rate': np.random.uniform(0, 0.05, 100)
        })
        
        logger.info(f"✓ Generated test data with {len(data)} points")
        
        # Test data processing
        recent_data = data.tail(10)
        current_rps = recent_data['rps'].mean()
        
        logger.info(f"✓ Data processing successful, current RPS: {current_rps:.2f}")
        
        return True
        
    except Exception as e:
        logger.error(f"Basic functionality test failed: {e}")
        return False

def main():
    """Run basic tests"""
    logger.info("Starting basic ML model tests...")
    
    tests = [
        ("Import Test", test_imports),
        ("Basic Functionality", test_basic_functionality)
    ]
    
    results = {}
    
    for test_name, test_func in tests:
        logger.info(f"\n{'='*40}")
        logger.info(f"Running {test_name}...")
        logger.info(f"{'='*40}")
        
        try:
            results[test_name] = test_func()
        except Exception as e:
            logger.error(f"Test {test_name} failed with exception: {e}")
            results[test_name] = False
    
    # Print summary
    logger.info(f"\n{'='*40}")
    logger.info("TEST SUMMARY")
    logger.info(f"{'='*40}")
    
    for test_name, success in results.items():
        status = "PASSED" if success else "FAILED"
        logger.info(f"{test_name}: {status}")
    
    all_passed = all(results.values())
    logger.info(f"\nOverall result: {'ALL TESTS PASSED' if all_passed else 'SOME TESTS FAILED'}")
    
    return all_passed

if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)