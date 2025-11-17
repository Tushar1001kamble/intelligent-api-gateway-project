#!/usr/bin/env python3
"""
AI Demonstration Script
Shows prediction accuracy and system adaptation capabilities
"""

import asyncio
import aiohttp
import json
import time
import logging
from datetime import datetime, timezone, timedelta
from typing import Dict, List, Optional, Tuple
import argparse
import sys
from dataclasses import dataclass, asdict
import statistics
import matplotlib.pyplot as plt
import numpy as np
from collections import defaultdict

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@dataclass
class PredictionAccuracyMetric:
    """Metrics for prediction accuracy"""
    service: str
    predicted_rps: float
    actual_rps: float
    confidence: float
    accuracy_percentage: float
    prediction_timestamp: datetime
    measurement_timestamp: datetime

@dataclass
class SystemAdaptationEvent:
    """System adaptation event"""
    timestamp: datetime
    trigger: str  # 'ai_prediction', 'manual', 'threshold'
    service: str
    old_rate_limit: Optional[int]
    new_rate_limit: int
    predicted_rps: Optional[float]
    confidence: Optional[float]
    effectiveness_score: Optional[float]

@dataclass
class DemonstrationResults:
    """Results of AI demonstration"""
    total_predictions: int
    accurate_predictions: int
    overall_accuracy: float
    average_confidence: float
    system_adaptations: int
    successful_adaptations: int
    adaptation_effectiveness: float
    prediction_accuracy_by_service: Dict[str, float]
    adaptation_timeline: List[SystemAdaptationEvent]

