#!/bin/bash

# Intelligent API Gateway - Quick Start Script for Linux/Mac
# This script starts the entire system using Docker Compose

echo "🚀 Starting Intelligent API Gateway System..."

# Check if Docker is running
if ! docker version >/dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker first."
    exit 1
fi
echo "✅ Docker is running"

# Check if .env file exists
if [ ! -f ".env" ]; then
    echo "📝 Creating .env file from template..."
    cp .env.example .env
    echo "✅ .env file created. You may want to review and update the configuration."
fi

# Navigate to infra directory and start services
cd infra

echo "🔨 Building and starting all services..."
echo "⏳ This may take several minutes on first run..."

if docker-compose up --build -d; then
    echo "✅ All services started successfully!"
    
    echo ""
    echo "🌐 Service URLs:"
    echo "  Frontend:        http://localhost:3000"
    echo "  API Gateway:     http://localhost:8080"
    echo "  User Service:    http://localhost:8081"
    echo "  Product Service: http://localhost:8082"
    echo "  Order Service:   http://localhost:8083"
    echo "  AI Service:      http://localhost:8000"
    
    echo ""
    echo "🏗️  Infrastructure:"
    echo "  Redis:           localhost:6379"
    echo "  Kafka:           localhost:9092"
    echo "  User DB:         localhost:5432"
    echo "  Product DB:      localhost:5433"
    echo "  Order DB:        localhost:5434"
    
    echo ""
    echo "📋 Useful commands:"
    echo "  View logs:       docker-compose logs -f"
    echo "  Stop system:     docker-compose down"
    echo "  Check status:    docker-compose ps"
    
else
    echo "❌ Failed to start services. Check Docker Compose logs for details."
    docker-compose logs --tail=50
    exit 1
fi

# Return to original directory
cd ..