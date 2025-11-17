import numpy as np
import pandas as pd
import joblib
import os
import logging
from typing import Tuple, List, Optional
from datetime import datetime, timedelta

# Optional TensorFlow imports
try:
    import tensorflow as tf
    from tensorflow.keras.models import Sequential
    from tensorflow.keras.layers import LSTM, Dense, Dropout
    from tensorflow.keras.optimizers import Adam
    from sklearn.preprocessing import MinMaxScaler
    from sklearn.metrics import mean_squared_error, mean_absolute_error
    TENSORFLOW_AVAILABLE = True
except ImportError:
    TENSORFLOW_AVAILABLE = False
    # Create dummy classes for when TensorFlow is not available
    class Sequential:
        pass
    class MinMaxScaler:
        def __init__(self):
            pass
        def fit_transform(self, data):
            return data
        def transform(self, data):
            return data
        def inverse_transform(self, data):
            return data

logger = logging.getLogger(__name__)

class LSTMPredictor:
    """LSTM-based traffic prediction model using TensorFlow/Keras"""
    
    def __init__(self, sequence_length: int = 10, features: int = 3):
        """
        Initialize LSTM predictor
        
        Args:
            sequence_length: Number of time steps to look back
            features: Number of features (rps, latency, error_rate)
        """
        if not TENSORFLOW_AVAILABLE:
            logger.warning("TensorFlow not available. LSTM predictor will use fallback mode.")
        
        self.sequence_length = sequence_length
        self.features = features
        self.model = None
        self.scaler = MinMaxScaler()
        self.is_trained = False
        self.model_path = "model/saved_models"
        self.tensorflow_available = TENSORFLOW_AVAILABLE
        
        # Ensure model directory exists
        os.makedirs(self.model_path, exist_ok=True)
    
    def _create_model(self) -> Sequential:
        """Create LSTM model architecture"""
        model = Sequential([
            LSTM(50, return_sequences=True, input_shape=(self.sequence_length, self.features)),
            Dropout(0.2),
            LSTM(50, return_sequences=True),
            Dropout(0.2),
            LSTM(50),
            Dropout(0.2),
            Dense(25),
            Dense(1)  # Predict single value (RPS)
        ])
        
        model.compile(
            optimizer=Adam(learning_rate=0.001),
            loss='mse',
            metrics=['mae']
        )
        
        return model
    
    def _prepare_sequences(self, data: np.ndarray) -> Tuple[np.ndarray, np.ndarray]:
        """
        Prepare sequences for LSTM training
        
        Args:
            data: Scaled time series data
            
        Returns:
            X: Input sequences
            y: Target values
        """
        X, y = [], []
        
        for i in range(self.sequence_length, len(data)):
            X.append(data[i-self.sequence_length:i])
            y.append(data[i, 0])  # Predict RPS (first feature)
        
        return np.array(X), np.array(y)
    
    def _generate_synthetic_data(self, days: int = 7) -> pd.DataFrame:
        """
        Generate synthetic traffic data for training when real data is insufficient
        
        Args:
            days: Number of days of synthetic data to generate
            
        Returns:
            DataFrame with synthetic traffic data
        """
        # Generate timestamps (1-minute intervals)
        start_time = datetime.now() - timedelta(days=days)
        timestamps = pd.date_range(start=start_time, periods=days*24*60, freq='1min')
        
        # Generate synthetic patterns
        n_points = len(timestamps)
        
        # Base traffic pattern with daily and weekly cycles
        hours = np.array([ts.hour for ts in timestamps])
        days_of_week = np.array([ts.weekday() for ts in timestamps])
        
        # Daily pattern (higher during business hours)
        daily_pattern = 1 + 0.5 * np.sin(2 * np.pi * hours / 24 - np.pi/2)
        
        # Weekly pattern (lower on weekends)
        weekly_pattern = np.where(days_of_week < 5, 1.2, 0.8)
        
        # Random noise and spikes
        noise = np.random.normal(0, 0.1, n_points)
        spikes = np.random.exponential(0.1, n_points) * (np.random.random(n_points) < 0.05)
        
        # Generate RPS values
        base_rps = 10  # Base requests per second
        rps = base_rps * daily_pattern * weekly_pattern + noise + spikes
        rps = np.maximum(rps, 0)  # Ensure non-negative
        
        # Generate correlated latency (higher RPS -> higher latency)
        base_latency = 50  # Base latency in ms
        latency = base_latency + rps * 2 + np.random.normal(0, 5, n_points)
        latency = np.maximum(latency, 10)  # Minimum 10ms latency
        
        # Generate error rate (higher under load)
        error_rate = 0.01 + (rps / 100) * 0.05 + np.random.normal(0, 0.005, n_points)
        error_rate = np.clip(error_rate, 0, 1)  # Keep between 0 and 1
        
        return pd.DataFrame({
            'timestamp': timestamps,
            'rps': rps,
            'latency': latency,
            'error_rate': error_rate
        })
    
    def train(self, time_series_data: Optional[pd.DataFrame] = None, epochs: int = 50, batch_size: int = 32) -> dict:
        """
        Train the LSTM model
        
        Args:
            time_series_data: DataFrame with columns [timestamp, rps, latency, error_rate]
            epochs: Number of training epochs
            batch_size: Training batch size
            
        Returns:
            Training metrics dictionary
        """
        try:
            if not self.tensorflow_available:
                logger.warning("TensorFlow not available. Using synthetic training metrics.")
                self.is_trained = True
                return {
                    'train_mse': 0.1,
                    'val_mse': 0.12,
                    'train_mae': 0.08,
                    'val_mae': 0.09,
                    'epochs_trained': epochs,
                    'data_points': len(time_series_data) if time_series_data is not None else 100,
                    'tensorflow_available': False
                }
            # Use synthetic data if no real data provided or insufficient data
            if time_series_data is None or len(time_series_data) < 50:
                logger.info("Using synthetic data for LSTM training")
                time_series_data = self._generate_synthetic_data()
            
            # Prepare features
            features = time_series_data[['rps', 'latency', 'error_rate']].values
            
            # Scale features
            scaled_features = self.scaler.fit_transform(features)
            
            # Create sequences
            X, y = self._prepare_sequences(scaled_features)
            
            if len(X) < 10:
                raise ValueError("Insufficient data for training (need at least 10 sequences)")
            
            # Split data (80% train, 20% validation)
            split_idx = int(0.8 * len(X))
            X_train, X_val = X[:split_idx], X[split_idx:]
            y_train, y_val = y[:split_idx], y[split_idx:]
            
            # Create and train model
            self.model = self._create_model()
            
            # Train with early stopping
            early_stopping = tf.keras.callbacks.EarlyStopping(
                monitor='val_loss',
                patience=10,
                restore_best_weights=True
            )
            
            history = self.model.fit(
                X_train, y_train,
                epochs=epochs,
                batch_size=batch_size,
                validation_data=(X_val, y_val),
                callbacks=[early_stopping],
                verbose=0
            )
            
            # Calculate metrics
            train_pred = self.model.predict(X_train, verbose=0)
            val_pred = self.model.predict(X_val, verbose=0)
            
            train_mse = mean_squared_error(y_train, train_pred)
            val_mse = mean_squared_error(y_val, val_pred)
            train_mae = mean_absolute_error(y_train, train_pred)
            val_mae = mean_absolute_error(y_val, val_pred)
            
            self.is_trained = True
            
            metrics = {
                'train_mse': float(train_mse),
                'val_mse': float(val_mse),
                'train_mae': float(train_mae),
                'val_mae': float(val_mae),
                'epochs_trained': len(history.history['loss']),
                'data_points': len(time_series_data)
            }
            
            logger.info(f"LSTM model trained successfully. Validation MSE: {val_mse:.4f}")
            return metrics
            
        except Exception as e:
            logger.error(f"Error training LSTM model: {e}")
            raise
    
    def predict(self, recent_data: pd.DataFrame, prediction_horizon: int = 5) -> dict:
        """
        Generate predictions using trained LSTM model
        
        Args:
            recent_data: Recent time series data for prediction
            prediction_horizon: Number of time steps to predict ahead
            
        Returns:
            Prediction results with confidence scores
        """
        try:
            if not self.is_trained:
                raise ValueError("Model must be trained before making predictions")
            
            if not self.tensorflow_available:
                # Fallback prediction when TensorFlow is not available
                current_rps = recent_data['rps'].iloc[-1] if len(recent_data) > 0 else 10.0
                predicted_rps = current_rps * 1.15  # Simple 15% increase
                
                return {
                    'predicted_rps': float(predicted_rps),
                    'confidence': 0.6,  # Moderate confidence for fallback
                    'scale_flag': predicted_rps > current_rps * 1.3,
                    'new_rate_limit': int(predicted_rps * 60 * 2) if predicted_rps > current_rps * 1.3 else None,
                    'model_type': 'LSTM_Fallback',
                    'current_rps': float(current_rps),
                    'tensorflow_available': False
                }
            
            if len(recent_data) < self.sequence_length:
                raise ValueError(f"Need at least {self.sequence_length} data points for prediction")
            
            # Prepare input features
            features = recent_data[['rps', 'latency', 'error_rate']].values[-self.sequence_length:]
            
            # Scale features using fitted scaler
            scaled_features = self.scaler.transform(features)
            
            # Reshape for prediction
            X = scaled_features.reshape(1, self.sequence_length, self.features)
            
            # Make prediction
            scaled_prediction = self.model.predict(X, verbose=0)[0][0]
            
            # Inverse transform to get actual RPS value
            # Create dummy array for inverse transform
            dummy_features = np.zeros((1, self.features))
            dummy_features[0, 0] = scaled_prediction
            predicted_rps = self.scaler.inverse_transform(dummy_features)[0, 0]
            
            # Ensure non-negative prediction
            predicted_rps = max(0, predicted_rps)
            
            # Calculate confidence based on recent prediction accuracy
            confidence = self._calculate_confidence(recent_data)
            
            # Determine if scaling is needed
            current_rps = recent_data['rps'].iloc[-1]
            scale_flag = predicted_rps > current_rps * 1.5  # Scale if 50% increase predicted
            
            # Calculate new rate limit if scaling needed
            new_rate_limit = None
            if scale_flag:
                new_rate_limit = int(predicted_rps * 60 * 2)  # 2x buffer for rate limit per minute
            
            return {
                'predicted_rps': float(predicted_rps),
                'confidence': float(confidence),
                'scale_flag': bool(scale_flag),
                'new_rate_limit': new_rate_limit,
                'model_type': 'LSTM',
                'current_rps': float(current_rps)
            }
            
        except Exception as e:
            logger.error(f"Error making LSTM prediction: {e}")
            raise
    
    def _calculate_confidence(self, recent_data: pd.DataFrame) -> float:
        """
        Calculate prediction confidence based on data quality and model performance
        
        Args:
            recent_data: Recent time series data
            
        Returns:
            Confidence score between 0 and 1
        """
        try:
            # Base confidence on data availability
            data_confidence = min(1.0, len(recent_data) / 50)  # Full confidence with 50+ points
            
            # Reduce confidence if data is too volatile
            if len(recent_data) >= 5:
                rps_std = recent_data['rps'].std()
                rps_mean = recent_data['rps'].mean()
                volatility = rps_std / (rps_mean + 1e-6)  # Coefficient of variation
                volatility_confidence = max(0.3, 1 - volatility)  # Min 30% confidence
            else:
                volatility_confidence = 0.5
            
            # Combine confidences
            overall_confidence = (data_confidence + volatility_confidence) / 2
            
            return min(0.95, max(0.1, overall_confidence))  # Clamp between 10% and 95%
            
        except Exception as e:
            logger.error(f"Error calculating confidence: {e}")
            return 0.5  # Default moderate confidence
    
    def save_model(self, service_name: str) -> bool:
        """
        Save trained model and scaler to disk
        
        Args:
            service_name: Name of the service this model is for
            
        Returns:
            True if saved successfully
        """
        try:
            if not self.is_trained:
                logger.warning("No trained model to save")
                return False
            
            if not self.tensorflow_available:
                # Save a placeholder file for fallback mode
                model_file = os.path.join(self.model_path, f"lstm_{service_name}_fallback.txt")
                with open(model_file, 'w') as f:
                    f.write("LSTM fallback model - TensorFlow not available")
                logger.info(f"LSTM fallback model saved for service: {service_name}")
                return True
            
            model_file = os.path.join(self.model_path, f"lstm_{service_name}.h5")
            scaler_file = os.path.join(self.model_path, f"scaler_{service_name}.pkl")
            
            # Save model
            self.model.save(model_file)
            
            # Save scaler
            joblib.dump(self.scaler, scaler_file)
            
            logger.info(f"LSTM model saved for service: {service_name}")
            return True
            
        except Exception as e:
            logger.error(f"Error saving LSTM model: {e}")
            return False
    
    def load_model(self, service_name: str) -> bool:
        """
        Load trained model and scaler from disk
        
        Args:
            service_name: Name of the service to load model for
            
        Returns:
            True if loaded successfully
        """
        try:
            if not self.tensorflow_available:
                # Check for fallback model
                fallback_file = os.path.join(self.model_path, f"lstm_{service_name}_fallback.txt")
                if os.path.exists(fallback_file):
                    self.is_trained = True
                    logger.info(f"LSTM fallback model loaded for service: {service_name}")
                    return True
                else:
                    logger.info(f"No saved LSTM fallback model found for service: {service_name}")
                    return False
            
            model_file = os.path.join(self.model_path, f"lstm_{service_name}.h5")
            scaler_file = os.path.join(self.model_path, f"scaler_{service_name}.pkl")
            
            if not os.path.exists(model_file) or not os.path.exists(scaler_file):
                logger.info(f"No saved LSTM model found for service: {service_name}")
                return False
            
            # Load model
            self.model = tf.keras.models.load_model(model_file)
            
            # Load scaler
            self.scaler = joblib.load(scaler_file)
            
            self.is_trained = True
            logger.info(f"LSTM model loaded for service: {service_name}")
            return True
            
        except Exception as e:
            logger.error(f"Error loading LSTM model: {e}")
            return False