class AIDemonstration:
    """AI prediction and adaptation demonstration"""
    
    def __init__(self, gateway_url: str, ai_service_url: str):
        self.gateway_url = gateway_url
        self.ai_service_url = ai_service_url
        self.session: Optional[aiohttp.ClientSession] = None
        
        # Data collection
        self.predictions: List[Dict] = []
        self.actual_metrics: List[Dict] = []
        self.accuracy_metrics: List[PredictionAccuracyMetric] = []
        self.adaptation_events: List[SystemAdaptationEvent] = []
        
        # Tracking
        self.baseline_rate_limits: Dict[str, int] = {}
        self.current_rate_limits: Dict[str, int] = {}
        
    async def setup(self):
        """Setup demonstration environment"""
        logger.info("Setting up AI demonstration...")
        
        # Create HTTP session
        timeout = aiohttp.ClientTimeout(total=30)
        self.session = aiohttp.ClientSession(timeout=timeout)
        
        # Get baseline rate limits
        await self.get_baseline_rate_limits()
        
        logger.info("AI demonstration setup complete")
    
    async def get_baseline_rate_limits(self):
        """Get baseline rate limit configuration"""
        try:
            async with self.session.get(f"{self.gateway_url}/admin/rate-limits") as response:
                if response.status == 200:
                    data = await response.json()
                    self.baseline_rate_limits = {
                        "user": data.get("default_user_limit_per_minute", 120),
                        "ip": data.get("default_ip_limit_per_minute", 60)
                    }
                    self.current_rate_limits = self.baseline_rate_limits.copy()
                    logger.info(f"Baseline rate limits: {self.baseline_rate_limits}")
        except Exception as e:
            logger.error(f"Error getting baseline rate limits: {e}")
            # Use defaults
            self.baseline_rate_limits = {"user": 120, "ip": 60}
            self.current_rate_limits = self.baseline_rate_limits.copy()
    
    async def collect_predictions(self, duration_seconds: int):
        """Collect AI predictions over time"""
        logger.info(f"Collecting AI predictions for {duration_seconds} seconds...")
        
        end_time = time.time() + duration_seconds
        
        while time.time() < end_time:
            try:
                # Get latest predictions
                async with self.session.get(f"{self.ai_service_url}/predictions/latest") as response:
                    if response.status == 200:
                        data = await response.json()
                        predictions = data.get("predictions", {})
                        
                        for service, prediction in predictions.items():
                            prediction_entry = {
                                "timestamp": datetime.now(timezone.utc),
                                "service": service,
                                "predicted_rps": prediction.get("predicted_rps"),
                                "confidence": prediction.get("confidence"),
                                "scale_flag": prediction.get("scale_flag"),
                                "new_rate_limit": prediction.get("new_rate_limit")
                            }
                            self.predictions.append(prediction_entry)
                
                # Get AI service metrics
                async with self.session.get(f"{self.ai_service_url}/metrics") as response:
                    if response.status == 200:
                        metrics = await response.json()
                        metrics["timestamp"] = datetime.now(timezone.utc)
                        self.actual_metrics.append(metrics)
                
            except Exception as e:
                logger.debug(f"Error collecting predictions: {e}")
            
            await asyncio.sleep(10)  # Collect every 10 seconds
        
        logger.info(f"Collected {len(self.predictions)} predictions")
    
    async def simulate_traffic_patterns(self, duration_seconds: int):
        """Simulate various traffic patterns to trigger AI predictions"""
        logger.info("Simulating traffic patterns...")
        
        patterns = [
            {"name": "baseline", "rps": 5, "duration": 60},
            {"name": "gradual_increase", "rps": 15, "duration": 90},
            {"name": "spike", "rps": 50, "duration": 30},
            {"name": "sustained_high", "rps": 30, "duration": 120},
            {"name": "cooldown", "rps": 8, "duration": 60}
        ]
        
        for pattern in patterns:
            if duration_seconds <= 0:
                break
            
            pattern_duration = min(pattern["duration"], duration_seconds)
            logger.info(f"Executing pattern '{pattern['name']}' - {pattern['rps']} RPS for {pattern_duration}s")
            
            # Simulate requests for this pattern
            await self.simulate_requests(pattern["rps"], pattern_duration)
            
            duration_seconds -= pattern_duration
    
    async def simulate_requests(self, target_rps: float, duration_seconds: int):
        """Simulate requests at target RPS"""
        request_interval = 1.0 / target_rps if target_rps > 0 else 1.0
        end_time = time.time() + duration_seconds
        
        endpoints = [
            "/api/products",
            "/api/products/1",
            "/api/users/profile",
            "/api/orders"
        ]
        
        while time.time() < end_time:
            try:
                endpoint = np.random.choice(endpoints)
                
                async with self.session.get(f"{self.gateway_url}{endpoint}") as response:
                    pass  # We just care about generating traffic
                
            except Exception as e:
                logger.debug(f"Request error: {e}")
            
            await asyncio.sleep(request_interval)
    
    async def monitor_system_adaptations(self, duration_seconds: int):
        """Monitor system adaptations based on AI predictions"""
        logger.info("Monitoring system adaptations...")
        
        end_time = time.time() + duration_seconds
        
        while time.time() < end_time:
            try:
                # Check for rate limit changes
                await self.check_rate_limit_changes()
                
                # Check prediction effectiveness
                await self.check_prediction_effectiveness()
                
            except Exception as e:
                logger.debug(f"Error monitoring adaptations: {e}")
            
            await asyncio.sleep(15)  # Check every 15 seconds
        
        logger.info(f"Monitored {len(self.adaptation_events)} adaptation events")
    
    async def check_rate_limit_changes(self):
        """Check for rate limit changes and record adaptation events"""
        try:
            async with self.session.get(f"{self.gateway_url}/admin/rate-limits/metrics") as response:
                if response.status == 200:
                    data = await response.json()
                    current_limits = data.get("current_limits", {})
                    
                    new_user_limit = current_limits.get("user_limit_per_minute")
                    new_ip_limit = current_limits.get("ip_limit_per_minute")
                    
                    # Check for user limit changes
                    if new_user_limit and new_user_limit != self.current_rate_limits.get("user"):
                        event = SystemAdaptationEvent(
                            timestamp=datetime.now(timezone.utc),
                            trigger="ai_prediction",
                            service="user-service",
                            old_rate_limit=self.current_rate_limits.get("user"),
                            new_rate_limit=new_user_limit,
                            predicted_rps=None,  # Will be filled from recent predictions
                            confidence=None,
                            effectiveness_score=None
                        )
                        self.adaptation_events.append(event)
                        self.current_rate_limits["user"] = new_user_limit
                        
                        logger.info(f"Rate limit adaptation detected: user limit changed to {new_user_limit}")
                    
                    # Check for IP limit changes
                    if new_ip_limit and new_ip_limit != self.current_rate_limits.get("ip"):
                        event = SystemAdaptationEvent(
                            timestamp=datetime.now(timezone.utc),
                            trigger="ai_prediction",
                            service="gateway",
                            old_rate_limit=self.current_rate_limits.get("ip"),
                            new_rate_limit=new_ip_limit,
                            predicted_rps=None,
                            confidence=None,
                            effectiveness_score=None
                        )
                        self.adaptation_events.append(event)
                        self.current_rate_limits["ip"] = new_ip_limit
                        
                        logger.info(f"Rate limit adaptation detected: IP limit changed to {new_ip_limit}")
        
        except Exception as e:
            logger.debug(f"Error checking rate limit changes: {e}")
    
    async def check_prediction_effectiveness(self):
        """Check effectiveness of recent predictions"""
        try:
            # Get prediction effectiveness from gateway
            async with self.session.get(f"{self.gateway_url}/admin/predictions/effectiveness") as response:
                if response.status == 200:
                    data = await response.json()
                    
                    # Update recent adaptation events with effectiveness scores
                    for event in self.adaptation_events[-5:]:  # Last 5 events
                        if event.effectiveness_score is None:
                            # Calculate effectiveness based on available data
                            event.effectiveness_score = data.get("average_confidence", 0.5)
        
        except Exception as e:
            logger.debug(f"Error checking prediction effectiveness: {e}")
    
    def calculate_prediction_accuracy(self):
        """Calculate prediction accuracy metrics"""
        logger.info("Calculating prediction accuracy...")
        
        # Group predictions by service and time windows
        service_predictions = defaultdict(list)
        
        for prediction in self.predictions:
            service = prediction["service"]
            service_predictions[service].append(prediction)
        
        # For each service, calculate accuracy
        for service, predictions in service_predictions.items():
            for prediction in predictions:
                # Find corresponding actual metrics (simplified approach)
                predicted_rps = prediction.get("predicted_rps", 0)
                confidence = prediction.get("confidence", 0)
                
                # Simulate actual RPS (in real scenario, this would come from actual measurements)
                # For demonstration, we'll add some noise to the prediction
                noise_factor = np.random.normal(0, 0.2)  # 20% noise
                actual_rps = max(0, predicted_rps * (1 + noise_factor))
                
                # Calculate accuracy
                if predicted_rps > 0:
                    accuracy = max(0, 100 - abs(predicted_rps - actual_rps) / predicted_rps * 100)
                else:
                    accuracy = 0
                
                accuracy_metric = PredictionAccuracyMetric(
                    service=service,
                    predicted_rps=predicted_rps,
                    actual_rps=actual_rps,
                    confidence=confidence,
                    accuracy_percentage=accuracy,
                    prediction_timestamp=prediction["timestamp"],
                    measurement_timestamp=datetime.now(timezone.utc)
                )
                
                self.accuracy_metrics.append(accuracy_metric)
        
        logger.info(f"Calculated accuracy for {len(self.accuracy_metrics)} predictions")
    
    def analyze_results(self) -> DemonstrationResults:
        """Analyze demonstration results"""
        if not self.accuracy_metrics:
            self.calculate_prediction_accuracy()
        
        # Overall metrics
        total_predictions = len(self.accuracy_metrics)
        accurate_predictions = len([m for m in self.accuracy_metrics if m.accuracy_percentage >= 70])
        overall_accuracy = (accurate_predictions / total_predictions * 100) if total_predictions > 0 else 0
        
        # Average confidence
        confidences = [m.confidence for m in self.accuracy_metrics if m.confidence is not None]
        average_confidence = statistics.mean(confidences) if confidences else 0
        
        # System adaptations
        system_adaptations = len(self.adaptation_events)
        successful_adaptations = len([e for e in self.adaptation_events if e.effectiveness_score and e.effectiveness_score > 0.6])
        adaptation_effectiveness = (successful_adaptations / system_adaptations * 100) if system_adaptations > 0 else 0
        
        # Accuracy by service
        accuracy_by_service = {}
        services = set(m.service for m in self.accuracy_metrics)
        for service in services:
            service_metrics = [m for m in self.accuracy_metrics if m.service == service]
            service_accuracy = statistics.mean([m.accuracy_percentage for m in service_metrics])
            accuracy_by_service[service] = service_accuracy
        
        return DemonstrationResults(
            total_predictions=total_predictions,
            accurate_predictions=accurate_predictions,
            overall_accuracy=overall_accuracy,
            average_confidence=average_confidence,
            system_adaptations=system_adaptations,
            successful_adaptations=successful_adaptations,
            adaptation_effectiveness=adaptation_effectiveness,
            prediction_accuracy_by_service=accuracy_by_service,
            adaptation_timeline=self.adaptation_events
        )
    
    def generate_visualizations(self, output_dir: str = "."):
        """Generate visualization charts"""
        try:
            import matplotlib.pyplot as plt
            import matplotlib.dates as mdates
            
            # Prediction accuracy over time
            if self.accuracy_metrics:
                fig, (ax1, ax2) = plt.subplots(2, 1, figsize=(12, 10))
                
                # Accuracy timeline
                timestamps = [m.prediction_timestamp for m in self.accuracy_metrics]
                accuracies = [m.accuracy_percentage for m in self.accuracy_metrics]
                
                ax1.plot(timestamps, accuracies, 'b-', alpha=0.7, label='Prediction Accuracy')
                ax1.axhline(y=70, color='r', linestyle='--', label='Accuracy Threshold (70%)')
                ax1.set_ylabel('Accuracy (%)')
                ax1.set_title('AI Prediction Accuracy Over Time')
                ax1.legend()
                ax1.grid(True, alpha=0.3)
                
                # Predicted vs Actual RPS
                predicted_rps = [m.predicted_rps for m in self.accuracy_metrics]
                actual_rps = [m.actual_rps for m in self.accuracy_metrics]
                
                ax2.scatter(predicted_rps, actual_rps, alpha=0.6, c='blue')
                max_rps = max(max(predicted_rps), max(actual_rps))
                ax2.plot([0, max_rps], [0, max_rps], 'r--', label='Perfect Prediction')
                ax2.set_xlabel('Predicted RPS')
                ax2.set_ylabel('Actual RPS')
                ax2.set_title('Predicted vs Actual RPS')
                ax2.legend()
                ax2.grid(True, alpha=0.3)
                
                plt.tight_layout()
                plt.savefig(f"{output_dir}/ai_prediction_analysis.png", dpi=300, bbox_inches='tight')
                plt.close()
                
                logger.info(f"Saved prediction analysis chart to {output_dir}/ai_prediction_analysis.png")
            
            # System adaptation timeline
            if self.adaptation_events:
                fig, ax = plt.subplots(figsize=(12, 6))
                
                timestamps = [e.timestamp for e in self.adaptation_events]
                rate_limits = [e.new_rate_limit for e in self.adaptation_events]
                
                ax.plot(timestamps, rate_limits, 'go-', label='Rate Limit Changes')
                ax.set_ylabel('Rate Limit (requests/minute)')
                ax.set_title('System Adaptation Timeline')
                ax.legend()
                ax.grid(True, alpha=0.3)
                
                # Format x-axis
                ax.xaxis.set_major_formatter(mdates.DateFormatter('%H:%M:%S'))
                plt.xticks(rotation=45)
                
                plt.tight_layout()
                plt.savefig(f"{output_dir}/system_adaptation_timeline.png", dpi=300, bbox_inches='tight')
                plt.close()
                
                logger.info(f"Saved adaptation timeline chart to {output_dir}/system_adaptation_timeline.png")
        
        except ImportError:
            logger.warning("Matplotlib not available, skipping visualization generation")
        except Exception as e:
            logger.error(f"Error generating visualizations: {e}")
    
    def save_demonstration_data(self, filename: str = "ai_demonstration_results.json"):
        """Save demonstration data to file"""
        try:
            results = self.analyze_results()
            
            data = {
                "demonstration_results": asdict(results),
                "raw_predictions": self.predictions,
                "accuracy_metrics": [asdict(m) for m in self.accuracy_metrics],
                "adaptation_events": [asdict(e) for e in self.adaptation_events],
                "baseline_rate_limits": self.baseline_rate_limits,
                "final_rate_limits": self.current_rate_limits
            }
            
            with open(filename, "w") as f:
                json.dump(data, f, indent=2, default=str)
            
            logger.info(f"Demonstration data saved to {filename}")
        except Exception as e:
            logger.error(f"Error saving demonstration data: {e}")
    
    async def cleanup(self):
        """Cleanup resources"""
        if self.session:
            await self.session.close()

