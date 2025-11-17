#!/usr/bin/env python3
"""
Load Testing Script for Intelligent API Gateway
Simulates concurrent traffic to trigger AI predictions and rate limit adjustments
"""

import asyncio
import aiohttp
import json
import time
import random
import logging
from datetime import datetime, timezone
from typing import Dict, List, Optional
import argparse
import sys
from dataclasses import dataclass, asdict
import statistics

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@dataclass
class LoadTestConfig:
    """Configuration for load testing"""
    gateway_url: str = "http://localhost:8080"
    ai_service_url: str = "http://localhost:8000"
    total_requests: int = 500
    concurrent_users: int = 50
    test_duration_seconds: int = 300  # 5 minutes
    ramp_up_seconds: int = 30
    services: List[str] = None
    
    def __post_init__(self):
        if self.services is None:
            self.services = ["users", "products", "orders"]

@dataclass
class RequestResult:
    """Result of a single request"""
    timestamp: datetime
    service: str
    endpoint: str
    method: str
    status_code: int
    response_time_ms: float
    user_id: Optional[str] = None
    error: Optional[str] = None

@dataclass
class LoadTestResults:
    """Aggregated load test results"""
    total_requests: int
    successful_requests: int
    failed_requests: int
    average_response_time: float
    min_response_time: float
    max_response_time: float
    requests_per_second: float
    error_rate: float
    rate_limited_requests: int
    service_breakdown: Dict[str, int]
    status_code_breakdown: Dict[int, int]

