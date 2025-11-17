import pandas as pd
import numpy as np
import logging
from typing import Dict, List, Optional, Tuple
from datetime import datetime, timedelta
import asyncio
import threading
import time

from .lstm_predictor import LSTMPredictor
from .prophet_predictor import ProphetPredictor

logger = logging.getLogger(__name__)

class ModelTrainingPipeline:
    """Coordinated training pipeline for LSTM and Prophet models"""
    
    def __init__(self):
        """Initialize the training pipeline"""
        self.lstm_models: Dict[str, LSTMPredictor] = {}
        self.prophet_models: Dict[str, ProphetPredictor] = {}
        self.training_status: Dict[str, Dict] = {}
        self.last_training_time: Dict[str, datetime] = {}
        
        # Training configuration
        self.min_data_points = 20
        self.retrain_interval_hours = 6
        self.max_concurrent_training = 2
        self.training_semaphore = threading.Semaphore(self.max_concurrent_training)
    
    def _convert_timeseries_to_dataframe(self, time_series_data) -> pd.DataFrame:
        """
        Convert TimeSeriesData object to pandas DataFrame
        
        Args:
            time_series_data: TimeSeriesData object with time_windows, rps_values, etc.
            
        Returns:
            DataFrame with timestamp, rps, latency, error_rate columns
        """
        try:
            if hasattr(time_series_data, 'time_windows'):
                # Convert TimeSeriesData object
                return pd.DataFrame({
                    'timestamp': time_series_data.time_windows,
                    'rps': time_series_data.rps_values,
                    'latency': time_series_data.latency_values,
                    'error_rate': time_series_data.error_rates
                })
            elif isinstance(time_series_data, pd.DataFrame):
                # Already a DataFrame
                return time_series_data
            else:
                # Try to convert from dict-like structure
                return pd.DataFrame(time_series_data)
        except Exception as e:
            logger.error(f"Error converting time series data: {e}")
            return pd.DataFrame()
    
    def _should_retrain(self, service: str) -> bool:
        """
        Check if a service model should be retrained
        
        Args:
            service: Service name
            
        Returns:
            True if retraining is needed
        """
        if service not in self.last_training_time:
            return True
        
        time_since_training = datetime.now() - self.last_training_time[service]
        return time_since_training.total_seconds() > (self.retrain_interval_hours * 3600)
    
    def train_models_for_service(self, service: str, time_series_data, force_retrain: bool = False) -> Dict:
        """
        Train both LSTM and Prophet models for a specific service
        
        Args:
            service: Service name
            time_series_data: Time series data for training
            force_retrain: Force retraining even if recently trained
            
        Returns:
            Training results dictionary
        """
        try:
            # Check if retraining is needed
            if not force_retrain and not self._should_retrain(service):
                logger.info(f"Skipping training for {service} - recently trained")
                return self.training_status.get(service, {})
            
            # Acquire training semaphore to limit concurrent training
            if not self.training_semaphore.acquire(blocking=False):
                logger.warning(f"Training queue full, skipping training for {service}")
                return {}
            
            try:
                logger.info(f"Starting model training for service: {service}")
                
                # Convert time series data to DataFrame
                df = self._convert_timeseries_to_dataframe(time_series_data)
                
                if len(df) < self.min_data_points:
                    logger.warning(f"Insufficient data for {service}: {len(df)} points (need {self.min_data_points})")
                    # Still train with synthetic data
                    df = None
                
                # Initialize models if not exists
                if service not in self.lstm_models:
                    self.lstm_models[service] = LSTMPredictor()
                if service not in self.prophet_models:
                    self.prophet_models[service] = ProphetPredictor()
                
                # Try to load existing models first
                lstm_loaded = self.lstm_models[service].load_model(service)
                prophet_loaded = self.prophet_models[service].load_model(service)
                
                results = {
                    'service': service,
                    'training_time': datetime.now().isoformat(),
                    'data_points': len(df) if df is not None else 0,
                    'models': {}
                }
                
                # Train LSTM model
                try:
                    logger.info(f"Training LSTM model for {service}")
                    lstm_metrics = self.lstm_models[service].train(df)
                    
                    # Save trained model
                    self.lstm_models[service].save_model(service)
                    
                    results['models']['lstm'] = {
                        'status': 'success',
                        'metrics': lstm_metrics,
                        'loaded_existing': lstm_loaded
                    }
                    logger.info(f"LSTM training completed for {service}")
                    
                except Exception as e:
                    logger.error(f"LSTM training failed for {service}: {e}")
                    results['models']['lstm'] = {
                        'status': 'failed',
                        'error': str(e),
                        'loaded_existing': lstm_loaded
                    }
                
                # Train Prophet model
                try:
                    logger.info(f"Training Prophet model for {service}")
                    prophet_metrics = self.prophet_models[service].train(df)
                    
                    # Save trained model
                    self.prophet_models[service].save_model(service)
                    
                    results['models']['prophet'] = {
                        'status': 'success',
                        'metrics': prophet_metrics,
                        'loaded_existing': prophet_loaded
                    }
                    logger.info(f"Prophet training completed for {service}")
                    
                except Exception as e:
                    logger.error(f"Prophet training failed for {service}: {e}")
                    results['models']['prophet'] = {
                        'status': 'failed',
                        'error': str(e),
                        'loaded_existing': prophet_loaded
                    }
                
                # Update training status
                self.training_status[service] = results
                self.last_training_time[service] = datetime.now()
                
                logger.info(f"Model training completed for service: {service}")
                return results
                
            finally:
                self.training_semaphore.release()
                
        except Exception as e:
            logger.error(f"Error in model training pipeline for {service}: {e}")
            return {
                'service': service,
                'status': 'failed',
                'error': str(e),
                'training_time': datetime.now().isoformat()
            }
    
    def generate_ensemble_prediction(self, service: str, recent_data, prediction_horizon: int = 5) -> Dict:
        """
        Generate ensemble predictions using both LSTM and Prophet models
        
        Args:
            service: Service name
            recent_data: Recent time series data
            prediction_horizon: Prediction horizon in minutes
            
        Returns:
            Ensemble prediction results
        """
        try:
            # Convert data to DataFrame
            df = self._convert_timeseries_to_dataframe(recent_data)
            
            if len(df) == 0:
                raise ValueError("No valid data for prediction")
            
            predictions = {}
            
            # Get LSTM prediction
            if service in self.lstm_models and self.lstm_models[service].is_trained:
                try:
                    lstm_pred = self.lstm_models[service].predict(df, prediction_horizon)
                    predictions['lstm'] = lstm_pred
                except Exception as e:
                    logger.error(f"LSTM prediction failed for {service}: {e}")
                    predictions['lstm'] = None
            
            # Get Prophet prediction
            if service in self.prophet_models and self.prophet_models[service].is_trained:
                try:
                    prophet_pred = self.prophet_models[service].predict(df, prediction_horizon)
                    predictions['prophet'] = prophet_pred
                except Exception as e:
                    logger.error(f"Prophet prediction failed for {service}: {e}")
                    predictions['prophet'] = None
            
            # Create ensemble prediction
            if predictions.get('lstm') and predictions.get('prophet'):
                # Weighted ensemble based on confidence scores
                lstm_conf = predictions['lstm']['confidence']
                prophet_conf = predictions['prophet']['confidence']
                
                total_conf = lstm_conf + prophet_conf
                if total_conf > 0:
                    lstm_weight = lstm_conf / total_conf
                    prophet_weight = prophet_conf / total_conf
                else:
                    lstm_weight = prophet_weight = 0.5
                
                # Weighted average of predictions
                ensemble_rps = (
                    lstm_weight * predictions['lstm']['predicted_rps'] +
                    prophet_weight * predictions['prophet']['predicted_rps']
                )
                
                # Combined confidence (average weighted by individual confidences)
                ensemble_confidence = (lstm_conf + prophet_conf) / 2
                
                # Scale flag if either model suggests scaling
                scale_flag = predictions['lstm']['scale_flag'] or predictions['prophet']['scale_flag']
                
                # Use the higher rate limit if both suggest scaling
                new_rate_limit = None
                if scale_flag:
                    lstm_limit = predictions['lstm'].get('new_rate_limit', 0) or 0
                    prophet_limit = predictions['prophet'].get('new_rate_limit', 0) or 0
                    new_rate_limit = max(lstm_limit, prophet_limit)
                
                ensemble_result = {
                    'predicted_rps': float(ensemble_rps),
                    'confidence': float(ensemble_confidence),
                    'scale_flag': bool(scale_flag),
                    'new_rate_limit': new_rate_limit,
                    'model_type': 'Ensemble',
                    'current_rps': predictions['lstm']['current_rps'],
                    'individual_predictions': predictions,
                    'weights': {
                        'lstm': float(lstm_weight),
                        'prophet': float(prophet_weight)
                    }
                }
                
            elif predictions.get('lstm'):
                # Only LSTM available
                ensemble_result = predictions['lstm'].copy()
                ensemble_result['model_type'] = 'LSTM_only'
                ensemble_result['individual_predictions'] = predictions
                
            elif predictions.get('prophet'):
                # Only Prophet available
                ensemble_result = predictions['prophet'].copy()
                ensemble_result['model_type'] = 'Prophet_only'
                ensemble_result['individual_predictions'] = predictions
                
            else:
                # No models available - fallback to simple prediction
                current_rps = df['rps'].iloc[-1] if len(df) > 0 else 0
                ensemble_result = {
                    'predicted_rps': float(current_rps * 1.1),  # Simple 10% increase
                    'confidence': 0.3,  # Low confidence
                    'scale_flag': False,
                    'new_rate_limit': None,
                    'model_type': 'Fallback',
                    'current_rps': float(current_rps),
                    'individual_predictions': predictions
                }
            
            return ensemble_result
            
        except Exception as e:
            logger.error(f"Error generating ensemble prediction for {service}: {e}")
            raise
    
    def get_model_status(self, service: str = None) -> Dict:
        """
        Get training status for models
        
        Args:
            service: Specific service name, or None for all services
            
        Returns:
            Model status information
        """
        try:
            if service:
                return {
                    'service': service,
                    'lstm_trained': service in self.lstm_models and self.lstm_models[service].is_trained,
                    'prophet_trained': service in self.prophet_models and self.prophet_models[service].is_trained,
                    'last_training': self.last_training_time.get(service),
                    'training_status': self.training_status.get(service, {})
                }
            else:
                all_services = set(self.lstm_models.keys()) | set(self.prophet_models.keys())
                return {
                    service_name: self.get_model_status(service_name)
                    for service_name in all_services
                }
                
        except Exception as e:
            logger.error(f"Error getting model status: {e}")
            return {}
    
    def initialize_models_for_service(self, service: str) -> bool:
        """
        Initialize and try to load existing models for a service
        
        Args:
            service: Service name
            
        Returns:
            True if at least one model was loaded successfully
        """
        try:
            # Initialize models
            if service not in self.lstm_models:
                self.lstm_models[service] = LSTMPredictor()
            if service not in self.prophet_models:
                self.prophet_models[service] = ProphetPredictor()
            
            # Try to load existing models
            lstm_loaded = self.lstm_models[service].load_model(service)
            prophet_loaded = self.prophet_models[service].load_model(service)
            
            if lstm_loaded or prophet_loaded:
                logger.info(f"Loaded existing models for {service} (LSTM: {lstm_loaded}, Prophet: {prophet_loaded})")
                return True
            else:
                logger.info(f"No existing models found for {service}")
                return False
                
        except Exception as e:
            logger.error(f"Error initializing models for {service}: {e}")
            return False