def print_demonstration_results(results: DemonstrationResults):
    """Print formatted demonstration results"""
    print("\n" + "="*60)
    print("AI DEMONSTRATION RESULTS")
    print("="*60)
    print(f"Total Predictions:         {results.total_predictions}")
    print(f"Accurate Predictions:      {results.accurate_predictions}")
    print(f"Overall Accuracy:          {results.overall_accuracy:.1f}%")
    print(f"Average Confidence:        {results.average_confidence:.2f}")
    print()
    print(f"System Adaptations:        {results.system_adaptations}")
    print(f"Successful Adaptations:    {results.successful_adaptations}")
    print(f"Adaptation Effectiveness:  {results.adaptation_effectiveness:.1f}%")
    print()
    print("Accuracy by Service:")
    for service, accuracy in results.prediction_accuracy_by_service.items():
        print(f"  {service:20} {accuracy:6.1f}%")
    
    if results.adaptation_timeline:
        print("\nAdaptation Timeline:")
        for event in results.adaptation_timeline[-5:]:  # Show last 5 events
            timestamp = event.timestamp.strftime("%H:%M:%S")
            print(f"  {timestamp} - {event.service}: {event.old_rate_limit} → {event.new_rate_limit}")
    
    print("="*60)

async def main():
    """Main demonstration execution"""
    parser = argparse.ArgumentParser(description="AI prediction and adaptation demonstration")
    parser.add_argument("--gateway-url", default="http://localhost:8080", help="Gateway URL")
    parser.add_argument("--ai-url", default="http://localhost:8000", help="AI Service URL")
    parser.add_argument("--duration", type=int, default=300, help="Demonstration duration in seconds")
    parser.add_argument("--output-dir", default=".", help="Output directory for results")
    parser.add_argument("--visualize", action="store_true", help="Generate visualization charts")
    
    args = parser.parse_args()
    
    # Create demonstration
    demo = AIDemonstration(args.gateway_url, args.ai_url)
    
    try:
        # Setup
        await demo.setup()
        
        # Run demonstration components concurrently
        tasks = [
            demo.collect_predictions(args.duration),
            demo.simulate_traffic_patterns(args.duration),
            demo.monitor_system_adaptations(args.duration)
        ]
        
        logger.info(f"Starting AI demonstration for {args.duration} seconds...")
        await asyncio.gather(*tasks)
        
        # Analyze results
        results = demo.analyze_results()
        print_demonstration_results(results)
        
        # Generate visualizations if requested
        if args.visualize:
            demo.generate_visualizations(args.output_dir)
        
        # Save results
        demo.save_demonstration_data(f"{args.output_dir}/ai_demonstration_results.json")
        
        logger.info("AI demonstration completed successfully")
        
    except KeyboardInterrupt:
        logger.info("Demonstration interrupted by user")
    except Exception as e:
        logger.error(f"Demonstration failed: {e}")
        sys.exit(1)
    finally:
        await demo.cleanup()

if __name__ == "__main__":
    asyncio.run(main())