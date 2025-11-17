from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from kafka import KafkaConsumer, KafkaProducer
import json
import logging
import threading
import time
from datetime import datetime, timezone, timedelta
from typing import Dict, List, Optional
import os
from dataclasses import dataclass, asdict
import asyncio
from collections import defaultdict, deque
import statistics

# Import ML models
from model.training_pipeline import ModelTrainingPipeline

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="AI Prediction Service", version="1.0.0")

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify exact origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configuration
KAFKA_BOOTSTRAP_SERVERS = os.getenv('KAFKA_BOOTSTRAP_SERVERS', 'localhost:9092')
GATEWAY_REQUESTS_TOPIC = 'gateway.requests'
GATEWAY_PREDICTIONS_TOPIC = 'gateway.predictions'
CONSUMER_GROUP = 'ai-prediction-service'

@dataclass
class GatewayRequestEvent:
    timestamp: str
    request_id: str
    ip: str
    user_id: Optional[str]
    route: str
    method: str
    status: int
    latency_ms: int
    user_agent: Optional[str]

@dataclass
class PredictionEvent:
    window_start: str
    window_end: str
    service: str
    predicted_rps: float
    confidence: float
    scale_flag: bool
    new_rate_limit: Optional[int]

@dataclass
class TrafficMetrics:
    """Data model for traffic analysis and metrics storage"""
    service: str
    timestamp: datetime
    request_count: int
    avg_latency: float
    error_rate: float
    unique_ips: int
    unique_users: int
    rps: float

@dataclass
class TimeSeriesData:
    """Data model for time-series traffic data"""
    service: str
    time_windows: List[datetime]
    rps_values: List[float]
    latency_values: List[float]
    error_rates: List[float]

