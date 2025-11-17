# Load Testing and AI Demonstration Scripts

This directory contains comprehensive load testing and demonstration scripts for the Intelligent API Gateway system. These scripts simulate concurrent traffic, monitor AI predictions, track rate limit adjustments, and measure system performance.

## Scripts Overview

### 1. `load_test.py` - Main Load Testing Script
Simulates concurrent traffic to trigger AI predictions and rate limit adjustments.

**Features:**
- Configurable concurrent users and request patterns
- Automatic user registration and authentication
- Real-time AI prediction monitoring
- Comprehensive metrics collection
- Support for multiple service endpoints

**Usage:**
```bash
python load_test.py --requests 500 --concurrent 50 --duration 300 --monitor-ai
```

**Key Parameters:**
- `--requests`: Total number of requests to send
- `--concurrent`: Number of concurrent users
- `--duration`: Test duration in seconds
- `--monitor-ai`: Enable AI prediction monitoring

### 2. `monitor_redis.py` - Redis Rate Limit Monitoring
Monitors Redis rate limit changes in real-time during load testing.

**Features:**
- Real-time rate limit bucket monitoring
- Dynamic rate limit change detection
- Usage percentage tracking
- Comprehensive reporting and data export

**Usage:**
```bash
python monitor_redis.py --interval 2.0 --duration 300
```

**Key Parameters:**
- `--interval`: Monitoring interval in seconds
- `--duration`: Monitoring duration in seconds
- `--output`: Output file for monitoring data

### 3. `ai_demonstration.py` - AI Prediction Accuracy Demo
Demonstrates AI prediction accuracy and system adaptation capabilities.

**Features:**
- Traffic pattern simulation
- Prediction accuracy calculation
- System adaptation monitoring
- Effectiveness scoring
- Visualization generation

**Usage:**
```bash
python ai_demonstration.py --duration 300 --visualize
```

**Key Parameters:**
- `--duration`: Demonstration duration in seconds
- `--visualize`: Generate visualization charts
- `--output-dir`: Output directory for results

### 4. `performance_benchmark.py` - Performance Benchmarking
Comprehensive performance testing and metrics collection.

**Features:**
- Latency testing under normal load
- Throughput capacity testing
- Stress testing with high concurrency
- System resource monitoring
- Detailed performance metrics

**Usage:**
```bash
python performance_benchmark.py --quick
```

**Key Parameters:**
- `--quick`: Run quick benchmark (reduced duration)
- `--output`: Output file for benchmark results

### 5. `run_load_test_suite.py` - Test Suite Orchestrator
Runs all load testing components together in a coordinated manner.

**Features:**
- Orchestrates all test scripts
- Service availability checking
- Dependency validation
- Consolidated result collection
- Summary report generation

**Usage:**
```bash
python run_load_test_suite.py --duration 10 --concurrent-users 50
```

**Key Parameters:**
- `--duration`: Test duration in minutes
- `--concurrent-users`: Number of concurrent users
- `--output-dir`: Output directory for all results
- `--skip-checks`: Skip dependency and service checks

## Installation and Setup

### 1. Install Dependencies
```bash
pip install -r requirements.txt
```

