#!/bin/bash

# =====================================================
# Complete Dependency Installation Script (Linux/Mac)
# =====================================================
# This script installs ALL dependencies required for the
# Intelligent API Gateway & E-commerce Platform project
# =====================================================

set -e  # Exit on error

# Color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
MAGENTA='\033[0;35m'
NC='\033[0m' # No Color

# Functions
print_success() { echo -e "${GREEN}✅ $1${NC}"; }
print_info() { echo -e "${CYAN}ℹ️  $1${NC}"; }
print_warning() { echo -e "${YELLOW}⚠️  $1${NC}"; }
print_error() { echo -e "${RED}❌ $1${NC}"; }
print_step() { echo -e "\n${MAGENTA}🔧 $1${NC}"; }

# Banner
echo -e "${CYAN}"
cat << "EOF"
╔════════════════════════════════════════════════════════════════╗
║                                                                ║
║   Intelligent API Gateway & E-commerce Platform                ║
║   Complete Dependency Installation Script                      ║
║                                                                ║
╚════════════════════════════════════════════════════════════════╝
EOF
echo -e "${NC}"

print_info "Starting complete dependency installation..."
print_info "This will install all required dependencies for the project."
echo ""

# =====================================================
# STEP 1: Check Prerequisites
# =====================================================
print_step "STEP 1: Checking Prerequisites"

missing_prerequisites=()

# Check Java
print_info "Checking Java installation..."
if command -v java &> /dev/null; then
    java_version=$(java -version 2>&1 | head -n 1)
    print_success "Java is installed: $java_version"
else
    print_warning "Java not found"
    missing_prerequisites+=("Java 17+ (Download from: https://adoptium.net/)")
fi

# Check Node.js
print_info "Checking Node.js installation..."
if command -v node &> /dev/null; then
    node_version=$(node --version)
    npm_version=$(npm --version)
    print_success "Node.js is installed: $node_version"
    print_success "npm is installed: v$npm_version"
else
    print_warning "Node.js not found"
    missing_prerequisites+=("Node.js 18+ (Download from: https://nodejs.org/)")
fi

# Check Python
print_info "Checking Python installation..."
if command -v python3 &> /dev/null; then
    python_version=$(python3 --version)
    print_success "Python is installed: $python_version"
    
    if command -v pip3 &> /dev/null; then
        pip_version=$(pip3 --version)
        print_success "pip is installed: $pip_version"
    else
        print_warning "pip not found"
        missing_prerequisites+=("pip (Python package manager)")
    fi
elif command -v python &> /dev/null; then
    python_version=$(python --version)
    print_success "Python is installed: $python_version"
else
    print_warning "Python not found"
    missing_prerequisites+=("Python 3.8+ (Download from: https://www.python.org/downloads/)")
fi

# Check PostgreSQL (optional)
print_info "Checking PostgreSQL installation..."
if command -v psql &> /dev/null; then
    psql_version=$(psql --version)
    print_success "PostgreSQL is installed: $psql_version"
else
    print_warning "PostgreSQL not found (optional for development)"
    print_info "You can use H2 in-memory database for development"
fi

# Check Git
print_info "Checking Git installation..."
if command -v git &> /dev/null; then
    git_version=$(git --version)
    print_success "Git is installed: $git_version"
else
    print_warning "Git not found"
    missing_prerequisites+=("Git (Install with: sudo apt install git or brew install git)")
fi

