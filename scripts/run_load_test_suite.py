#!/usr/bin/env python3
"""
Load Test Suite Orchestrator
Runs comprehensive load testing with AI demonstration and Redis monitoring
"""

import asyncio
import subprocess
import sys
import time
import logging
import argparse
import json
import os
from datetime import datetime, timezone
from typing import List, Dict, Optional
import signal
import threading

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

class LoadTestSuite:
    """Orchestrates the complete load testing suite"""
    
    def __init__(self, gateway_url: str, ai_service_url: str, output_dir: str = "load_test_results"):
        self.gateway_url = gateway_url
        self.ai_service_url = ai_service_url
        self.output_dir = output_dir
        
        # Process tracking
        self.processes: List[subprocess.Popen] = []
        self.running = False
        
        # Results
        self.test_results: Dict = {}
        
        # Setup signal handlers
        signal.signal(signal.SIGINT, self.signal_handler)
        signal.signal(signal.SIGTERM, self.signal_handler)
    
    def signal_handler(self, signum, frame):
        """Handle shutdown signals"""
        logger.info("Received shutdown signal, stopping all tests...")
        self.stop_all_processes()
        sys.exit(0)
    
    def setup_output_directory(self):
        """Create output directory for results"""
        try:
            os.makedirs(self.output_dir, exist_ok=True)
            logger.info(f"Output directory: {self.output_dir}")
        except Exception as e:
            logger.error(f"Error creating output directory: {e}")
            sys.exit(1)
    
    def check_dependencies(self) -> bool:
        """Check if all required dependencies are available"""
        logger.info("Checking dependencies...")
        
        required_modules = ['aiohttp', 'redis', 'psutil']
        missing_modules = []
        
        for module in required_modules:
            try:
                __import__(module)
            except ImportError:
                missing_modules.append(module)
        
        if missing_modules:
            logger.error(f"Missing required modules: {', '.join(missing_modules)}")
            logger.error("Install with: pip install " + " ".join(missing_modules))
            return False
        
        # Check if scripts exist
        script_dir = os.path.dirname(os.path.abspath(__file__))
        required_scripts = [
            'load_test.py',
            'monitor_redis.py',
            'ai_demonstration.py',
            'performance_benchmark.py'
        ]
        
        for script in required_scripts:
            script_path = os.path.join(script_dir, script)
            if not os.path.exists(script_path):
                logger.error(f"Required script not found: {script_path}")
                return False
        
        logger.info("All dependencies available")
        return True
    
    async def check_services(self) -> bool:
        """Check if required services are running"""
        logger.info("Checking service availability...")
        
        import aiohttp
        
        services = {
            "Gateway": self.gateway_url,
            "AI Service": self.ai_service_url
        }
        
        async with aiohttp.ClientSession() as session:
            for service_name, url in services.items():
                try:
                    health_url = f"{url}/health" if "ai" in service_name.lower() else f"{url}/actuator/health"
                    
                    async with session.get(health_url, timeout=aiohttp.ClientTimeout(total=10)) as response:
                        if response.status == 200:
                            logger.info(f"✓ {service_name} is available")
                        else:
                            logger.warning(f"⚠ {service_name} returned status {response.status}")
                            
                except Exception as e:
                    logger.error(f"✗ {service_name} is not available: {e}")
                    return False
        
        # Check Redis
        try:
            import redis
            redis_client = redis.Redis(host='localhost', port=6379, db=0)
            redis_client.ping()
            logger.info("✓ Redis is available")
        except Exception as e:
            logger.error(f"✗ Redis is not available: {e}")
            return False
        
        logger.info("All services are available")
        return True
    
    def run_script_async(self, script_name: str, args: List[str], output_file: str) -> subprocess.Popen:
        """Run a script asynchronously"""
        script_dir = os.path.dirname(os.path.abspath(__file__))
        script_path = os.path.join(script_dir, script_name)
        
        cmd = [sys.executable, script_path] + args
        
        logger.info(f"Starting {script_name} with args: {' '.join(args)}")
        
        try:
            with open(os.path.join(self.output_dir, output_file), 'w') as f:
                process = subprocess.Popen(
                    cmd,
                    stdout=f,
                    stderr=subprocess.STDOUT,
                    text=True
                )
            
            self.processes.append(process)
            return process
            
        except Exception as e:
            logger.error(f"Error starting {script_name}: {e}")
            return None
    
    def wait_for_process(self, process: subprocess.Popen, timeout: Optional[int] = None) -> int:
        """Wait for a process to complete"""
        try:
            return process.wait(timeout=timeout)
        except subprocess.TimeoutExpired:
            logger.warning(f"Process {process.pid} timed out")
            process.terminate()
            return -1
        except Exception as e:
            logger.error(f"Error waiting for process {process.pid}: {e}")
            return -1
    
    def stop_all_processes(self):
        """Stop all running processes"""
        logger.info("Stopping all processes...")
        
        for process in self.processes:
            if process.poll() is None:  # Process is still running
                try:
                    process.terminate()
                    process.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    process.kill()
                except Exception as e:
                    logger.debug(f"Error stopping process {process.pid}: {e}")
        
        self.processes.clear()
    
    async def run_comprehensive_test_suite(self, duration_minutes: int = 10, concurrent_users: int = 50):
        """Run the comprehensive load test suite"""
        logger.info(f"Starting comprehensive load test suite for {duration_minutes} minutes")
        
        duration_seconds = duration_minutes * 60
        
        # Start Redis monitoring
        redis_monitor = self.run_script_async(
            'monitor_redis.py',
            ['--duration', str(duration_seconds), '--output', os.path.join(self.output_dir, 'redis_monitoring.json')],
            'redis_monitor.log'
        )
        
        # Wait a moment for Redis monitoring to start
        await asyncio.sleep(2)
        
        # Start AI demonstration
        ai_demo = self.run_script_async(
            'ai_demonstration.py',
            [
                '--gateway-url', self.gateway_url,
                '--ai-url', self.ai_service_url,
                '--duration', str(duration_seconds),
                '--output-dir', self.output_dir,
                '--visualize'
            ],
            'ai_demonstration.log'
        )
        
        # Wait a moment for AI demo to start
        await asyncio.sleep(2)
        
        # Run main load test
        load_test = self.run_script_async(
            'load_test.py',
            [
                '--gateway-url', self.gateway_url,
                '--ai-url', self.ai_service_url,
                '--requests', str(concurrent_users * 20),  # 20 requests per user
                '--concurrent', str(concurrent_users),
                '--duration', str(duration_seconds),
                '--monitor-ai'
            ],
            'load_test.log'
        )
        
        # Run performance benchmark in parallel
        benchmark = self.run_script_async(
            'performance_benchmark.py',
            [
                '--gateway-url', self.gateway_url,
                '--ai-url', self.ai_service_url,
                '--output', os.path.join(self.output_dir, 'performance_benchmark.json'),
                '--quick' if duration_minutes < 10 else ''
            ],
            'performance_benchmark.log'
        )
        
        # Monitor progress
        processes = {
            'Redis Monitor': redis_monitor,
            'AI Demonstration': ai_demo,
            'Load Test': load_test,
            'Performance Benchmark': benchmark
        }
        
        # Wait for all processes to complete
        logger.info("Waiting for all tests to complete...")
        
        completed_processes = []
        
        while len(completed_processes) < len(processes):
            for name, process in processes.items():
                if name not in completed_processes and process.poll() is not None:
                    return_code = process.returncode
                    if return_code == 0:
                        logger.info(f"✓ {name} completed successfully")
                    else:
                        logger.warning(f"⚠ {name} completed with return code {return_code}")
                    completed_processes.append(name)
            
            await asyncio.sleep(5)  # Check every 5 seconds
        
        logger.info("All tests completed")
    
    def collect_results(self) -> Dict:
        """Collect and aggregate results from all tests"""
        logger.info("Collecting test results...")
        
        results = {
            'suite_info': {
                'start_time': datetime.now(timezone.utc).isoformat(),
                'gateway_url': self.gateway_url,
                'ai_service_url': self.ai_service_url,
                'output_directory': self.output_dir
            },
            'test_results': {}
        }
        
        # Collect results from each test
        result_files = {
            'load_test': 'load_test_results.json',
            'ai_demonstration': 'ai_demonstration_results.json',
            'performance_benchmark': 'performance_benchmark_results.json',
            'redis_monitoring': 'redis_monitoring.json'
        }
        
        for test_name, filename in result_files.items():
            filepath = os.path.join(self.output_dir, filename)
            
            if os.path.exists(filepath):
                try:
                    with open(filepath, 'r') as f:
                        results['test_results'][test_name] = json.load(f)
                    logger.info(f"✓ Collected results from {filename}")
                except Exception as e:
                    logger.warning(f"⚠ Error reading {filename}: {e}")
                    results['test_results'][test_name] = {'error': str(e)}
            else:
                logger.warning(f"⚠ Result file not found: {filename}")
                results['test_results'][test_name] = {'error': 'File not found'}
        
        return results
    
    def generate_summary_report(self, results: Dict):
        """Generate a summary report"""
        logger.info("Generating summary report...")
        
        report_lines = [
            "="*80,
            "LOAD TEST SUITE SUMMARY REPORT",
            "="*80,
            f"Test Suite Started: {results['suite_info']['start_time']}",
            f"Gateway URL: {results['suite_info']['gateway_url']}",
            f"AI Service URL: {results['suite_info']['ai_service_url']}",
            "",
            "Test Results Summary:",
            "-"*40
        ]
        
        # Load Test Results
        if 'load_test' in results['test_results'] and 'error' not in results['test_results']['load_test']:
            load_results = results['test_results']['load_test']
            report_lines.extend([
                "Load Test:",
                f"  Total Requests: {load_results.get('total_requests', 'N/A')}",
                f"  Successful: {load_results.get('successful_requests', 'N/A')}",
                f"  Error Rate: {load_results.get('error_rate', 'N/A')}%",
                f"  Requests/Second: {load_results.get('requests_per_second', 'N/A')}",
                f"  Avg Response Time: {load_results.get('average_response_time', 'N/A')} ms",
                ""
            ])
        
        # AI Demonstration Results
        if 'ai_demonstration' in results['test_results'] and 'error' not in results['test_results']['ai_demonstration']:
            ai_results = results['test_results']['ai_demonstration'].get('demonstration_results', {})
            report_lines.extend([
                "AI Demonstration:",
                f"  Total Predictions: {ai_results.get('total_predictions', 'N/A')}",
                f"  Prediction Accuracy: {ai_results.get('overall_accuracy', 'N/A')}%",
                f"  System Adaptations: {ai_results.get('system_adaptations', 'N/A')}",
                f"  Adaptation Effectiveness: {ai_results.get('adaptation_effectiveness', 'N/A')}%",
                ""
            ])
        
        # Performance Benchmark Results
        if 'performance_benchmark' in results['test_results'] and 'error' not in results['test_results']['performance_benchmark']:
            perf_results = results['test_results']['performance_benchmark'].get('benchmark_results', {})
            summary_stats = perf_results.get('summary_statistics', {})
            report_lines.extend([
                "Performance Benchmark:",
                f"  Peak RPS: {summary_stats.get('peak_rps', 'N/A')}",
                f"  Average RPS: {summary_stats.get('average_rps', 'N/A')}",
                f"  Success Rate: {summary_stats.get('overall_success_rate', 'N/A')}%",
                f"  Rate Limited: {summary_stats.get('rate_limit_percentage', 'N/A')}%",
                ""
            ])
        
        # Redis Monitoring Results
        if 'redis_monitoring' in results['test_results'] and 'error' not in results['test_results']['redis_monitoring']:
            redis_results = results['test_results']['redis_monitoring'].get('report', {})
            monitoring_summary = redis_results.get('monitoring_summary', {})
            report_lines.extend([
                "Redis Monitoring:",
                f"  Rate Limit Changes: {monitoring_summary.get('total_rate_limit_changes', 'N/A')}",
                f"  Monitoring Duration: {monitoring_summary.get('duration_seconds', 'N/A')} seconds",
                f"  Snapshots Collected: {monitoring_summary.get('total_snapshots', 'N/A')}",
                ""
            ])
        
        report_lines.extend([
            "="*80,
            f"Detailed results available in: {self.output_dir}/",
            "="*80
        ])
        
        # Print report
        report_text = "\n".join(report_lines)
        print(report_text)
        
        # Save report to file
        with open(os.path.join(self.output_dir, 'summary_report.txt'), 'w') as f:
            f.write(report_text)
        
        logger.info(f"Summary report saved to {self.output_dir}/summary_report.txt")
    
    def save_consolidated_results(self, results: Dict):
        """Save consolidated results to a single file"""
        try:
            filepath = os.path.join(self.output_dir, 'consolidated_results.json')
            with open(filepath, 'w') as f:
                json.dump(results, f, indent=2, default=str)
            
            logger.info(f"Consolidated results saved to {filepath}")
        except Exception as e:
            logger.error(f"Error saving consolidated results: {e}")

