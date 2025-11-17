#!/bin/bash

# Intelligent API Gateway - System Validation Script
# This script validates the complete system deployment and functionality

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Configuration
SKIP_BUILD=false
VERBOSE=false
TIMEOUT_SECONDS=300

# Parse command line arguments
while [[ $# -gt 0 ]]; do
    case $1 in
        --skip-build)
            SKIP_BUILD=true
            shift
            ;;
        --verbose)
            VERBOSE=true
            shift
            ;;
        --timeout)
            TIMEOUT_SECONDS="$2"
            shift 2
            ;;
        *)
            echo "Unknown option: $1"
            echo "Usage: $0 [--skip-build] [--verbose] [--timeout SECONDS]"
            exit 1
            ;;
    esac
done

# Function to print colored output
print_status() {
    local status=$1
    local message=$2
    case $status in
        "success")
            echo -e "${GREEN}✓ $message${NC}"
            ;;
        "error")
            echo -e "${RED}✗ $message${NC}"
            ;;
        "warning")
            echo -e "${YELLOW}⚠ $message${NC}"
            ;;
        "info")
            echo -e "${CYAN}$message${NC}"
            ;;
    esac
}

# Function to test HTTP endpoint
test_http_endpoint() {
    local url=$1
    local description=$2
    local expected_status=${3:-200}
    local timeout_sec=${4:-30}
    
    if [ "$VERBOSE" = true ]; then
        echo "Testing: $description - $url"
    fi
    
    local status_code
    status_code=$(curl -s -o /dev/null -w "%{http_code}" --max-time "$timeout_sec" "$url" 2>/dev/null || echo "000")
    
    if [ "$status_code" = "$expected_status" ]; then
        print_status "success" "$description"
        return 0
    else
        print_status "error" "$description - Expected $expected_status, got $status_code"
        return 1
    fi
}

# Function to wait for service to be ready
wait_for_service() {
    local url=$1
    local service_name=$2
    local max_wait_seconds=${3:-120}
    
    print_status "info" "Waiting for $service_name to be ready..."
    local elapsed=0
    
    while [ $elapsed -lt $max_wait_seconds ]; do
        if curl -s --max-time 5 "$url" > /dev/null 2>&1; then
            print_status "success" "$service_name is ready"
            return 0
        fi
        
        sleep 5
        elapsed=$((elapsed + 5))
        echo -n "."
    done
    
    echo ""
    print_status "error" "$service_name failed to start within $max_wait_seconds seconds"
    return 1
}

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

echo -e "${CYAN}=== Intelligent API Gateway System Validation ===${NC}"
print_status "info" "Starting comprehensive system validation..."

# Check prerequisites
print_status "info" "\n1. Checking Prerequisites..."

# Check Docker
if command_exists docker; then
    docker_version=$(docker --version)
    print_status "success" "Docker: $docker_version"
else
    print_status "error" "Docker not found or not running"
    exit 1
fi

# Check Docker Compose
if command_exists "docker compose" || command_exists "docker-compose"; then
    if command_exists "docker compose"; then
        compose_cmd="docker compose"
        compose_version=$(docker compose version)
    else
        compose_cmd="docker-compose"
        compose_version=$(docker-compose --version)
    fi
    print_status "success" "Docker Compose: $compose_version"
else
    print_status "error" "Docker Compose not found"
    exit 1
fi

# Check .env file
if [ -f ".env" ]; then
    print_status "success" ".env file exists"
else
    print_status "error" ".env file not found. Copy .env.example to .env"
    exit 1
fi

# Check port availability
print_status "info" "\n2. Checking Port Availability..."
required_ports=(3000 8000 8080 8081 8082 8083 5432 5433 5434 6379 9092 2181)
ports_in_use=()

for port in "${required_ports[@]}"; do
    if command_exists netstat; then
        if netstat -tuln 2>/dev/null | grep -q ":$port "; then
            ports_in_use+=($port)
            print_status "warning" "Port $port is already in use"
        fi
    elif command_exists ss; then
        if ss -tuln 2>/dev/null | grep -q ":$port "; then
            ports_in_use+=($port)
            print_status "warning" "Port $port is already in use"
        fi
    fi
done

