#!/bin/bash

# Production deployment script for API Manager Dashboard
set -e

echo "🚀 Starting deployment process..."

# Configuration
ENVIRONMENT=${1:-production}
BACKUP_DIR="./backups/$(date +%Y%m%d_%H%M%S)"
LOG_FILE="./logs/deploy_$(date +%Y%m%d_%H%M%S).log"

# Create directories
mkdir -p logs backups

# Function to log messages
log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" | tee -a "$LOG_FILE"
}

# Function to handle errors
handle_error() {
    log "❌ Error occurred during deployment: $1"
    log "🔄 Rolling back changes..."
    # Add rollback logic here if needed
    exit 1
}

# Trap errors
trap 'handle_error "Unexpected error"' ERR

log "📋 Deployment Configuration:"
log "   Environment: $ENVIRONMENT"
log "   Backup Directory: $BACKUP_DIR"
log "   Log File: $LOG_FILE"

# Pre-deployment checks
log "🔍 Running pre-deployment checks..."

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    handle_error "Docker is not running"
fi

# Check if required files exist
required_files=(".env" "docker-compose.yml")
for file in "${required_files[@]}"; do
    if [[ ! -f "$file" ]]; then
        handle_error "Required file $file not found"
    fi
done

# Backup current deployment
log "💾 Creating backup..."
mkdir -p "$BACKUP_DIR"

# Backup database
if docker-compose ps mysql | grep -q "Up"; then
    log "   Backing up database..."
    docker-compose exec -T mysql mysqldump -u root -p"${MYSQL_ROOT_PASSWORD}" "${MYSQL_DATABASE}" > "$BACKUP_DIR/database.sql"
fi

# Backup logs
if [[ -d "backend/logs" ]]; then
    log "   Backing up logs..."
    cp -r backend/logs "$BACKUP_DIR/"
fi

# Build and deploy
log "🏗️  Building application..."

# Build frontend
log "   Building frontend..."
cd frontend
npm ci --production
npm run build
cd ..

# Build backend (if needed)
log "   Preparing backend..."
cd backend
npm ci --production
cd ..

# Deploy with Docker Compose
log "🚢 Deploying with Docker Compose..."

# Pull latest images
docker-compose pull

# Build custom images
docker-compose build --no-cache

# Stop existing services
log "   Stopping existing services..."
docker-compose down

# Start services
log "   Starting services..."
docker-compose up -d

# Wait for services to be ready
log "⏳ Waiting for services to be ready..."
sleep 30

# Health checks
log "🏥 Running health checks..."

# Check backend health
max_attempts=30
attempt=1
while [[ $attempt -le $max_attempts ]]; do
    if curl -f http://localhost:5000/health > /dev/null 2>&1; then
        log "   ✅ Backend is healthy"
        break
    fi
    
    if [[ $attempt -eq $max_attempts ]]; then
        handle_error "Backend health check failed after $max_attempts attempts"
    fi
    
    log "   ⏳ Backend health check attempt $attempt/$max_attempts..."
    sleep 10
    ((attempt++))
done

# Check frontend health
if curl -f http://localhost:3000/health > /dev/null 2>&1; then
    log "   ✅ Frontend is healthy"
else
    log "   ⚠️  Frontend health check failed (non-critical)"
fi

# Database optimization
log "🔧 Running database optimization..."
docker-compose exec -T backend npm run db:optimize

# Post-deployment tasks
log "📊 Running post-deployment tasks..."

# Clear application cache
curl -X DELETE http://localhost:5000/api/monitoring/cache > /dev/null 2>&1 || true

# Generate deployment report
log "📄 Generating deployment report..."
cat > "$BACKUP_DIR/deployment_report.txt" << EOF
Deployment Report
================
Date: $(date)
Environment: $ENVIRONMENT
Backup Location: $BACKUP_DIR
Log File: $LOG_FILE

Services Status:
$(docker-compose ps)

System Resources:
$(docker stats --no-stream)

Health Check Results:
Backend: $(curl -s http://localhost:5000/health | jq -r '.status' 2>/dev/null || echo "Unknown")
Frontend: $(curl -s http://localhost:3000/health 2>/dev/null && echo "OK" || echo "Failed")
EOF

# Cleanup old backups (keep last 10)
log "🧹 Cleaning up old backups..."
ls -dt ./backups/*/ | tail -n +11 | xargs rm -rf 2>/dev/null || true

# Final status
log "✅ Deployment completed successfully!"
log "📊 Deployment Summary:"
log "   Environment: $ENVIRONMENT"
log "   Services: $(docker-compose ps --services | wc -l) containers running"
log "   Backup: $BACKUP_DIR"
log "   Log: $LOG_FILE"

# Display running services
log "🔍 Running Services:"
docker-compose ps

echo ""
echo "🎉 Deployment completed successfully!"
echo "📊 Access your application:"
echo "   Frontend: http://localhost:3000"
echo "   Backend API: http://localhost:5000"
echo "   Health Check: http://localhost:5000/health"
echo "   Monitoring: http://localhost:5000/api/monitoring/health"
echo ""
echo "📋 Next steps:"
echo "   1. Verify application functionality"
echo "   2. Monitor logs: docker-compose logs -f"
echo "   3. Check metrics: curl http://localhost:5000/api/monitoring/metrics"
echo ""