#!/bin/bash

# Development startup script for Unix/Linux/macOS

echo "🚀 Starting API Manager Dashboard Development Environment"

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed or not in PATH"
    exit 1
fi

NODE_VERSION=$(node --version)
echo "✅ Node.js version: $NODE_VERSION"

# Start backend in background
echo "🔧 Starting backend server..."
cd backend && npm run dev &
BACKEND_PID=$!

# Wait a moment for backend to start
sleep 3

# Start frontend in background
echo "🎨 Starting frontend development server..."
cd ../frontend && npm run dev &
FRONTEND_PID=$!

echo "🎉 Development servers are starting!"
echo "📱 Frontend: http://localhost:3000"
echo "🔧 Backend: http://localhost:5000"
echo "📊 Health Check: http://localhost:5000/health"

# Test backend connection after a delay
sleep 5
echo "🧪 Testing backend connection..."
cd .. && node test-backend.js

# Keep script running and handle cleanup
trap "kill $BACKEND_PID $FRONTEND_PID" EXIT
wait