class AIService:
    def __init__(self):
        self.request_buffer: List[GatewayRequestEvent] = []
        self.buffer_lock = threading.Lock()
        self.producer = None
        self.consumer = None
        self.latest_predictions: Dict[str, PredictionEvent] = {}
        
        # Enhanced data structures for time-series analysis
        self.time_series_data: Dict[str, TimeSeriesData] = {}
        self.traffic_metrics: Dict[str, deque] = defaultdict(lambda: deque(maxlen=100))  # Keep last 100 metrics per service
        self.request_timestamps: Dict[str, deque] = defaultdict(lambda: deque(maxlen=1000))  # Keep last 1000 request timestamps per service
        
        # ML Training Pipeline
        self.training_pipeline = ModelTrainingPipeline()
        
        # Configuration
        self.prediction_window_minutes = 5
        self.metrics_window_seconds = 60
        self.max_buffer_size = 2000
        self.ml_prediction_enabled = True
        self.training_interval_minutes = 30  # Retrain models every 30 minutes
    def initialize_kafka(self):
        """Initialize Kafka producer and consumer"""
        try:
            self.producer = KafkaProducer(
                bootstrap_servers=KAFKA_BOOTSTRAP_SERVERS,
                value_serializer=lambda v: json.dumps(v).encode('utf-8'),
                key_serializer=lambda k: k.encode('utf-8') if k else None
            )
            
            self.consumer = KafkaConsumer(
                GATEWAY_REQUESTS_TOPIC,
                bootstrap_servers=KAFKA_BOOTSTRAP_SERVERS,
                group_id=CONSUMER_GROUP,
                value_deserializer=lambda m: json.loads(m.decode('utf-8')),
                auto_offset_reset='earliest',
                enable_auto_commit=True
            )
            
            logger.info("Kafka producer and consumer initialized successfully")
            return True
        except Exception as e:
            logger.error(f"Failed to initialize Kafka: {e}")
            return False
    
    def consume_gateway_requests(self):
        """Consume gateway request events from Kafka"""
        logger.info("Starting to consume gateway requests...")
        
        try:
            for message in self.consumer:
                try:
                    request_data = message.value
                    
                    # Convert to GatewayRequestEvent
                    request_event = GatewayRequestEvent(
                        timestamp=request_data.get('timestamp'),
                        request_id=request_data.get('request_id'),
                        ip=request_data.get('ip'),
                        user_id=request_data.get('user_id'),
                        route=request_data.get('route'),
                        method=request_data.get('method'),
                        status=request_data.get('status'),
                        latency_ms=request_data.get('latency_ms'),
                        user_agent=request_data.get('user_agent')
                    )
                    
                    # Add to buffer for processing
                    with self.buffer_lock:
                        self.request_buffer.append(request_event)
                        
                        # Keep buffer size manageable
                        if len(self.request_buffer) > self.max_buffer_size:
                            self.request_buffer = self.request_buffer[-1000:]
                    
                    # Process request for time-series data
                    self.process_request_for_timeseries(request_event)
                    
                    logger.debug(f"Processed request: {request_event.route} - {request_event.status}")
                    
                except Exception as e:
                    logger.error(f"Error processing message: {e}")
                    
        except Exception as e:
            logger.error(f"Error in Kafka consumer: {e}")
    
    def process_request_for_timeseries(self, request_event: GatewayRequestEvent):
        """Process individual request for time-series analysis"""
        try:
            service = self.extract_service_from_route(request_event.route)
            timestamp = datetime.fromisoformat(request_event.timestamp.replace('Z', '+00:00'))
            
            # Add timestamp to service-specific deque
            self.request_timestamps[service].append(timestamp)
            
            # Calculate metrics every minute
            self.update_traffic_metrics(service)
            
        except Exception as e:
            logger.error(f"Error processing request for time-series: {e}")
    
    def update_traffic_metrics(self, service: str):
        """Update traffic metrics for a service"""
        try:
            current_time = datetime.now(timezone.utc)
            window_start = current_time - timedelta(seconds=self.metrics_window_seconds)
            
            # Get requests in the current window
            recent_requests = [
                ts for ts in self.request_timestamps[service] 
                if ts >= window_start
            ]
            
            if not recent_requests:
                return
            
            # Calculate metrics
            request_count = len(recent_requests)
            rps = request_count / self.metrics_window_seconds
            
            # Get corresponding request events for detailed metrics
            with self.buffer_lock:
                service_requests = [
                    req for req in self.request_buffer 
                    if self.extract_service_from_route(req.route) == service
                    and datetime.fromisoformat(req.timestamp.replace('Z', '+00:00')) >= window_start
                ]
            
            if service_requests:
                avg_latency = statistics.mean([req.latency_ms for req in service_requests])
                error_count = sum(1 for req in service_requests if req.status >= 400)
                error_rate = error_count / len(service_requests) if service_requests else 0
                unique_ips = len(set(req.ip for req in service_requests))
                unique_users = len(set(req.user_id for req in service_requests if req.user_id))
            else:
                avg_latency = 0
                error_rate = 0
                unique_ips = 0
                unique_users = 0
            
            # Create traffic metrics
            metrics = TrafficMetrics(
                service=service,
                timestamp=current_time,
                request_count=request_count,
                avg_latency=avg_latency,
                error_rate=error_rate,
                unique_ips=unique_ips,
                unique_users=unique_users,
                rps=rps
            )
            
            # Store metrics
            self.traffic_metrics[service].append(metrics)
            
            # Update time-series data
            self.update_time_series_data(service, metrics)
            
        except Exception as e:
            logger.error(f"Error updating traffic metrics for {service}: {e}")
    
    def update_time_series_data(self, service: str, metrics: TrafficMetrics):
        """Update time-series data for prediction algorithms"""
        try:
            if service not in self.time_series_data:
                self.time_series_data[service] = TimeSeriesData(
                    service=service,
                    time_windows=[],
                    rps_values=[],
                    latency_values=[],
                    error_rates=[]
                )
            
            ts_data = self.time_series_data[service]
            
            # Add new data point
            ts_data.time_windows.append(metrics.timestamp)
            ts_data.rps_values.append(metrics.rps)
            ts_data.latency_values.append(metrics.avg_latency)
            ts_data.error_rates.append(metrics.error_rate)
            
            # Keep only last 100 data points for efficiency
            max_points = 100
            if len(ts_data.time_windows) > max_points:
                ts_data.time_windows = ts_data.time_windows[-max_points:]
                ts_data.rps_values = ts_data.rps_values[-max_points:]
                ts_data.latency_values = ts_data.latency_values[-max_points:]
                ts_data.error_rates = ts_data.error_rates[-max_points:]
            
        except Exception as e:
            logger.error(f"Error updating time-series data for {service}: {e}")
    
    def generate_predictions(self):
        """Generate traffic predictions based on collected data using ML models"""
        while True:
            try:
                time.sleep(30)  # Generate predictions every 30 seconds
                
                with self.buffer_lock:
                    if len(self.request_buffer) < 10:
                        logger.info("Insufficient data for predictions")
                        continue
                    
                    current_time = datetime.now(timezone.utc)
                    window_start = current_time.isoformat()
                    
                    # Get services with sufficient data
                    services_with_data = set()
                    for service in self.time_series_data.keys():
                        if len(self.time_series_data[service].rps_values) >= 5:
                            services_with_data.add(service)
                    
                    # Also check services from recent requests
                    recent_requests = [r for r in self.request_buffer[-100:]]
                    for request in recent_requests:
                        service = self.extract_service_from_route(request.route)
                        services_with_data.add(service)
                    
                    # Generate predictions for each service
                    for service in services_with_data:
                        try:
                            prediction = self.create_ml_prediction(service, window_start)
                            if prediction:
                                self.publish_prediction(prediction)
                                self.latest_predictions[service] = prediction
                        except Exception as e:
                            logger.error(f"Error creating prediction for {service}: {e}")
                            # Fallback to simple prediction
                            fallback_prediction = self.create_simple_prediction(service, window_start)
                            if fallback_prediction:
                                self.publish_prediction(fallback_prediction)
                                self.latest_predictions[service] = fallback_prediction
                
            except Exception as e:
                logger.error(f"Error generating predictions: {e}")
    
    def create_ml_prediction(self, service: str, window_start: str) -> Optional[PredictionEvent]:
        """Create ML-based prediction for a service"""
        try:
            # Initialize models for service if not done
            if service not in self.training_pipeline.lstm_models:
                self.training_pipeline.initialize_models_for_service(service)
            
            # Get recent time series data
            if service in self.time_series_data:
                recent_data = self.time_series_data[service]
            else:
                logger.warning(f"No time series data available for {service}")
                return None
            
            # Generate ensemble prediction using ML models
            if self.ml_prediction_enabled:
                try:
                    ml_result = self.training_pipeline.generate_ensemble_prediction(
                        service, recent_data, self.prediction_window_minutes
                    )
                    
                    window_end = (datetime.now(timezone.utc) + timedelta(minutes=self.prediction_window_minutes)).isoformat()
                    
                    return PredictionEvent(
                        window_start=window_start,
                        window_end=window_end,
                        service=service,
                        predicted_rps=ml_result['predicted_rps'],
                        confidence=ml_result['confidence'],
                        scale_flag=ml_result['scale_flag'],
                        new_rate_limit=ml_result['new_rate_limit']
                    )
                    
                except Exception as e:
                    logger.error(f"ML prediction failed for {service}: {e}")
                    return None
            else:
                return None
                
        except Exception as e:
            logger.error(f"Error creating ML prediction for {service}: {e}")
            return None
    
    def create_simple_prediction(self, service: str, window_start: str) -> Optional[PredictionEvent]:
        """Create simple fallback prediction when ML models are not available"""
        try:
            # Get recent requests for this service
            with self.buffer_lock:
                recent_requests = [
                    r for r in self.request_buffer[-100:]
                    if self.extract_service_from_route(r.route) == service
                ]
            
            if len(recent_requests) < 3:
                return None
            
            # Simple prediction algorithm (original logic)
            current_rps = len(recent_requests) / 30.0  # Requests per second over last 30 seconds
            predicted_rps = current_rps * 1.2  # Simple 20% increase prediction
            
            # Determine if scaling is needed
            scale_flag = predicted_rps > 10.0  # Scale if predicted RPS > 10
            
            # Calculate new rate limit
            new_rate_limit = None
            if scale_flag:
                new_rate_limit = int(predicted_rps * 60 * 1.5)  # 1.5x buffer for rate limit
            
            # Calculate confidence based on data consistency
            confidence = min(0.6, len(recent_requests) / 20.0)  # Lower confidence for simple prediction
            
            window_end = (datetime.now(timezone.utc) + timedelta(minutes=self.prediction_window_minutes)).isoformat()
            
            return PredictionEvent(
                window_start=window_start,
                window_end=window_end,
                service=service,
                predicted_rps=predicted_rps,
                confidence=confidence,
                scale_flag=scale_flag,
                new_rate_limit=new_rate_limit
            )
            
        except Exception as e:
            logger.error(f"Error creating simple prediction for {service}: {e}")
            return None
    
    def extract_service_from_route(self, route: str) -> str:
        """Extract service name from route path"""
        if '/api/users' in route:
            return 'user-service'
        elif '/api/products' in route:
            return 'product-service'
        elif '/api/orders' in route:
            return 'order-service'
        else:
            return 'gateway'
    
    def train_models_periodically(self):
        """Periodically retrain ML models with new data"""
        while True:
            try:
                time.sleep(self.training_interval_minutes * 60)  # Wait for training interval
                
                logger.info("Starting periodic model training...")
                
                # Train models for each service with sufficient data
                for service, ts_data in self.time_series_data.items():
                    if len(ts_data.rps_values) >= 20:  # Minimum data for training
                        try:
                            logger.info(f"Training models for service: {service}")
                            training_result = self.training_pipeline.train_models_for_service(
                                service, ts_data, force_retrain=False
                            )
                            logger.info(f"Training completed for {service}: {training_result.get('models', {}).keys()}")
                        except Exception as e:
                            logger.error(f"Training failed for {service}: {e}")
                
                logger.info("Periodic model training completed")
                
            except Exception as e:
                logger.error(f"Error in periodic model training: {e}")
    
    def publish_prediction(self, prediction: PredictionEvent):
        """Publish prediction to Kafka"""
        try:
            if self.producer:
                prediction_dict = asdict(prediction)
                
                self.producer.send(
                    GATEWAY_PREDICTIONS_TOPIC,
                    key=prediction.service,
                    value=prediction_dict
                )
                
                logger.info(f"Published prediction for {prediction.service}: RPS={prediction.predicted_rps:.2f}, confidence={prediction.confidence:.2f}")
            else:
                logger.debug(f"Demo mode - prediction generated for {prediction.service}: RPS={prediction.predicted_rps:.2f}")
            
        except Exception as e:
            logger.error(f"Error publishing prediction: {e}")
    
    def generate_demo_data(self):
        """Generate demo data for testing when Kafka is not available"""
        import random
        import math
        
        logger.info("Starting demo data generation...")
        
        services = ['user-service', 'product-service', 'order-service', 'gateway']
        
        # Initialize demo time series data
        for service in services:
            self.time_series_data[service] = TimeSeriesData(
                service=service,
                time_windows=[],
                rps_values=[],
                latency_values=[],
                error_rates=[]
            )
        
        start_time = datetime.now(timezone.utc) - timedelta(hours=2)
        
        while True:
            try:
                current_time = datetime.now(timezone.utc)
                
                for service in services:
                    # Generate realistic traffic patterns
                    base_rps = {
                        'user-service': 25,
                        'product-service': 45,
                        'order-service': 15,
                        'gateway': 85
                    }[service]
                    
                    # Add time-based patterns (higher during business hours)
                    hour = current_time.hour
                    time_multiplier = 0.3 + 0.7 * (1 + math.sin((hour - 6) * math.pi / 12)) / 2
                    
                    # Add random variation
                    noise = random.uniform(0.7, 1.3)
                    current_rps = base_rps * time_multiplier * noise
                    
                    # Generate latency (higher RPS = slightly higher latency)
                    base_latency = random.uniform(50, 150)
                    latency = base_latency + (current_rps / 100) * 20
                    
                    # Generate error rate (occasional spikes)
                    error_rate = random.uniform(0.01, 0.05)
                    if random.random() < 0.1:  # 10% chance of error spike
                        error_rate = random.uniform(0.1, 0.3)
                    
                    # Update time series data
                    ts_data = self.time_series_data[service]
                    ts_data.time_windows.append(current_time)
                    ts_data.rps_values.append(current_rps)
                    ts_data.latency_values.append(latency)
                    ts_data.error_rates.append(error_rate)
                    
                    # Keep only last 100 data points
                    if len(ts_data.time_windows) > 100:
                        ts_data.time_windows = ts_data.time_windows[-100:]
                        ts_data.rps_values = ts_data.rps_values[-100:]
                        ts_data.latency_values = ts_data.latency_values[-100:]
                        ts_data.error_rates = ts_data.error_rates[-100:]
                    
                    # Generate some request events for the buffer
                    num_requests = int(current_rps / 12)  # Simulate requests over 5-second interval
                    for _ in range(num_requests):
                        demo_request = GatewayRequestEvent(
                            timestamp=current_time.isoformat(),
                            request_id=f"demo-{random.randint(1000, 9999)}",
                            ip=f"192.168.1.{random.randint(1, 254)}",
                            user_id=f"user-{random.randint(1, 1000)}" if random.random() > 0.3 else None,
                            route=f"/api/{service.split('-')[0]}s/endpoint",
                            method=random.choice(['GET', 'POST', 'PUT', 'DELETE']),
                            status=random.choices([200, 201, 400, 404, 500], weights=[70, 15, 8, 5, 2])[0],
                            latency_ms=int(latency),
                            user_agent="Demo-Client/1.0"
                        )
                        
                        with self.buffer_lock:
                            self.request_buffer.append(demo_request)
                            if len(self.request_buffer) > self.max_buffer_size:
                                self.request_buffer = self.request_buffer[-1000:]
                
                # Sleep for 5 seconds before generating next batch
                time.sleep(5)
                
            except Exception as e:
                logger.error(f"Error generating demo data: {e}")
                time.sleep(5)