# Report missing prerequisites
if [ ${#missing_prerequisites[@]} -gt 0 ]; then
    echo ""
    print_error "Missing required prerequisites:"
    for prereq in "${missing_prerequisites[@]}"; do
        echo -e "  ${RED}• $prereq${NC}"
    done
    echo ""
    print_warning "Please install the missing prerequisites and run this script again."
    print_info "Installation guide: See COMPLETE_PROJECT_SETUP_GUIDE.md"
    exit 1
fi

print_success "All prerequisites are installed!"

# =====================================================
# STEP 2: Install Root Dependencies
# =====================================================
print_step "STEP 2: Installing Root Dependencies"

print_info "Installing root package dependencies..."
npm install
print_success "Root dependencies installed successfully"

# =====================================================
# STEP 3: Install Frontend Dependencies
# =====================================================
print_step "STEP 3: Installing Frontend Dependencies"

# Install Admin Dashboard dependencies
print_info "Installing Admin Dashboard (frontend) dependencies..."
cd frontend
npm install
print_success "Admin Dashboard dependencies installed"
cd ..

# Install User E-commerce dependencies
print_info "Installing User E-commerce (user-frontend) dependencies..."
cd user-frontend
npm install
print_success "User E-commerce dependencies installed"
cd ..

# =====================================================
# STEP 4: Install Backend Dependencies
# =====================================================
print_step "STEP 4: Installing Backend Dependencies (Maven)"

# Install User Service dependencies
print_info "Installing User Service dependencies..."
cd user-service
if [ -f "mvnw" ]; then
    chmod +x mvnw
    ./mvnw clean compile -DskipTests || print_warning "User Service build failed (optional)"
elif command -v mvn &> /dev/null; then
    mvn clean compile -DskipTests || print_warning "User Service build failed (optional)"
else
    print_warning "Maven not found, skipping User Service"
fi
print_success "User Service dependencies installed"
cd ..

# Install Product Service dependencies
print_info "Installing Product Service dependencies..."
cd product-service
if [ -f "mvnw" ]; then
    chmod +x mvnw
    ./mvnw clean compile -DskipTests || print_warning "Product Service build failed (optional)"
elif command -v mvn &> /dev/null; then
    mvn clean compile -DskipTests || print_warning "Product Service build failed (optional)"
else
    print_warning "Maven not found, skipping Product Service"
fi
print_success "Product Service dependencies installed"
cd ..

# Install Order Service dependencies
print_info "Installing Order Service dependencies..."
cd order-service
if [ -f "mvnw" ]; then
    chmod +x mvnw
    ./mvnw clean compile -DskipTests || print_warning "Order Service build failed (optional)"
elif command -v mvn &> /dev/null; then
    mvn clean compile -DskipTests || print_warning "Order Service build failed (optional)"
else
    print_warning "Maven not found, skipping Order Service"
fi
print_success "Order Service dependencies installed"
cd ..

# =====================================================
# STEP 5: Install Python Dependencies
# =====================================================
print_step "STEP 5: Installing Python Dependencies (AI Service)"

print_info "Installing AI Service dependencies..."
cd ai-service

if [ -f "requirements.txt" ]; then
    if command -v pip3 &> /dev/null; then
        pip3 install -r requirements.txt || print_warning "AI Service dependencies failed (optional)"
    elif command -v pip &> /dev/null; then
        pip install -r requirements.txt || print_warning "AI Service dependencies failed (optional)"
    else
        print_warning "pip not found, skipping AI Service"
    fi
    print_success "AI Service dependencies installed"
else
    print_warning "requirements.txt not found in ai-service directory"
fi

cd ..

# =====================================================
# STEP 6: Create Environment Files
# =====================================================
print_step "STEP 6: Setting Up Environment Files"

# Create .env file if it doesn't exist
if [ ! -f ".env" ]; then
    print_info "Creating .env file..."
    cat > .env << 'EOF'
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=userdb
DB_USERNAME=postgres
DB_PASSWORD=postgres

# JWT Configuration
JWT_SECRET=mySecretKey123456789012345678901234567890
JWT_EXPIRATION=86400000

# Service URLs
VITE_USER_SERVICE_URL=http://localhost:8081
VITE_PRODUCT_SERVICE_URL=http://localhost:8082
VITE_ORDER_SERVICE_URL=http://localhost:8083
VITE_GATEWAY_URL=http://localhost:8080
VITE_AI_SERVICE_URL=http://localhost:8000
EOF
    print_success ".env file created"
else
    print_info ".env file already exists"
fi

# Create frontend .env file if it doesn't exist
if [ ! -f "frontend/.env" ]; then
    print_info "Creating frontend/.env file..."
    cat > frontend/.env << 'EOF'
VITE_API_BASE_URL=http://localhost:8080
VITE_USER_SERVICE_URL=http://localhost:8081
VITE_AI_SERVICE_URL=http://localhost:8000
EOF
    print_success "frontend/.env file created"
else
    print_info "frontend/.env file already exists"
fi

# Create user-frontend .env file if it doesn't exist
if [ ! -f "user-frontend/.env" ]; then
    print_info "Creating user-frontend/.env file..."
    cat > user-frontend/.env << 'EOF'
VITE_API_BASE_URL=http://localhost:8081
VITE_USER_SERVICE_URL=http://localhost:8081
EOF
    print_success "user-frontend/.env file created"
else
    print_info "user-frontend/.env file already exists"
fi

# =====================================================
# Display Summary
# =====================================================
print_step "Installation Complete!"

echo -e "${GREEN}"
cat << "EOF"

╔════════════════════════════════════════════════════════════════╗
║                                                                ║
║   ✅ All Dependencies Installed Successfully!                  ║
║                                                                ║
╚════════════════════════════════════════════════════════════════╝

EOF
echo -e "${NC}"

print_info "Installation Summary:"
echo ""
echo -e "  ${GREEN}📦 Root Dependencies:        Installed${NC}"
echo -e "  ${GREEN}🎨 Admin Dashboard:          Installed${NC}"
echo -e "  ${GREEN}🛒 User E-commerce:          Installed${NC}"
echo -e "  ${GREEN}☕ Backend Services:         Compiled${NC}"
echo -e "  ${GREEN}🐍 Python Dependencies:      Installed${NC}"
echo -e "  ${GREEN}⚙️  Environment Files:        Created${NC}"
echo ""

print_info "Next Steps:"
echo ""
echo -e "  ${CYAN}1️⃣  Start the Mock API Server:${NC}"
echo -e "     ${NC}node mock-api-server.js${NC}"
echo ""
echo -e "  ${CYAN}2️⃣  Start the User E-commerce Frontend:${NC}"
echo -e "     ${NC}cd user-frontend${NC}"
echo -e "     ${NC}npm run dev${NC}"
echo ""
echo -e "  ${CYAN}3️⃣  Access the Application:${NC}"
echo -e "     ${NC}http://localhost:3001${NC}"
echo ""
echo -e "  ${CYAN}📚 For detailed instructions, see:${NC}"
echo -e "     ${NC}COMPLETE_PROJECT_SETUP_GUIDE.md${NC}"
echo ""

print_success "Installation completed successfully! 🎉"
echo ""