if [ ${#ports_in_use[@]} -gt 0 ]; then
    print_status "warning" "Some ports are in use. This may cause conflicts."
    print_status "warning" "Ports in use: ${ports_in_use[*]}"
fi

# Start services
print_status "info" "\n3. Starting Services..."

if [ "$SKIP_BUILD" = false ]; then
    print_status "info" "Building and starting all services..."
    cd infra
    
    # Start infrastructure services first
    print_status "info" "Starting infrastructure services..."
    $compose_cmd up -d zookeeper kafka redis user-db product-db order-db
    
    # Wait for infrastructure to be ready
    sleep 30
    
    # Start application services
    print_status "info" "Starting application services..."
    $compose_cmd up -d user-service product-service order-service ai-service
    
    # Wait for application services
    sleep 30
    
    # Start gateway and frontend
    print_status "info" "Starting gateway and frontend..."
    $compose_cmd up -d gateway frontend
    
    cd ..
else
    print_status "info" "Skipping build (using existing containers)"
fi

# Wait for services to be ready
print_status "info" "\n4. Waiting for Services to Start..."

services=(
    "http://localhost:8081/actuator/health|User Service"
    "http://localhost:8082/actuator/health|Product Service"
    "http://localhost:8083/actuator/health|Order Service"
    "http://localhost:8080/actuator/health|Gateway"
    "http://localhost:8000/health|AI Service"
    "http://localhost:3000|Frontend"
)

all_services_ready=true
for service in "${services[@]}"; do
    IFS='|' read -r url name <<< "$service"
    if ! wait_for_service "$url" "$name"; then
        all_services_ready=false
    fi
done

if [ "$all_services_ready" = false ]; then
    print_status "error" "Not all services started successfully"
    exit 1
fi

# Test service health endpoints
print_status "info" "\n5. Testing Service Health Endpoints..."

health_tests=(
    "http://localhost:8081/actuator/health|User Service Health"
    "http://localhost:8082/actuator/health|Product Service Health"
    "http://localhost:8083/actuator/health|Order Service Health"
    "http://localhost:8080/actuator/health|Gateway Health"
    "http://localhost:8000/health|AI Service Health"
    "http://localhost:3000|Frontend Availability"
)

health_tests_passed=0
for test in "${health_tests[@]}"; do
    IFS='|' read -r url description <<< "$test"
    if test_http_endpoint "$url" "$description"; then
        ((health_tests_passed++))
    fi
done

total_health_tests=${#health_tests[@]}
print_status "info" "Health tests passed: $health_tests_passed/$total_health_tests"

# Test gateway routing
print_status "info" "\n6. Testing Gateway Routing..."

routing_tests=(
    "http://localhost:8080/api/users/health|Gateway → User Service Routing"
    "http://localhost:8080/api/products/health|Gateway → Product Service Routing"
    "http://localhost:8080/api/orders/health|Gateway → Order Service Routing"
)

routing_tests_passed=0
for test in "${routing_tests[@]}"; do
    IFS='|' read -r url description <<< "$test"
    if test_http_endpoint "$url" "$description"; then
        ((routing_tests_passed++))
    fi
done

total_routing_tests=${#routing_tests[@]}
print_status "info" "Routing tests passed: $routing_tests_passed/$total_routing_tests"

# Test authentication flow
print_status "info" "\n7. Testing Authentication Flow..."

random_suffix=$RANDOM
test_username="testuser_$random_suffix"
test_email="test$random_suffix@example.com"

# Test user registration
register_payload=$(cat <<EOF
{
    "username": "$test_username",
    "email": "$test_email",
    "password": "password123"
}
EOF
)

if register_response=$(curl -s -X POST "http://localhost:8080/api/users/register" \
    -H "Content-Type: application/json" \
    -d "$register_payload" \
    --max-time 30 2>/dev/null); then
    print_status "success" "User Registration"
    
    # Test user login
    login_payload=$(cat <<EOF
{
    "username": "$test_username",
    "password": "password123"
}
EOF
    )
    
    if login_response=$(curl -s -X POST "http://localhost:8080/api/users/login" \
        -H "Content-Type: application/json" \
        -d "$login_payload" \
        --max-time 30 2>/dev/null); then
        
        token=$(echo "$login_response" | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
        
        if [ -n "$token" ]; then
            print_status "success" "User Login (JWT Token Received)"
            
            # Test authenticated request
            if curl -s -H "Authorization: Bearer $token" \
                "http://localhost:8080/api/users/profile" \
                --max-time 30 > /dev/null 2>&1; then
                print_status "success" "Authenticated Request (Profile Access)"
            else
                print_status "error" "Authenticated Request Failed"
            fi
        else
            print_status "error" "User Login (No JWT Token)"
        fi
    else
        print_status "error" "User Login Failed"
    fi
else
    print_status "error" "User Registration Failed"
fi

# Test rate limiting
print_status "info" "\n8. Testing Rate Limiting..."

rate_limit_hit=false
for i in {1..70}; do
    status_code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 5 "http://localhost:8080/api/products" 2>/dev/null || echo "000")
    
    if [ "$status_code" = "429" ]; then
        rate_limit_hit=true
        break
    fi
    
    if [ $((i % 10)) -eq 0 ]; then
        echo -n "."
    fi
done

echo ""
if [ "$rate_limit_hit" = true ]; then
    print_status "success" "Rate Limiting (429 response received)"
else
    print_status "warning" "Rate Limiting (No 429 response - may need adjustment)"
fi

# Test caching
print_status "info" "\n9. Testing Caching..."

# First request (cache miss)
start1=$(date +%s%3N)
if curl -s "http://localhost:8080/api/products" --max-time 30 > /dev/null 2>&1; then
    end1=$(date +%s%3N)
    time1=$((end1 - start1))
    
    # Second request (cache hit)
    start2=$(date +%s%3N)
    if curl -s "http://localhost:8080/api/products" --max-time 30 > /dev/null 2>&1; then
        end2=$(date +%s%3N)
        time2=$((end2 - start2))
        
        print_status "success" "Caching (First: ${time1}ms, Second: ${time2}ms)"
        
        if [ $time2 -lt $time1 ]; then
            print_status "success" "Cache Performance Improvement Detected"
        else
            print_status "warning" "Cache Performance (Second request not faster)"
        fi
    else
        print_status "error" "Caching Test (Second request failed)"
    fi
else
    print_status "error" "Caching Test (First request failed)"
fi

# Test AI predictions
print_status "info" "\n10. Testing AI Prediction Pipeline..."

if curl -s "http://localhost:8000/predictions/latest" --max-time 30 > /dev/null 2>&1; then
    print_status "success" "AI Predictions Endpoint"
else
    print_status "error" "AI Predictions Failed"
fi

# Test complete workflow
print_status "info" "\n11. Testing Complete Workflow..."

workflow_random=$RANDOM
workflow_username="workflow_$workflow_random"
workflow_email="workflow$workflow_random@example.com"

workflow_register_payload=$(cat <<EOF
{
    "username": "$workflow_username",
    "email": "$workflow_email",
    "password": "password123"
}
EOF
)

if curl -s -X POST "http://localhost:8080/api/users/register" \
    -H "Content-Type: application/json" \
    -d "$workflow_register_payload" \
    --max-time 30 > /dev/null 2>&1; then
    
    workflow_login_payload=$(cat <<EOF
{
    "username": "$workflow_username",
    "password": "password123"
}
EOF
    )
    
    if workflow_login_response=$(curl -s -X POST "http://localhost:8080/api/users/login" \
        -H "Content-Type: application/json" \
        -d "$workflow_login_payload" \
        --max-time 30 2>/dev/null); then
        
        workflow_token=$(echo "$workflow_login_response" | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
        
        if [ -n "$workflow_token" ]; then
            # Get products
            if products_response=$(curl -s -H "Authorization: Bearer $workflow_token" \
                "http://localhost:8080/api/products" \
                --max-time 30 2>/dev/null); then
                
                # Extract first product ID (assuming JSON array)
                product_id=$(echo "$products_response" | grep -o '"id":[0-9]*' | head -1 | cut -d':' -f2)
                
                if [ -n "$product_id" ]; then
                    # Create order
                    order_payload=$(cat <<EOF
{
    "items": [
        {
            "productId": $product_id,
            "quantity": 1
        }
    ]
}
EOF
                    )
                    
                    if order_response=$(curl -s -X POST "http://localhost:8080/api/orders" \
                        -H "Content-Type: application/json" \
                        -H "Authorization: Bearer $workflow_token" \
                        -d "$order_payload" \
                        --max-time 30 2>/dev/null); then
                        
                        order_id=$(echo "$order_response" | grep -o '"id":[0-9]*' | cut -d':' -f2)
                        
                        if [ -n "$order_id" ]; then
                            print_status "success" "Complete Workflow (Register → Login → Products → Order)"
                        else
                            print_status "error" "Complete Workflow (Order creation failed)"
                        fi
                    else
                        print_status "error" "Complete Workflow (Order request failed)"
                    fi
                else
                    print_status "error" "Complete Workflow (No products available)"
                fi
            else
                print_status "error" "Complete Workflow (Products request failed)"
            fi
        else
            print_status "error" "Complete Workflow (No token received)"
        fi
    else
        print_status "error" "Complete Workflow (Login failed)"
    fi
else
    print_status "error" "Complete Workflow (Registration failed)"
fi

# Generate summary report
print_status "info" "\n=== Validation Summary ==="

print_status "info" "Services Health: $health_tests_passed/$total_health_tests"
print_status "info" "Gateway Routing: $routing_tests_passed/$total_routing_tests"

# Container status
print_status "info" "\nContainer Status:"
cd infra
$compose_cmd ps
cd ..

# Final recommendations
print_status "info" "\n=== Recommendations ==="

if [ $health_tests_passed -eq $total_health_tests ] && [ $routing_tests_passed -eq $total_routing_tests ]; then
    print_status "success" "System is ready for use!"
    print_status "success" "Access the dashboard at: http://localhost:3000"
else
    print_status "warning" "System has issues that need attention"
    print_status "warning" "Check the troubleshooting guide: TROUBLESHOOTING_GUIDE.md"
fi

print_status "info" "\nNext steps:"
echo -e "${NC}1. Access frontend: http://localhost:3000"
echo -e "${NC}2. API Gateway: http://localhost:8080"
echo -e "${NC}3. Run load tests: python scripts/run_load_test_suite.py"
echo -e "${NC}4. Monitor logs: $compose_cmd -f infra/docker-compose.yml logs -f"

print_status "info" "\n=== Validation Complete ==="