# Global AI service instance
ai_service = AIService()

@app.on_event("startup")
async def startup_event():
    """Initialize AI service on startup"""
    logger.info("Starting AI Prediction Service...")
    
    # Initialize Kafka connections
    kafka_initialized = ai_service.initialize_kafka()
    
    if kafka_initialized:
        # Start background threads
        consumer_thread = threading.Thread(target=ai_service.consume_gateway_requests, daemon=True)
        consumer_thread.start()
        
        prediction_thread = threading.Thread(target=ai_service.generate_predictions, daemon=True)
        prediction_thread.start()
        
        # Start model training thread
        training_thread = threading.Thread(target=ai_service.train_models_periodically, daemon=True)
        training_thread.start()
        
        logger.info("AI Prediction Service started successfully with Kafka")
    else:
        logger.error("Failed to initialize Kafka")
        logger.info("Starting in demo mode with sample data...")
        
        # Start demo mode with sample data generation
        demo_thread = threading.Thread(target=ai_service.generate_demo_data, daemon=True)
        demo_thread.start()
        
        prediction_thread = threading.Thread(target=ai_service.generate_predictions, daemon=True)
        prediction_thread.start()
        
        logger.info("AI Prediction Service started in demo mode")

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "service": "ai-prediction-service",
        "timestamp": datetime.now(timezone.utc).isoformat()
    }