class LoadTestRunner:
    """Main load testing orchestrator"""
    
    def __init__(self, config: LoadTestConfig):
        self.config = config
        self.results: List[RequestResult] = []
        self.users: List[Dict] = []
        self.jwt_tokens: Dict[str, str] = {}
        self.session: Optional[aiohttp.ClientSession] = None
        self.start_time: Optional[datetime] = None
        
    async def setup(self):
        """Setup test environment"""
        logger.info("Setting up load test environment...")
        
        # Create HTTP session
        timeout = aiohttp.ClientTimeout(total=30)
        self.session = aiohttp.ClientSession(timeout=timeout)
        
        # Create test users
        await self.create_test_users()
        
        # Authenticate users
        await self.authenticate_users()
        
        logger.info(f"Setup complete. Created {len(self.users)} test users")
    
    async def create_test_users(self):
        """Create test users for load testing"""
        logger.info("Creating test users...")
        
        for i in range(self.config.concurrent_users):
            username = f"loadtest_user_{i}_{int(time.time())}"
            email = f"{username}@loadtest.com"
            password = "LoadTest123!"
            
            user_data = {
                "username": username,
                "email": email,
                "password": password
            }
            
            try:
                async with self.session.post(
                    f"{self.config.gateway_url}/api/users/register",
                    json=user_data
                ) as response:
                    if response.status == 201:
                        self.users.append(user_data)
                        logger.debug(f"Created user: {username}")
                    else:
                        logger.warning(f"Failed to create user {username}: {response.status}")
            except Exception as e:
                logger.error(f"Error creating user {username}: {e}")
    
    async def authenticate_users(self):
        """Authenticate all test users and get JWT tokens"""
        logger.info("Authenticating test users...")
        
        for user in self.users:
            try:
                login_data = {
                    "username": user["username"],
                    "password": user["password"]
                }
                
                async with self.session.post(
                    f"{self.config.gateway_url}/api/users/login",
                    json=login_data
                ) as response:
                    if response.status == 200:
                        result = await response.json()
                        self.jwt_tokens[user["username"]] = result.get("token")
                        logger.debug(f"Authenticated user: {user['username']}")
                    else:
                        logger.warning(f"Failed to authenticate user {user['username']}: {response.status}")
            except Exception as e:
                logger.error(f"Error authenticating user {user['username']}: {e}")
    
    async def run_load_test(self):
        """Execute the main load test"""
        logger.info(f"Starting load test with {self.config.concurrent_users} concurrent users")
        logger.info(f"Target: {self.config.total_requests} requests over {self.config.test_duration_seconds} seconds")
        
        self.start_time = datetime.now(timezone.utc)
        
        # Create semaphore to limit concurrent requests
        semaphore = asyncio.Semaphore(self.config.concurrent_users)
        
        # Calculate request intervals
        requests_per_second = self.config.total_requests / self.config.test_duration_seconds
        request_interval = 1.0 / requests_per_second if requests_per_second > 0 else 0.1
        
        # Generate request tasks
        tasks = []
        for i in range(self.config.total_requests):
            # Stagger request start times
            delay = i * request_interval
            task = asyncio.create_task(
                self.execute_request_with_delay(semaphore, delay, i)
            )
            tasks.append(task)
        
        # Wait for all requests to complete
        logger.info("Executing requests...")
        await asyncio.gather(*tasks, return_exceptions=True)
        
        logger.info(f"Load test completed. Executed {len(self.results)} requests")
    
    async def execute_request_with_delay(self, semaphore: asyncio.Semaphore, delay: float, request_id: int):
        """Execute a single request with delay"""
        await asyncio.sleep(delay)
        
        async with semaphore:
            await self.execute_single_request(request_id)
    
    async def execute_single_request(self, request_id: int):
        """Execute a single API request"""
        start_time = time.time()
        
        # Select random service and endpoint
        service = random.choice(self.config.services)
        endpoint_info = self.get_random_endpoint(service)
        
        # Select random user
        user = random.choice(self.users) if self.users else None
        token = self.jwt_tokens.get(user["username"]) if user else None
        
        try:
            headers = {}
            if token:
                headers["Authorization"] = f"Bearer {token}"
            
            url = f"{self.config.gateway_url}{endpoint_info['path']}"
            method = endpoint_info['method']
            
            # Execute request
            async with self.session.request(
                method=method,
                url=url,
                headers=headers,
                json=endpoint_info.get('data')
            ) as response:
                response_time = (time.time() - start_time) * 1000  # Convert to milliseconds
                
                result = RequestResult(
                    timestamp=datetime.now(timezone.utc),
                    service=service,
                    endpoint=endpoint_info['path'],
                    method=method,
                    status_code=response.status,
                    response_time_ms=response_time,
                    user_id=user["username"] if user else None
                )
                
                self.results.append(result)
                
                if request_id % 50 == 0:  # Log progress every 50 requests
                    logger.info(f"Completed {len(self.results)} requests")
                
        except Exception as e:
            response_time = (time.time() - start_time) * 1000
            
            result = RequestResult(
                timestamp=datetime.now(timezone.utc),
                service=service,
                endpoint=endpoint_info['path'],
                method=endpoint_info['method'],
                status_code=0,
                response_time_ms=response_time,
                user_id=user["username"] if user else None,
                error=str(e)
            )
            
            self.results.append(result)
            logger.debug(f"Request failed: {e}")
    
    def get_random_endpoint(self, service: str) -> Dict:
        """Get a random endpoint for the specified service"""
        endpoints = {
            "users": [
                {"path": "/api/users/profile", "method": "GET"},
                {"path": "/api/users/profile", "method": "PUT", "data": {"email": "updated@test.com"}},
            ],
            "products": [
                {"path": "/api/products", "method": "GET"},
                {"path": "/api/products/1", "method": "GET"},
                {"path": "/api/products/2", "method": "GET"},
                {"path": "/api/products/3", "method": "GET"},
                {"path": "/api/categories", "method": "GET"},
            ],
            "orders": [
                {"path": "/api/orders", "method": "GET"},
                {"path": "/api/orders", "method": "POST", "data": {
                    "items": [{"productId": 1, "quantity": 2}]
                }},
            ]
        }
        
        return random.choice(endpoints.get(service, [{"path": "/api/health", "method": "GET"}]))
    
    def analyze_results(self) -> LoadTestResults:
        """Analyze load test results"""
        if not self.results:
            logger.warning("No results to analyze")
            return LoadTestResults(0, 0, 0, 0, 0, 0, 0, 0, 0, {}, {})
        
        # Basic metrics
        total_requests = len(self.results)
        successful_requests = len([r for r in self.results if 200 <= r.status_code < 300])
        failed_requests = total_requests - successful_requests
        rate_limited_requests = len([r for r in self.results if r.status_code == 429])
        
        # Response time metrics
        response_times = [r.response_time_ms for r in self.results]
        avg_response_time = statistics.mean(response_times)
        min_response_time = min(response_times)
        max_response_time = max(response_times)
        
        # Calculate RPS
        if self.start_time:
            duration = (datetime.now(timezone.utc) - self.start_time).total_seconds()
            requests_per_second = total_requests / duration if duration > 0 else 0
        else:
            requests_per_second = 0
        
        # Error rate
        error_rate = (failed_requests / total_requests) * 100 if total_requests > 0 else 0
        
        # Service breakdown
        service_breakdown = {}
        for result in self.results:
            service_breakdown[result.service] = service_breakdown.get(result.service, 0) + 1
        
        # Status code breakdown
        status_code_breakdown = {}
        for result in self.results:
            status_code_breakdown[result.status_code] = status_code_breakdown.get(result.status_code, 0) + 1
        
        return LoadTestResults(
            total_requests=total_requests,
            successful_requests=successful_requests,
            failed_requests=failed_requests,
            average_response_time=avg_response_time,
            min_response_time=min_response_time,
            max_response_time=max_response_time,
            requests_per_second=requests_per_second,
            error_rate=error_rate,
            rate_limited_requests=rate_limited_requests,
            service_breakdown=service_breakdown,
            status_code_breakdown=status_code_breakdown
        )
    
    async def cleanup(self):
        """Cleanup test environment"""
        if self.session:
            await self.session.close()
        
        logger.info("Load test cleanup completed")

