#!/usr/bin/env python3
"""
Performance Benchmarking Script
Comprehensive performance testing and metrics collection for the API Gateway system
"""

import asyncio
import aiohttp
import json
import time
import logging
import psutil
import statistics
from datetime import datetime, timezone, timedelta
from typing import Dict, List, Optional, Tuple
import argparse
import sys
from dataclasses import dataclass, asdict
import concurrent.futures
import threading

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@dataclass
class PerformanceMetrics:
    """Performance metrics for a single test"""
    test_name: str
    start_time: datetime
    end_time: datetime
    duration_seconds: float
    total_requests: int
    successful_requests: int
    failed_requests: int
    requests_per_second: float
    average_response_time_ms: float
    median_response_time_ms: float
    p95_response_time_ms: float
    p99_response_time_ms: float
    min_response_time_ms: float
    max_response_time_ms: float
    error_rate_percentage: float
    throughput_mbps: float
    cpu_usage_percentage: float
    memory_usage_mb: float
    rate_limited_requests: int

@dataclass
class SystemResourceMetrics:
    """System resource usage metrics"""
    timestamp: datetime
    cpu_percentage: float
    memory_percentage: float
    memory_used_mb: float
    disk_io_read_mb: float
    disk_io_write_mb: float
    network_sent_mb: float
    network_recv_mb: float

@dataclass
class BenchmarkResults:
    """Complete benchmark results"""
    benchmark_name: str
    start_time: datetime
    end_time: datetime
    total_duration_seconds: float
    test_results: List[PerformanceMetrics]
    resource_metrics: List[SystemResourceMetrics]
    summary_statistics: Dict[str, float]