@app.get("/predictions/latest")
async def get_latest_predictions():
    """Get latest predictions for all services"""
    try:
        predictions = {}
        for service, prediction in ai_service.latest_predictions.items():
            predictions[service] = asdict(prediction)
        
        return {
            "predictions": predictions,
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
    except Exception as e:
        logger.error(f"Error getting latest predictions: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")

@app.get("/metrics")
async def get_metrics():
    """Get service metrics"""
    try:
        with ai_service.buffer_lock:
            buffer_size = len(ai_service.request_buffer)
        
        return {
            "buffer_size": buffer_size,
            "predictions_count": len(ai_service.latest_predictions),
            "kafka_connected": ai_service.producer is not None and ai_service.consumer is not None,
            "ml_enabled": ai_service.ml_prediction_enabled,
            "services_tracked": list(ai_service.time_series_data.keys()),
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
    except Exception as e:
        logger.error(f"Error getting metrics: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")

@app.get("/models/status")
async def get_model_status():
    """Get ML model training status"""
    try:
        status = ai_service.training_pipeline.get_model_status()
        return {
            "model_status": status,
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
    except Exception as e:
        logger.error(f"Error getting model status: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")

@app.post("/models/train/{service}")
async def train_models(service: str):
    """Manually trigger model training for a specific service"""
    try:
        if service not in ai_service.time_series_data:
            raise HTTPException(status_code=404, detail=f"No data available for service: {service}")
        
        # Run training in background thread to avoid blocking
        def train_async():
            try:
                ts_data = ai_service.time_series_data[service]
                result = ai_service.training_pipeline.train_models_for_service(
                    service, ts_data, force_retrain=True
                )
                logger.info(f"Manual training completed for {service}: {result}")
            except Exception as e:
                logger.error(f"Manual training failed for {service}: {e}")
        
        training_thread = threading.Thread(target=train_async, daemon=True)
        training_thread.start()
        
        return {
            "message": f"Training started for service: {service}",
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error starting training for {service}: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")

@app.post("/predictions/retrain")
async def retrain_all_models():
    """Retrain all ML models with current data"""
    try:
        services_trained = []
        
        def retrain_async():
            for service, ts_data in ai_service.time_series_data.items():
                if len(ts_data.rps_values) >= 10:  # Minimum data for training
                    try:
                        result = ai_service.training_pipeline.train_models_for_service(
                            service, ts_data, force_retrain=True
                        )
                        services_trained.append(service)
                        logger.info(f"Retrained models for {service}")
                    except Exception as e:
                        logger.error(f"Retraining failed for {service}: {e}")
        
        # Run retraining in background
        retrain_thread = threading.Thread(target=retrain_async, daemon=True)
        retrain_thread.start()
        
        return {
            "message": "Model retraining started for all services",
            "services_with_data": list(ai_service.time_series_data.keys()),
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
    except Exception as e:
        logger.error(f"Error starting model retraining: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")

@app.get("/predictions/{service}")
async def get_service_prediction(service: str):
    """Get latest prediction for a specific service"""
    try:
        if service not in ai_service.latest_predictions:
            raise HTTPException(status_code=404, detail=f"No predictions available for service: {service}")
        
        prediction = ai_service.latest_predictions[service]
        return {
            "service": service,
            "prediction": asdict(prediction),
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting prediction for {service}: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")

@app.post("/config/ml")
async def configure_ml(enabled: bool = True):
    """Enable or disable ML predictions"""
    try:
        ai_service.ml_prediction_enabled = enabled
        return {
            "ml_enabled": ai_service.ml_prediction_enabled,
            "message": f"ML predictions {'enabled' if enabled else 'disabled'}",
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
    except Exception as e:
        logger.error(f"Error configuring ML: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)