async def main():
    """Main execution"""
    parser = argparse.ArgumentParser(description="Run comprehensive load test suite")
    parser.add_argument("--gateway-url", default="http://localhost:8080", help="Gateway URL")
    parser.add_argument("--ai-url", default="http://localhost:8000", help="AI Service URL")
    parser.add_argument("--duration", type=int, default=10, help="Test duration in minutes")
    parser.add_argument("--concurrent-users", type=int, default=50, help="Number of concurrent users")
    parser.add_argument("--output-dir", default="load_test_results", help="Output directory")
    parser.add_argument("--skip-checks", action="store_true", help="Skip dependency and service checks")
    
    args = parser.parse_args()
    
    # Create test suite
    suite = LoadTestSuite(args.gateway_url, args.ai_url, args.output_dir)
    
    try:
        # Setup
        suite.setup_output_directory()
        
        # Check dependencies and services
        if not args.skip_checks:
            if not suite.check_dependencies():
                sys.exit(1)
            
            if not await suite.check_services():
                logger.error("Service checks failed. Use --skip-checks to bypass.")
                sys.exit(1)
        
        # Run test suite
        await suite.run_comprehensive_test_suite(args.duration, args.concurrent_users)
        
        # Collect and analyze results
        results = suite.collect_results()
        
        # Generate reports
        suite.generate_summary_report(results)
        suite.save_consolidated_results(results)
        
        logger.info("Load test suite completed successfully")
        
    except KeyboardInterrupt:
        logger.info("Test suite interrupted by user")
    except Exception as e:
        logger.error(f"Test suite failed: {e}")
        sys.exit(1)
    finally:
        suite.stop_all_processes()

if __name__ == "__main__":
    asyncio.run(main())