class PerformanceBenchmark:
    """Performance benchmarking system"""
    
    def __init__(self, gateway_url: str, ai_service_url: str):
        self.gateway_url = gateway_url
        self.ai_service_url = ai_service_url
        self.session: Optional[aiohttp.ClientSession] = None
        
        # Metrics collection
        self.resource_metrics: List[SystemResourceMetrics] = []
        self.test_results: List[PerformanceMetrics] = []
        self.monitoring_active = False
        
        # Test users and tokens
        self.test_users: List[Dict] = []
        self.jwt_tokens: Dict[str, str] = {}
    
    async def setup(self):
        """Setup benchmark environment"""
        logger.info("Setting up performance benchmark...")
        
        # Create HTTP session with optimized settings
        connector = aiohttp.TCPConnector(
            limit=200,  # Total connection pool size
            limit_per_host=50,  # Per-host connection limit
            ttl_dns_cache=300,  # DNS cache TTL
            use_dns_cache=True,
        )
        
        timeout = aiohttp.ClientTimeout(total=60, connect=10)
        self.session = aiohttp.ClientSession(
            connector=connector,
            timeout=timeout,
            headers={"User-Agent": "PerformanceBenchmark/1.0"}
        )
        
        # Create test users
        await self.create_test_users(20)  # Create 20 test users
        
        # Start resource monitoring
        self.start_resource_monitoring()
        
        logger.info("Performance benchmark setup complete")
    
    async def create_test_users(self, count: int):
        """Create test users for benchmarking"""
        logger.info(f"Creating {count} test users...")
        
        for i in range(count):
            username = f"benchmark_user_{i}_{int(time.time())}"
            email = f"{username}@benchmark.com"
            password = "Benchmark123!"
            
            user_data = {
                "username": username,
                "email": email,
                "password": password
            }
            
            try:
                async with self.session.post(
                    f"{self.gateway_url}/api/users/register",
                    json=user_data
                ) as response:
                    if response.status == 201:
                        self.test_users.append(user_data)
                        
                        # Authenticate immediately
                        login_data = {"username": username, "password": password}
                        async with self.session.post(
                            f"{self.gateway_url}/api/users/login",
                            json=login_data
                        ) as login_response:
                            if login_response.status == 200:
                                result = await login_response.json()
                                self.jwt_tokens[username] = result.get("token")
                        
            except Exception as e:
                logger.debug(f"Error creating user {username}: {e}")
        
        logger.info(f"Created {len(self.test_users)} test users with tokens")
    
    def start_resource_monitoring(self):
        """Start system resource monitoring"""
        self.monitoring_active = True
        
        def monitor_resources():
            while self.monitoring_active:
                try:
                    # Get system metrics
                    cpu_percent = psutil.cpu_percent(interval=1)
                    memory = psutil.virtual_memory()
                    disk_io = psutil.disk_io_counters()
                    network_io = psutil.net_io_counters()
                    
                    metrics = SystemResourceMetrics(
                        timestamp=datetime.now(timezone.utc),
                        cpu_percentage=cpu_percent,
                        memory_percentage=memory.percent,
                        memory_used_mb=memory.used / (1024 * 1024),
                        disk_io_read_mb=disk_io.read_bytes / (1024 * 1024) if disk_io else 0,
                        disk_io_write_mb=disk_io.write_bytes / (1024 * 1024) if disk_io else 0,
                        network_sent_mb=network_io.bytes_sent / (1024 * 1024) if network_io else 0,
                        network_recv_mb=network_io.bytes_recv / (1024 * 1024) if network_io else 0
                    )
                    
                    self.resource_metrics.append(metrics)
                    
                except Exception as e:
                    logger.debug(f"Error collecting resource metrics: {e}")
                
                time.sleep(5)  # Collect every 5 seconds
        
        # Start monitoring in background thread
        monitor_thread = threading.Thread(target=monitor_resources, daemon=True)
        monitor_thread.start()
        
        logger.info("Resource monitoring started")
    
    async def run_latency_test(self, concurrent_users: int = 10, requests_per_user: int = 100) -> PerformanceMetrics:
        """Test response latency under normal load"""
        test_name = f"latency_test_{concurrent_users}users_{requests_per_user}req"
        logger.info(f"Running latency test: {concurrent_users} users, {requests_per_user} requests each")
        
        start_time = datetime.now(timezone.utc)
        response_times = []
        status_codes = []
        
        # Create semaphore for concurrency control
        semaphore = asyncio.Semaphore(concurrent_users)
        
        async def make_request():
            async with semaphore:
                request_start = time.time()
                
                try:
                    # Select random endpoint
                    endpoint = self.get_random_endpoint()
                    headers = self.get_auth_headers()
                    
                    async with self.session.get(
                        f"{self.gateway_url}{endpoint}",
                        headers=headers
                    ) as response:
                        await response.read()  # Ensure full response is received
                        response_time = (time.time() - request_start) * 1000
                        
                        response_times.append(response_time)
                        status_codes.append(response.status)
                        
                except Exception as e:
                    response_time = (time.time() - request_start) * 1000
                    response_times.append(response_time)
                    status_codes.append(0)
        
        # Create all request tasks
        total_requests = concurrent_users * requests_per_user
        tasks = [make_request() for _ in range(total_requests)]
        
        # Execute all requests
        await asyncio.gather(*tasks, return_exceptions=True)
        
        end_time = datetime.now(timezone.utc)
        duration = (end_time - start_time).total_seconds()
        
        # Calculate metrics
        successful_requests = len([s for s in status_codes if 200 <= s < 300])
        failed_requests = total_requests - successful_requests
        rate_limited = len([s for s in status_codes if s == 429])
        
        return PerformanceMetrics(
            test_name=test_name,
            start_time=start_time,
            end_time=end_time,
            duration_seconds=duration,
            total_requests=total_requests,
            successful_requests=successful_requests,
            failed_requests=failed_requests,
            requests_per_second=total_requests / duration if duration > 0 else 0,
            average_response_time_ms=statistics.mean(response_times) if response_times else 0,
            median_response_time_ms=statistics.median(response_times) if response_times else 0,
            p95_response_time_ms=self.percentile(response_times, 95) if response_times else 0,
            p99_response_time_ms=self.percentile(response_times, 99) if response_times else 0,
            min_response_time_ms=min(response_times) if response_times else 0,
            max_response_time_ms=max(response_times) if response_times else 0,
            error_rate_percentage=(failed_requests / total_requests * 100) if total_requests > 0 else 0,
            throughput_mbps=0,  # Will be calculated separately
            cpu_usage_percentage=self.get_average_cpu_usage(),
            memory_usage_mb=self.get_average_memory_usage(),
            rate_limited_requests=rate_limited
        )
    
    async def run_throughput_test(self, duration_seconds: int = 60, max_rps: int = 1000) -> PerformanceMetrics:
        """Test maximum throughput capacity"""
        test_name = f"throughput_test_{duration_seconds}s_{max_rps}rps"
        logger.info(f"Running throughput test: {duration_seconds}s duration, up to {max_rps} RPS")
        
        start_time = datetime.now(timezone.utc)
        response_times = []
        status_codes = []
        bytes_transferred = 0
        
        # Gradually increase RPS
        end_time = time.time() + duration_seconds
        current_rps = 10
        rps_increment = max_rps / (duration_seconds / 10)  # Increase RPS every 10 seconds
        
        while time.time() < end_time:
            interval_start = time.time()
            interval_duration = min(10, end_time - interval_start)  # 10-second intervals
            
            # Calculate requests for this interval
            requests_this_interval = int(current_rps * interval_duration)
            request_interval = interval_duration / requests_this_interval if requests_this_interval > 0 else 1
            
            logger.info(f"Testing at {current_rps:.0f} RPS for {interval_duration:.1f}s")
            
            # Execute requests for this interval
            for _ in range(requests_this_interval):
                if time.time() >= end_time:
                    break
                
                request_start = time.time()
                
                try:
                    endpoint = self.get_random_endpoint()
                    headers = self.get_auth_headers()
                    
                    async with self.session.get(
                        f"{self.gateway_url}{endpoint}",
                        headers=headers
                    ) as response:
                        content = await response.read()
                        response_time = (time.time() - request_start) * 1000
                        
                        response_times.append(response_time)
                        status_codes.append(response.status)
                        bytes_transferred += len(content)
                        
                except Exception as e:
                    response_time = (time.time() - request_start) * 1000
                    response_times.append(response_time)
                    status_codes.append(0)
                
                # Wait for next request
                await asyncio.sleep(max(0, request_interval - (time.time() - request_start)))
            
            # Increase RPS for next interval
            current_rps = min(max_rps, current_rps + rps_increment)
        
        end_time_dt = datetime.now(timezone.utc)
        duration = (end_time_dt - start_time).total_seconds()
        
        # Calculate metrics
        total_requests = len(response_times)
        successful_requests = len([s for s in status_codes if 200 <= s < 300])
        failed_requests = total_requests - successful_requests
        rate_limited = len([s for s in status_codes if s == 429])
        
        throughput_mbps = (bytes_transferred / (1024 * 1024)) / duration if duration > 0 else 0
        
        return PerformanceMetrics(
            test_name=test_name,
            start_time=start_time,
            end_time=end_time_dt,
            duration_seconds=duration,
            total_requests=total_requests,
            successful_requests=successful_requests,
            failed_requests=failed_requests,
            requests_per_second=total_requests / duration if duration > 0 else 0,
            average_response_time_ms=statistics.mean(response_times) if response_times else 0,
            median_response_time_ms=statistics.median(response_times) if response_times else 0,
            p95_response_time_ms=self.percentile(response_times, 95) if response_times else 0,
            p99_response_time_ms=self.percentile(response_times, 99) if response_times else 0,
            min_response_time_ms=min(response_times) if response_times else 0,
            max_response_time_ms=max(response_times) if response_times else 0,
            error_rate_percentage=(failed_requests / total_requests * 100) if total_requests > 0 else 0,
            throughput_mbps=throughput_mbps,
            cpu_usage_percentage=self.get_average_cpu_usage(),
            memory_usage_mb=self.get_average_memory_usage(),
            rate_limited_requests=rate_limited
        )
    
    async def run_stress_test(self, concurrent_users: int = 100, duration_seconds: int = 120) -> PerformanceMetrics:
        """Test system behavior under stress"""
        test_name = f"stress_test_{concurrent_users}users_{duration_seconds}s"
        logger.info(f"Running stress test: {concurrent_users} concurrent users for {duration_seconds}s")
        
        start_time = datetime.now(timezone.utc)
        response_times = []
        status_codes = []
        
        # Create semaphore for concurrency control
        semaphore = asyncio.Semaphore(concurrent_users)
        
        async def stress_worker():
            end_time = time.time() + duration_seconds
            
            while time.time() < end_time:
                async with semaphore:
                    request_start = time.time()
                    
                    try:
                        endpoint = self.get_random_endpoint()
                        headers = self.get_auth_headers()
                        
                        async with self.session.get(
                            f"{self.gateway_url}{endpoint}",
                            headers=headers
                        ) as response:
                            await response.read()
                            response_time = (time.time() - request_start) * 1000
                            
                            response_times.append(response_time)
                            status_codes.append(response.status)
                            
                    except Exception as e:
                        response_time = (time.time() - request_start) * 1000
                        response_times.append(response_time)
                        status_codes.append(0)
                    
                    # Small delay to prevent overwhelming
                    await asyncio.sleep(0.1)
        
        # Create worker tasks
        tasks = [stress_worker() for _ in range(concurrent_users)]
        
        # Execute stress test
        await asyncio.gather(*tasks, return_exceptions=True)
        
        end_time_dt = datetime.now(timezone.utc)
        duration = (end_time_dt - start_time).total_seconds()
        
        # Calculate metrics
        total_requests = len(response_times)
        successful_requests = len([s for s in status_codes if 200 <= s < 300])
        failed_requests = total_requests - successful_requests
        rate_limited = len([s for s in status_codes if s == 429])
        
        return PerformanceMetrics(
            test_name=test_name,
            start_time=start_time,
            end_time=end_time_dt,
            duration_seconds=duration,
            total_requests=total_requests,
            successful_requests=successful_requests,
            failed_requests=failed_requests,
            requests_per_second=total_requests / duration if duration > 0 else 0,
            average_response_time_ms=statistics.mean(response_times) if response_times else 0,
            median_response_time_ms=statistics.median(response_times) if response_times else 0,
            p95_response_time_ms=self.percentile(response_times, 95) if response_times else 0,
            p99_response_time_ms=self.percentile(response_times, 99) if response_times else 0,
            min_response_time_ms=min(response_times) if response_times else 0,
            max_response_time_ms=max(response_times) if response_times else 0,
            error_rate_percentage=(failed_requests / total_requests * 100) if total_requests > 0 else 0,
            throughput_mbps=0,
            cpu_usage_percentage=self.get_average_cpu_usage(),
            memory_usage_mb=self.get_average_memory_usage(),
            rate_limited_requests=rate_limited
        )
    
    def get_random_endpoint(self) -> str:
        """Get a random endpoint for testing"""
        endpoints = [
            "/api/products",
            "/api/products/1",
            "/api/products/2",
            "/api/categories",
            "/api/users/profile",
            "/api/orders"
        ]
        
        import random
        return random.choice(endpoints)
    
    def get_auth_headers(self) -> Dict[str, str]:
        """Get authentication headers"""
        if self.jwt_tokens:
            import random
            token = random.choice(list(self.jwt_tokens.values()))
            return {"Authorization": f"Bearer {token}"}
        return {}
    
    def percentile(self, data: List[float], percentile: float) -> float:
        """Calculate percentile of data"""
        if not data:
            return 0
        
        sorted_data = sorted(data)
        index = (percentile / 100) * (len(sorted_data) - 1)
        
        if index.is_integer():
            return sorted_data[int(index)]
        else:
            lower = sorted_data[int(index)]
            upper = sorted_data[int(index) + 1]
            return lower + (upper - lower) * (index - int(index))
    
    def get_average_cpu_usage(self) -> float:
        """Get average CPU usage during recent period"""
        recent_metrics = [m for m in self.resource_metrics[-12:]]  # Last 12 measurements (1 minute)
        if recent_metrics:
            return statistics.mean([m.cpu_percentage for m in recent_metrics])
        return 0
    
    def get_average_memory_usage(self) -> float:
        """Get average memory usage during recent period"""
        recent_metrics = [m for m in self.resource_metrics[-12:]]  # Last 12 measurements (1 minute)
        if recent_metrics:
            return statistics.mean([m.memory_used_mb for m in recent_metrics])
        return 0
    
    def analyze_results(self) -> BenchmarkResults:
        """Analyze benchmark results"""
        if not self.test_results:
            return BenchmarkResults("empty", datetime.now(timezone.utc), datetime.now(timezone.utc), 0, [], [], {})
        
        start_time = min(r.start_time for r in self.test_results)
        end_time = max(r.end_time for r in self.test_results)
        total_duration = (end_time - start_time).total_seconds()
        
        # Calculate summary statistics
        all_response_times = []
        total_requests = 0
        total_successful = 0
        total_rate_limited = 0
        
        for result in self.test_results:
            total_requests += result.total_requests
            total_successful += result.successful_requests
            total_rate_limited += result.rate_limited_requests
        
        summary_stats = {
            "total_requests": total_requests,
            "total_successful": total_successful,
            "overall_success_rate": (total_successful / total_requests * 100) if total_requests > 0 else 0,
            "total_rate_limited": total_rate_limited,
            "rate_limit_percentage": (total_rate_limited / total_requests * 100) if total_requests > 0 else 0,
            "average_rps": statistics.mean([r.requests_per_second for r in self.test_results]),
            "peak_rps": max([r.requests_per_second for r in self.test_results]),
            "average_response_time": statistics.mean([r.average_response_time_ms for r in self.test_results]),
            "average_cpu_usage": statistics.mean([r.cpu_usage_percentage for r in self.test_results]),
            "average_memory_usage": statistics.mean([r.memory_usage_mb for r in self.test_results])
        }
        
        return BenchmarkResults(
            benchmark_name="comprehensive_performance_benchmark",
            start_time=start_time,
            end_time=end_time,
            total_duration_seconds=total_duration,
            test_results=self.test_results,
            resource_metrics=self.resource_metrics,
            summary_statistics=summary_stats
        )
    
    def save_results(self, filename: str = "performance_benchmark_results.json"):
        """Save benchmark results to file"""
        try:
            results = self.analyze_results()
            
            data = {
                "benchmark_results": asdict(results),
                "test_details": [asdict(r) for r in self.test_results],
                "resource_metrics": [asdict(m) for m in self.resource_metrics]
            }
            
            with open(filename, "w") as f:
                json.dump(data, f, indent=2, default=str)
            
            logger.info(f"Benchmark results saved to {filename}")
        except Exception as e:
            logger.error(f"Error saving results: {e}")
    
    async def cleanup(self):
        """Cleanup resources"""
        self.monitoring_active = False
        
        if self.session:
            await self.session.close()
        
        logger.info("Performance benchmark cleanup completed")

