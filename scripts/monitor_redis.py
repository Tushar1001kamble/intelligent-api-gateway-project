#!/usr/bin/env python3
"""
Redis Rate Limit Monitoring Script
Monitors Redis rate limit changes in real-time during load testing
"""

import redis
import json
import time
import logging
from datetime import datetime, timezone
from typing import Dict, List, Optional
import argparse
import sys
from dataclasses import dataclass, asdict
import threading
import signal

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@dataclass
class RateLimitSnapshot:
    """Snapshot of rate limit state"""
    timestamp: datetime
    key: str
    tokens: int
    capacity: int
    refill_rate_per_second: float
    last_refill_timestamp: int
    usage_percentage: float

@dataclass
class RateLimitChange:
    """Rate limit configuration change"""
    timestamp: datetime
    limit_type: str  # 'user' or 'ip'
    old_limit: Optional[int]
    new_limit: int
    change_percentage: float

class RedisMonitor:
    """Redis rate limit monitoring system"""
    
    def __init__(self, redis_host: str = "localhost", redis_port: int = 6379, redis_db: int = 0):
        self.redis_client = redis.Redis(host=redis_host, port=redis_port, db=redis_db, decode_responses=True)
        self.monitoring = False
        self.snapshots: List[RateLimitSnapshot] = []
        self.changes: List[RateLimitChange] = []
        self.previous_limits: Dict[str, int] = {}
        
        # Setup signal handlers for graceful shutdown
        signal.signal(signal.SIGINT, self.signal_handler)
        signal.signal(signal.SIGTERM, self.signal_handler)
    
    def signal_handler(self, signum, frame):
        """Handle shutdown signals"""
        logger.info("Received shutdown signal, stopping monitoring...")
        self.monitoring = False
    
    def test_connection(self) -> bool:
        """Test Redis connection"""
        try:
            self.redis_client.ping()
            logger.info("Redis connection successful")
            return True
        except Exception as e:
            logger.error(f"Redis connection failed: {e}")
            return False
    
    def get_rate_limit_keys(self) -> List[str]:
        """Get all rate limit keys from Redis"""
        try:
            # Get all rate limit keys
            rate_keys = self.redis_client.keys("rate:*")
            
            # Get dynamic rate limit keys
            dynamic_keys = self.redis_client.keys("dynamic_rate_limit:*")
            
            return rate_keys + dynamic_keys
        except Exception as e:
            logger.error(f"Error getting rate limit keys: {e}")
            return []
    
    def get_rate_limit_state(self, key: str) -> Optional[RateLimitSnapshot]:
        """Get current state of a rate limit key"""
        try:
            # Get token bucket state
            bucket_data = self.redis_client.hmget(key, 
                ['tokens', 'capacity', 'refill_rate_per_second', 'last_refill_timestamp'])
            
            if not any(bucket_data):
                return None
            
            tokens = float(bucket_data[0]) if bucket_data[0] else 0
            capacity = float(bucket_data[1]) if bucket_data[1] else 0
            refill_rate = float(bucket_data[2]) if bucket_data[2] else 0
            last_refill = int(bucket_data[3]) if bucket_data[3] else 0
            
            usage_percentage = ((capacity - tokens) / capacity * 100) if capacity > 0 else 0
            
            return RateLimitSnapshot(
                timestamp=datetime.now(timezone.utc),
                key=key,
                tokens=int(tokens),
                capacity=int(capacity),
                refill_rate_per_second=refill_rate,
                last_refill_timestamp=last_refill,
                usage_percentage=usage_percentage
            )
        except Exception as e:
            logger.debug(f"Error getting state for key {key}: {e}")
            return None
    
    def get_dynamic_rate_limits(self) -> Dict[str, int]:
        """Get current dynamic rate limits"""
        try:
            limits = {}
            
            # Get user rate limit
            user_limit = self.redis_client.get("dynamic_rate_limit:user")
            if user_limit:
                limits["user"] = int(user_limit)
            
            # Get IP rate limit
            ip_limit = self.redis_client.get("dynamic_rate_limit:ip")
            if ip_limit:
                limits["ip"] = int(ip_limit)
            
            return limits
        except Exception as e:
            logger.error(f"Error getting dynamic rate limits: {e}")
            return {}
    
    def detect_rate_limit_changes(self, current_limits: Dict[str, int]):
        """Detect changes in rate limit configuration"""
        for limit_type, current_limit in current_limits.items():
            previous_limit = self.previous_limits.get(limit_type)
            
            if previous_limit is not None and previous_limit != current_limit:
                # Calculate change percentage
                change_percentage = ((current_limit - previous_limit) / previous_limit * 100) if previous_limit > 0 else 0
                
                change = RateLimitChange(
                    timestamp=datetime.now(timezone.utc),
                    limit_type=limit_type,
                    old_limit=previous_limit,
                    new_limit=current_limit,
                    change_percentage=change_percentage
                )
                
                self.changes.append(change)
                
                logger.info(f"RATE LIMIT CHANGE DETECTED: {limit_type} limit changed from {previous_limit} to {current_limit} ({change_percentage:+.1f}%)")
        
        # Update previous limits
        self.previous_limits.update(current_limits)
    
    def monitor_real_time(self, interval_seconds: float = 2.0, duration_seconds: Optional[int] = None):
        """Monitor rate limits in real-time"""
        logger.info(f"Starting real-time rate limit monitoring (interval: {interval_seconds}s)")
        
        if duration_seconds:
            logger.info(f"Monitoring for {duration_seconds} seconds")
            end_time = time.time() + duration_seconds
        else:
            end_time = None
        
        self.monitoring = True
        
        # Initialize previous limits
        initial_limits = self.get_dynamic_rate_limits()
        self.previous_limits.update(initial_limits)
        logger.info(f"Initial rate limits: {initial_limits}")
        
        try:
            while self.monitoring:
                if end_time and time.time() > end_time:
                    break
                
                # Get current rate limit keys
                rate_keys = self.get_rate_limit_keys()
                
                # Take snapshots of active rate limits
                active_snapshots = []
                for key in rate_keys:
                    snapshot = self.get_rate_limit_state(key)
                    if snapshot:
                        active_snapshots.append(snapshot)
                        self.snapshots.append(snapshot)
                
                # Check for dynamic rate limit changes
                current_limits = self.get_dynamic_rate_limits()
                self.detect_rate_limit_changes(current_limits)
                
                # Print current status
                self.print_current_status(active_snapshots, current_limits)
                
                time.sleep(interval_seconds)
                
        except KeyboardInterrupt:
            logger.info("Monitoring interrupted by user")
        except Exception as e:
            logger.error(f"Error during monitoring: {e}")
        finally:
            self.monitoring = False
            logger.info("Rate limit monitoring stopped")
    
    def print_current_status(self, snapshots: List[RateLimitSnapshot], current_limits: Dict[str, int]):
        """Print current rate limit status"""
        timestamp = datetime.now(timezone.utc).strftime("%H:%M:%S")
        
        print(f"\n[{timestamp}] Rate Limit Status:")
        print("-" * 80)
        
        # Print dynamic limits
        print("Dynamic Rate Limits:")
        for limit_type, limit_value in current_limits.items():
            print(f"  {limit_type.upper():8} {limit_value:6} requests/minute")
        
        # Print active rate limit buckets
        if snapshots:
            print("\nActive Rate Limit Buckets:")
            print(f"{'Key':<30} {'Tokens':<8} {'Capacity':<10} {'Usage':<8} {'Refill Rate':<12}")
            print("-" * 80)
            
            for snapshot in snapshots:
                key_display = snapshot.key[-25:] if len(snapshot.key) > 25 else snapshot.key
                print(f"{key_display:<30} {snapshot.tokens:<8} {snapshot.capacity:<10} "
                      f"{snapshot.usage_percentage:6.1f}% {snapshot.refill_rate_per_second:<12.2f}")
        else:
            print("No active rate limit buckets found")
        
        print("-" * 80)
    
    def generate_report(self) -> Dict:
        """Generate monitoring report"""
        if not self.snapshots:
            return {"error": "No monitoring data available"}
        
        # Calculate statistics
        total_snapshots = len(self.snapshots)
        unique_keys = len(set(s.key for s in self.snapshots))
        
        # Usage statistics
        usage_percentages = [s.usage_percentage for s in self.snapshots]
        avg_usage = sum(usage_percentages) / len(usage_percentages) if usage_percentages else 0
        max_usage = max(usage_percentages) if usage_percentages else 0
        
        # Rate limit changes
        total_changes = len(self.changes)
        
        # Time range
        start_time = min(s.timestamp for s in self.snapshots) if self.snapshots else None
        end_time = max(s.timestamp for s in self.snapshots) if self.snapshots else None
        
        report = {
            "monitoring_summary": {
                "total_snapshots": total_snapshots,
                "unique_keys_monitored": unique_keys,
                "total_rate_limit_changes": total_changes,
                "monitoring_start": start_time.isoformat() if start_time else None,
                "monitoring_end": end_time.isoformat() if end_time else None,
                "duration_seconds": (end_time - start_time).total_seconds() if start_time and end_time else 0
            },
            "usage_statistics": {
                "average_usage_percentage": avg_usage,
                "maximum_usage_percentage": max_usage,
                "high_usage_events": len([s for s in self.snapshots if s.usage_percentage > 80])
            },
            "rate_limit_changes": [asdict(change) for change in self.changes],
            "sample_snapshots": [asdict(s) for s in self.snapshots[-10:]]  # Last 10 snapshots
        }
        
        return report
    
    def save_monitoring_data(self, filename: str = "redis_monitoring_data.json"):
        """Save monitoring data to file"""
        try:
            data = {
                "snapshots": [asdict(s) for s in self.snapshots],
                "changes": [asdict(c) for c in self.changes],
                "report": self.generate_report()
            }
            
            with open(filename, "w") as f:
                json.dump(data, f, indent=2, default=str)
            
            logger.info(f"Monitoring data saved to {filename}")
        except Exception as e:
            logger.error(f"Error saving monitoring data: {e}")

