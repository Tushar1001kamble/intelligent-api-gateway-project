#!/bin/bash

# Integration Test Runner Script for Linux/Mac
# This script helps run the comprehensive integration tests

set -e

# Default values
TEST_CLASS="all"
SKIP_SERVICE_CHECK=false
VERBOSE=false

# Parse command line arguments
while [[ $# -gt 0 ]]; do
    case $1 in
        --test-class)
            TEST_CLASS="$2"
            shift 2
            ;;
        --skip-service-check)
            SKIP_SERVICE_CHECK=true
            shift
            ;;
        --verbose)
            VERBOSE=true
            shift
            ;;
        -h|--help)
            echo "Usage: $0 [OPTIONS]"
            echo "Options:"
            echo "  --test-class CLASS        Test class to run (all, comprehensive, load, prediction, suite)"
            echo "  --skip-service-check      Skip service health checks"
            echo "  --verbose                 Enable verbose output"
            echo "  -h, --help               Show this help message"
            exit 0
            ;;
        *)
            echo "Unknown option: $1"
            exit 1
            ;;
    esac
done

echo "=== Intelligent API Gateway Integration Test Runner ==="

# Function to check if a service is running
check_service_health() {
    local url=$1
    local service_name=$2
    
    if curl -s -f "$url" > /dev/null 2>&1; then
        local status=$(curl -s "$url" | jq -r '.status' 2>/dev/null || echo "UNKNOWN")
        if [ "$status" = "UP" ]; then
            echo "✓ $service_name is healthy"
            return 0
        else
            echo "✗ $service_name is not healthy: $status"
            return 1
        fi
    else
        echo "✗ $service_name is not accessible at $url"
        return 1
    fi
}

# Check service health unless skipped
if [ "$SKIP_SERVICE_CHECK" = false ]; then
    echo
    echo "Checking service health..."
    
    services=(
        "Gateway:http://localhost:8080/actuator/health"
        "User Service:http://localhost:8081/actuator/health"
        "Product Service:http://localhost:8082/actuator/health"
        "Order Service:http://localhost:8083/actuator/health"
    )
    
    all_healthy=true
    for service in "${services[@]}"; do
        IFS=':' read -r name url <<< "$service"
        if ! check_service_health "$url" "$name"; then
            all_healthy=false
        fi
    done
    
    if [ "$all_healthy" = false ]; then
        echo
        echo "Warning: Some services are not healthy. Tests may fail."
        echo "To skip this check, use the --skip-service-check flag."
        echo
        read -p "Do you want to continue anyway? (y/N): " -n 1 -r
        echo
        if [[ ! $REPLY =~ ^[Yy]$ ]]; then
            echo "Exiting..."
            exit 1
        fi
    else
        echo "All services are healthy!"
    fi
fi

# Determine which tests to run
test_command="./mvnw test"
verbose_flag=""
if [ "$VERBOSE" = false ]; then
    verbose_flag="-q"
fi

case "${TEST_CLASS,,}" in
    "all")
        echo
        echo "Running all integration tests..."
        test_command+=" -Dtest=\"com.apigateway.integration.**\" $verbose_flag"
        ;;
    "comprehensive")
        echo
        echo "Running comprehensive integration tests..."
        test_command+=" -Dtest=ComprehensiveIntegrationTest $verbose_flag"
        ;;
    "load")
        echo
        echo "Running load testing integration tests..."
        test_command+=" -Dtest=LoadTestingIntegrationTest $verbose_flag"
        ;;
    "prediction")
        echo
        echo "Running prediction integration tests..."
        test_command+=" -Dtest=PredictionIntegrationTest $verbose_flag"
        ;;
    "suite")
        echo
        echo "Running integration test suite..."
        test_command+=" -Dtest=IntegrationTestSuite $verbose_flag"
        ;;
    *)
        echo
        echo "Running specific test class: $TEST_CLASS..."
        test_command+=" -Dtest=$TEST_CLASS $verbose_flag"
        ;;
esac

# Run the tests
echo
echo "Executing: $test_command"
echo "=========================================="
echo

start_time=$(date +%s)
eval $test_command
exit_code=$?
end_time=$(date +%s)
duration=$((end_time - start_time))

echo
echo "=========================================="
if [ $exit_code -eq 0 ]; then
    echo "✓ Integration tests completed successfully!"
else
    echo "✗ Integration tests failed with exit code: $exit_code"
fi

echo "Test duration: ${duration} seconds"

# Usage information
echo
echo "Usage examples:"
echo "  ./run-integration-tests.sh                                    # Run all tests"
echo "  ./run-integration-tests.sh --test-class comprehensive         # Run comprehensive tests"
echo "  ./run-integration-tests.sh --test-class load                  # Run load tests"
echo "  ./run-integration-tests.sh --skip-service-check               # Skip health checks"
echo "  ./run-integration-tests.sh --verbose                          # Verbose output"

exit $exit_code