async def monitor_ai_predictions(ai_service_url: str, duration_seconds: int):
    """Monitor AI predictions during load test"""
    logger.info("Starting AI prediction monitoring...")
    
    predictions_log = []
    
    async with aiohttp.ClientSession() as session:
        end_time = time.time() + duration_seconds
        
        while time.time() < end_time:
            try:
                async with session.get(f"{ai_service_url}/predictions/latest") as response:
                    if response.status == 200:
                        data = await response.json()
                        predictions = data.get("predictions", {})
                        
                        for service, prediction in predictions.items():
                            prediction_entry = {
                                "timestamp": datetime.now(timezone.utc).isoformat(),
                                "service": service,
                                "predicted_rps": prediction.get("predicted_rps"),
                                "confidence": prediction.get("confidence"),
                                "scale_flag": prediction.get("scale_flag"),
                                "new_rate_limit": prediction.get("new_rate_limit")
                            }
                            predictions_log.append(prediction_entry)
                            
                            logger.info(f"AI Prediction - {service}: RPS={prediction.get('predicted_rps'):.2f}, "
                                      f"Confidence={prediction.get('confidence'):.2f}, "
                                      f"Scale={prediction.get('scale_flag')}")
                
            except Exception as e:
                logger.debug(f"Error monitoring predictions: {e}")
            
            await asyncio.sleep(10)  # Check every 10 seconds
    
    # Save predictions log
    with open("load_test_predictions.json", "w") as f:
        json.dump(predictions_log, f, indent=2)
    
    logger.info(f"AI prediction monitoring completed. Logged {len(predictions_log)} predictions")

def print_results(results: LoadTestResults):
    """Print formatted load test results"""
    print("\n" + "="*60)
    print("LOAD TEST RESULTS")
    print("="*60)
    print(f"Total Requests:        {results.total_requests}")
    print(f"Successful Requests:   {results.successful_requests}")
    print(f"Failed Requests:       {results.failed_requests}")
    print(f"Rate Limited:          {results.rate_limited_requests}")
    print(f"Error Rate:            {results.error_rate:.2f}%")
    print(f"Requests/Second:       {results.requests_per_second:.2f}")
    print()
    print("Response Time Metrics:")
    print(f"  Average:             {results.average_response_time:.2f} ms")
    print(f"  Minimum:             {results.min_response_time:.2f} ms")
    print(f"  Maximum:             {results.max_response_time:.2f} ms")
    print()
    print("Service Breakdown:")
    for service, count in results.service_breakdown.items():
        percentage = (count / results.total_requests) * 100
        print(f"  {service:15} {count:6} ({percentage:.1f}%)")
    print()
    print("Status Code Breakdown:")
    for status_code, count in results.status_code_breakdown.items():
        percentage = (count / results.total_requests) * 100
        print(f"  {status_code:15} {count:6} ({percentage:.1f}%)")
    print("="*60)

async def main():
    """Main load test execution"""
    parser = argparse.ArgumentParser(description="Load test for Intelligent API Gateway")
    parser.add_argument("--gateway-url", default="http://localhost:8080", help="Gateway URL")
    parser.add_argument("--ai-url", default="http://localhost:8000", help="AI Service URL")
    parser.add_argument("--requests", type=int, default=500, help="Total number of requests")
    parser.add_argument("--concurrent", type=int, default=50, help="Concurrent users")
    parser.add_argument("--duration", type=int, default=300, help="Test duration in seconds")
    parser.add_argument("--monitor-ai", action="store_true", help="Monitor AI predictions")
    
    args = parser.parse_args()
    
    # Create configuration
    config = LoadTestConfig(
        gateway_url=args.gateway_url,
        ai_service_url=args.ai_url,
        total_requests=args.requests,
        concurrent_users=args.concurrent,
        test_duration_seconds=args.duration
    )
    
    # Create load test runner
    runner = LoadTestRunner(config)
    
    try:
        # Setup
        await runner.setup()
        
        # Start AI monitoring if requested
        monitor_task = None
        if args.monitor_ai:
            monitor_task = asyncio.create_task(
                monitor_ai_predictions(config.ai_service_url, config.test_duration_seconds)
            )
        
        # Run load test
        await runner.run_load_test()
        
        # Wait for monitoring to complete
        if monitor_task:
            await monitor_task
        
        # Analyze and print results
        results = runner.analyze_results()
        print_results(results)
        
        # Save detailed results
        with open("load_test_results.json", "w") as f:
            json.dump(asdict(results), f, indent=2)
        
        logger.info("Load test completed successfully")
        
    except KeyboardInterrupt:
        logger.info("Load test interrupted by user")
    except Exception as e:
        logger.error(f"Load test failed: {e}")
        sys.exit(1)
    finally:
        await runner.cleanup()

if __name__ == "__main__":
    asyncio.run(main())