def print_benchmark_results(results: BenchmarkResults):
    """Print formatted benchmark results"""
    print("\n" + "="*80)
    print("PERFORMANCE BENCHMARK RESULTS")
    print("="*80)
    print(f"Benchmark Duration:    {results.total_duration_seconds:.1f} seconds")
    print(f"Tests Executed:        {len(results.test_results)}")
    print()
    print("Summary Statistics:")
    stats = results.summary_statistics
    print(f"  Total Requests:      {stats.get('total_requests', 0):,}")
    print(f"  Successful Requests: {stats.get('total_successful', 0):,}")
    print(f"  Success Rate:        {stats.get('overall_success_rate', 0):.1f}%")
    print(f"  Rate Limited:        {stats.get('total_rate_limited', 0):,}")
    print(f"  Rate Limit %:        {stats.get('rate_limit_percentage', 0):.1f}%")
    print(f"  Average RPS:         {stats.get('average_rps', 0):.1f}")
    print(f"  Peak RPS:            {stats.get('peak_rps', 0):.1f}")
    print(f"  Avg Response Time:   {stats.get('average_response_time', 0):.1f} ms")
    print(f"  Average CPU Usage:   {stats.get('average_cpu_usage', 0):.1f}%")
    print(f"  Average Memory:      {stats.get('average_memory_usage', 0):.1f} MB")
    print()
    print("Individual Test Results:")
    print(f"{'Test Name':<30} {'RPS':<8} {'Avg RT':<8} {'P95 RT':<8} {'Success%':<8} {'Rate Limited':<12}")
    print("-" * 80)
    
    for result in results.test_results:
        success_rate = (result.successful_requests / result.total_requests * 100) if result.total_requests > 0 else 0
        print(f"{result.test_name:<30} {result.requests_per_second:<8.1f} "
              f"{result.average_response_time_ms:<8.1f} {result.p95_response_time_ms:<8.1f} "
              f"{success_rate:<8.1f} {result.rate_limited_requests:<12}")
    
    print("="*80)