### 2. Verify System Requirements
Ensure the following services are running:
- API Gateway (default: http://localhost:8080)
- AI Service (default: http://localhost:8000)
- Redis (default: localhost:6379)
- All microservices (User, Product, Order services)

### 3. Check Service Health
```bash
# Check Gateway
curl http://localhost:8080/actuator/health

# Check AI Service
curl http://localhost:8000/health

# Check Redis
redis-cli ping
```

## Quick Start

### Run Complete Test Suite
```bash
# Run 10-minute comprehensive test with 50 concurrent users
python run_load_test_suite.py --duration 10 --concurrent-users 50

# Run quick test (5 minutes, 20 users)
python run_load_test_suite.py --duration 5 --concurrent-users 20 --output-dir quick_test_results
```

### Run Individual Tests

#### Basic Load Test
```bash
python load_test.py --requests 1000 --concurrent 25 --duration 180
```

#### AI Demonstration with Visualization
```bash
python ai_demonstration.py --duration 300 --visualize --output-dir ai_demo_results
```

#### Performance Benchmark
```bash
python performance_benchmark.py --output performance_results.json
```

#### Redis Monitoring Only
```bash
python monitor_redis.py --duration 300 --interval 1.0 --output redis_data.json
```

## Test Scenarios

### 1. Basic Functionality Test
- Duration: 5 minutes
- Users: 20 concurrent
- Focus: Basic system functionality and response times

```bash
python run_load_test_suite.py --duration 5 --concurrent-users 20
```

### 2. AI Prediction Validation
- Duration: 10 minutes
- Users: 50 concurrent
- Focus: AI prediction accuracy and system adaptation

```bash
python ai_demonstration.py --duration 600 --visualize
```

### 3. Rate Limiting Stress Test
- Duration: 15 minutes
- Users: 100 concurrent
- Focus: Rate limiting behavior under high load

```bash
python load_test.py --requests 5000 --concurrent 100 --duration 900 --monitor-ai
```

### 4. Performance Baseline
- Duration: Variable
- Focus: Establish performance baselines

```bash
python performance_benchmark.py
```

## Output and Results

### Result Files
All scripts generate detailed JSON result files:
- `load_test_results.json` - Load test metrics
- `ai_demonstration_results.json` - AI prediction analysis
- `performance_benchmark_results.json` - Performance metrics
- `redis_monitoring_data.json` - Rate limit monitoring data
- `consolidated_results.json` - Combined results (from suite)

### Visualizations
When `--visualize` is used:
- `ai_prediction_analysis.png` - Prediction accuracy charts
- `system_adaptation_timeline.png` - Rate limit change timeline

### Log Files
- `load_test.log` - Load test execution log
- `ai_demonstration.log` - AI demo execution log
- `performance_benchmark.log` - Benchmark execution log
- `redis_monitor.log` - Redis monitoring log

### Summary Reports
- `summary_report.txt` - Human-readable summary
- Console output with key metrics and results

## Interpreting Results

### Load Test Metrics
- **Requests/Second (RPS)**: System throughput
- **Response Time**: Latency metrics (avg, p95, p99)
- **Error Rate**: Percentage of failed requests
- **Rate Limited**: Requests blocked by rate limiting

### AI Prediction Metrics
- **Prediction Accuracy**: Percentage of accurate predictions
- **Confidence Score**: AI model confidence levels
- **System Adaptations**: Number of rate limit adjustments
- **Adaptation Effectiveness**: Success rate of adaptations

### Performance Metrics
- **Throughput**: Maximum sustainable RPS
- **Latency Distribution**: Response time percentiles
- **Resource Usage**: CPU and memory consumption
- **Scalability**: Performance under increasing load

### Rate Limiting Metrics
- **Token Bucket Usage**: Rate limit utilization
- **Dynamic Adjustments**: AI-driven rate limit changes
- **Effectiveness**: Rate limiting impact on system stability

## Troubleshooting

### Common Issues

#### 1. Connection Errors
```
Error: Connection refused
```
**Solution:** Verify all services are running and accessible

#### 2. Authentication Failures
```
Error: 401 Unauthorized
```
**Solution:** Check JWT token generation and validation

#### 3. Rate Limiting Issues
```
Error: 429 Too Many Requests
```
**Solution:** This is expected behavior; monitor rate limit adjustments

#### 4. Redis Connection Issues
```
Error: Redis connection failed
```
**Solution:** Verify Redis is running on localhost:6379

#### 5. Missing Dependencies
```
ModuleNotFoundError: No module named 'aiohttp'
```
**Solution:** Install dependencies with `pip install -r requirements.txt`

### Performance Tuning

#### For Higher Load
- Increase system resources (CPU, memory)
- Tune connection pool sizes
- Adjust rate limit thresholds
- Scale microservices horizontally

#### For Better Accuracy
- Increase test duration for more data
- Use more concurrent users
- Enable AI prediction monitoring
- Collect longer baseline periods

## Advanced Usage

### Custom Test Scenarios
Modify scripts to create custom test scenarios:

```python
# Custom endpoint testing
endpoints = [
    "/api/custom/endpoint1",
    "/api/custom/endpoint2"
]

# Custom traffic patterns
patterns = [
    {"name": "morning_rush", "rps": 100, "duration": 120},
    {"name": "lunch_peak", "rps": 150, "duration": 60},
    {"name": "evening_wind_down", "rps": 30, "duration": 180}
]
```

### Integration with CI/CD
Use scripts in automated testing pipelines:

```bash
# Performance regression testing
python performance_benchmark.py --quick --output ci_performance.json

# Validate performance thresholds
python -c "
import json
with open('ci_performance.json') as f:
    results = json.load(f)
    rps = results['benchmark_results']['summary_statistics']['peak_rps']
    assert rps > 100, f'Performance regression: {rps} RPS < 100 RPS'
"
```

### Monitoring Integration
Export metrics to monitoring systems:

```python
# Example: Export to Prometheus
def export_to_prometheus(metrics):
    # Implementation for Prometheus export
    pass

# Example: Send to InfluxDB
def send_to_influxdb(metrics):
    # Implementation for InfluxDB export
    pass
```

## Best Practices

1. **Start Small**: Begin with low concurrency and short duration
2. **Monitor Resources**: Watch system resources during tests
3. **Baseline First**: Establish baseline performance before optimization
4. **Gradual Increase**: Incrementally increase load to find limits
5. **Document Results**: Keep records of test configurations and results
6. **Regular Testing**: Run tests regularly to catch regressions
7. **Environment Consistency**: Use consistent test environments
8. **Data Analysis**: Analyze trends over multiple test runs

## Support and Maintenance

### Updating Scripts
- Modify endpoint lists for new API routes
- Adjust test parameters for different scenarios
- Update authentication methods as needed
- Add new metrics collection as required

### Extending Functionality
- Add new test scenarios
- Integrate with additional monitoring systems
- Implement custom visualization
- Add support for different authentication methods

For questions or issues, refer to the main project documentation or create an issue in the project repository.