def main():
    """Main monitoring execution"""
    parser = argparse.ArgumentParser(description="Monitor Redis rate limits in real-time")
    parser.add_argument("--redis-host", default="localhost", help="Redis host")
    parser.add_argument("--redis-port", type=int, default=6379, help="Redis port")
    parser.add_argument("--redis-db", type=int, default=0, help="Redis database")
    parser.add_argument("--interval", type=float, default=2.0, help="Monitoring interval in seconds")
    parser.add_argument("--duration", type=int, help="Monitoring duration in seconds")
    parser.add_argument("--output", default="redis_monitoring_data.json", help="Output file for monitoring data")
    
    args = parser.parse_args()
    
    # Create monitor
    monitor = RedisMonitor(
        redis_host=args.redis_host,
        redis_port=args.redis_port,
        redis_db=args.redis_db
    )
    
    # Test connection
    if not monitor.test_connection():
        logger.error("Cannot connect to Redis. Exiting.")
        sys.exit(1)
    
    try:
        # Start monitoring
        monitor.monitor_real_time(
            interval_seconds=args.interval,
            duration_seconds=args.duration
        )
        
        # Generate and print report
        report = monitor.generate_report()
        print("\n" + "="*60)
        print("MONITORING REPORT")
        print("="*60)
        print(f"Total Snapshots:       {report['monitoring_summary']['total_snapshots']}")
        print(f"Unique Keys Monitored: {report['monitoring_summary']['unique_keys_monitored']}")
        print(f"Rate Limit Changes:    {report['monitoring_summary']['total_rate_limit_changes']}")
        print(f"Average Usage:         {report['usage_statistics']['average_usage_percentage']:.1f}%")
        print(f"Maximum Usage:         {report['usage_statistics']['maximum_usage_percentage']:.1f}%")
        print(f"High Usage Events:     {report['usage_statistics']['high_usage_events']}")
        
        if report['monitoring_summary']['total_rate_limit_changes'] > 0:
            print("\nRate Limit Changes:")
            for change in report['rate_limit_changes']:
                print(f"  {change['timestamp']}: {change['limit_type']} {change['old_limit']} → {change['new_limit']} ({change['change_percentage']:+.1f}%)")
        
        print("="*60)
        
        # Save data
        monitor.save_monitoring_data(args.output)
        
    except Exception as e:
        logger.error(f"Monitoring failed: {e}")
        sys.exit(1)

if __name__ == "__main__":
    main()