async def main():
    """Main benchmark execution"""
    parser = argparse.ArgumentParser(description="Comprehensive performance benchmark")
    parser.add_argument("--gateway-url", default="http://localhost:8080", help="Gateway URL")
    parser.add_argument("--ai-url", default="http://localhost:8000", help="AI Service URL")
    parser.add_argument("--output", default="performance_benchmark_results.json", help="Output file")
    parser.add_argument("--quick", action="store_true", help="Run quick benchmark (reduced duration)")
    
    args = parser.parse_args()
    
    # Create benchmark
    benchmark = PerformanceBenchmark(args.gateway_url, args.ai_url)
    
    try:
        # Setup
        await benchmark.setup()
        
        # Determine test parameters
        if args.quick:
            latency_params = (5, 50)  # 5 users, 50 requests each
            throughput_duration = 30  # 30 seconds
            stress_params = (20, 60)  # 20 users, 60 seconds
        else:
            latency_params = (10, 100)  # 10 users, 100 requests each
            throughput_duration = 60  # 60 seconds
            stress_params = (50, 120)  # 50 users, 120 seconds
        
        logger.info("Starting comprehensive performance benchmark...")
        
        # Run latency test
        logger.info("Running latency test...")
        latency_result = await benchmark.run_latency_test(*latency_params)
        benchmark.test_results.append(latency_result)
        
        # Wait between tests
        await asyncio.sleep(10)
        
        # Run throughput test
        logger.info("Running throughput test...")
        throughput_result = await benchmark.run_throughput_test(throughput_duration)
        benchmark.test_results.append(throughput_result)
        
        # Wait between tests
        await asyncio.sleep(10)
        
        # Run stress test
        logger.info("Running stress test...")
        stress_result = await benchmark.run_stress_test(*stress_params)
        benchmark.test_results.append(stress_result)
        
        # Analyze and print results
        results = benchmark.analyze_results()
        print_benchmark_results(results)
        
        # Save results
        benchmark.save_results(args.output)
        
        logger.info("Performance benchmark completed successfully")
        
    except KeyboardInterrupt:
        logger.info("Benchmark interrupted by user")
    except Exception as e:
        logger.error(f"Benchmark failed: {e}")
        sys.exit(1)
    finally:
        await benchmark.cleanup()

if __name__ == "__main__":
    asyncio.run(main())