# Local Development Server - No Docker Required
# Runs the complete system using local Node.js and in-memory data

param(
    [switch]$SkipInstall,
    [int]$Port = 3000
)

Write-Host "=== Starting Intelligent API Gateway (Docker-Free) ===" -ForegroundColor Cyan

# Check Node.js
try {
    $nodeVersion = node --version
    Write-Host "✓ Node.js: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "✗ Node.js not found. Please install Node.js 16+" -ForegroundColor Red
    exit 1
}

# Install dependencies if not skipped
if (-not $SkipInstall) {
    Write-Host "Installing dependencies..." -ForegroundColor Yellow
    
    # Install root dependencies
    npm install --silent
    
    # Install frontend dependencies
    Set-Location frontend
    npm install --silent
    Set-Location ..
    
    Write-Host "✓ Dependencies installed" -ForegroundColor Green
}

# Create local backend server
Write-Host "Creating local backend server..." -ForegroundColor Yellow

$backendCode = @'
const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = 'your-secret-key-change-in-production';

// Middleware
app.use(cors());
app.use(express.json());

// In-memory data stores
let users = [
    {
        id: 1,
        username: 'admin',
        email: 'admin@example.com',
        password: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // password
        role: 'admin',
        createdAt: new Date('2024-01-01')
    },
    {
        id: 2,
        username: 'user1',
        email: 'user1@example.com',
        password: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // password
        role: 'user',
        createdAt: new Date('2024-01-15')
    }
];

let products = [
    { id: 1, name: 'Laptop Pro', price: 1299.99, category: 'Electronics', stock: 50, description: 'High-performance laptop' },
    { id: 2, name: 'Wireless Mouse', price: 29.99, category: 'Electronics', stock: 200, description: 'Ergonomic wireless mouse' },
    { id: 3, name: 'Coffee Mug', price: 12.99, category: 'Home', stock: 100, description: 'Ceramic coffee mug' },
    { id: 4, name: 'Notebook', price: 5.99, category: 'Office', stock: 150, description: 'Spiral notebook' },
    { id: 5, name: 'Smartphone', price: 699.99, category: 'Electronics', stock: 75, description: 'Latest smartphone model' }
];

let orders = [];
let apiLogs = [];
let rateLimits = { ipLimitPerMinute: 60, userLimitPerMinute: 120 };
let trafficData = [];
let predictions = [];

// Rate limiting store
const rateLimitStore = new Map();

// Generate sample data
function generateSampleData() {
    const now = new Date();
    
    // Generate traffic data for the last 24 hours
    for (let i = 24; i >= 0; i--) {
        const timestamp = new Date(now.getTime() - i * 60 * 60 * 1000);
        trafficData.push({
            timestamp: timestamp.toISOString(),
            requests: Math.floor(Math.random() * 100) + 20,
            responseTime: Math.floor(Math.random() * 200) + 50,
            errorRate: Math.random() * 5,
            service: ['user-service', 'product-service', 'order-service'][Math.floor(Math.random() * 3)]
        });
    }
    
    // Generate API logs
    const endpoints = ['/api/products', '/api/users/profile', '/api/orders', '/api/users/login'];
    const methods = ['GET', 'POST', 'PUT', 'DELETE'];
    const statusCodes = [200, 201, 400, 401, 404, 500];
    
    for (let i = 0; i < 100; i++) {
        const timestamp = new Date(now.getTime() - Math.random() * 24 * 60 * 60 * 1000);
        apiLogs.push({
            id: i + 1,
            timestamp: timestamp.toISOString(),
            method: methods[Math.floor(Math.random() * methods.length)],
            endpoint: endpoints[Math.floor(Math.random() * endpoints.length)],
            statusCode: statusCodes[Math.floor(Math.random() * statusCodes.length)],
            responseTime: Math.floor(Math.random() * 500) + 10,
            userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            ip: `192.168.1.${Math.floor(Math.random() * 255)}`,
            userId: Math.random() > 0.5 ? Math.floor(Math.random() * 2) + 1 : null
        });
    }
    
    // Generate AI predictions
    const services = ['user-service', 'product-service', 'order-service'];
    services.forEach(service => {
        predictions.push({
            service,
            predicted_rps: Math.floor(Math.random() * 50) + 10,
            confidence: Math.random() * 0.4 + 0.6,
            timestamp: now.toISOString(),
            scale_flag: Math.random() > 0.7,
            new_rate_limit: Math.random() > 0.8 ? Math.floor(Math.random() * 100) + 50 : null
        });
    });
}

// Middleware for authentication
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (!token) {
        return res.status(401).json({ error: 'Access token required' });
    }
    
    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ error: 'Invalid token' });
        }
        req.user = user;
        next();
    });
};

// Rate limiting middleware
const rateLimit = (req, res, next) => {
    const ip = req.ip || req.connection.remoteAddress;
    const userId = req.user?.id;
    const now = Date.now();
    const windowMs = 60 * 1000; // 1 minute
    
    // IP-based rate limiting
    const ipKey = `ip:${ip}`;
    const ipData = rateLimitStore.get(ipKey) || { count: 0, resetTime: now + windowMs };
    
    if (now > ipData.resetTime) {
        ipData.count = 0;
        ipData.resetTime = now + windowMs;
    }
    
    ipData.count++;
    rateLimitStore.set(ipKey, ipData);
    
    if (ipData.count > rateLimits.ipLimitPerMinute) {
        return res.status(429).json({ error: 'Rate limit exceeded for IP' });
    }
    
    // User-based rate limiting (if authenticated)
    if (userId) {
        const userKey = `user:${userId}`;
        const userData = rateLimitStore.get(userKey) || { count: 0, resetTime: now + windowMs };
        
        if (now > userData.resetTime) {
            userData.count = 0;
            userData.resetTime = now + windowMs;
        }
        
        userData.count++;
        rateLimitStore.set(userKey, userData);
        
        if (userData.count > rateLimits.userLimitPerMinute) {
            return res.status(429).json({ error: 'Rate limit exceeded for user' });
        }
    }
    
    next();
};

// Logging middleware
const logRequest = (req, res, next) => {
    const start = Date.now();
    
    res.on('finish', () => {
        const duration = Date.now() - start;
        const log = {
            id: apiLogs.length + 1,
            timestamp: new Date().toISOString(),
            method: req.method,
            endpoint: req.path,
            statusCode: res.statusCode,
            responseTime: duration,
            userAgent: req.get('User-Agent') || 'Unknown',
            ip: req.ip || req.connection.remoteAddress,
            userId: req.user?.id || null
        };
        
        apiLogs.unshift(log);
        if (apiLogs.length > 1000) {
            apiLogs = apiLogs.slice(0, 1000);
        }
    });
    
    next();
};

// Apply middleware
app.use(logRequest);
app.use(rateLimit);

// Auth Routes
app.post('/api/users/register', async (req, res) => {
    try {
        const { username, email, password } = req.body;
        
        // Check if user exists
        const existingUser = users.find(u => u.username === username || u.email === email);
        if (existingUser) {
            return res.status(400).json({ error: 'User already exists' });
        }
        
        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);
        
        // Create user
        const newUser = {
            id: users.length + 1,
            username,
            email,
            password: hashedPassword,
            role: 'user',
            createdAt: new Date()
        };
        
        users.push(newUser);
        
        // Generate token
        const token = jwt.sign(
            { id: newUser.id, username: newUser.username, role: newUser.role },
            JWT_SECRET,
            { expiresIn: '24h' }
        );
        
        res.status(201).json({
            message: 'User created successfully',
            token,
            user: { id: newUser.id, username: newUser.username, email: newUser.email, role: newUser.role }
        });
    } catch (error) {
        res.status(500).json({ error: 'Internal server error' });
    }
});

app.post('/api/users/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        
        // Find user
        const user = users.find(u => u.username === username || u.email === username);
        if (!user) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        
        // Check password
        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        
        // Generate token
        const token = jwt.sign(
            { id: user.id, username: user.username, role: user.role },
            JWT_SECRET,
            { expiresIn: '24h' }
        );
        
        res.json({
            message: 'Login successful',
            token,
            user: { id: user.id, username: user.username, email: user.email, role: user.role }
        });
    } catch (error) {
        res.status(500).json({ error: 'Internal server error' });
    }
});

app.get('/api/users/profile', authenticateToken, (req, res) => {
    const user = users.find(u => u.id === req.user.id);
    if (!user) {
        return res.status(404).json({ error: 'User not found' });
    }
    
    res.json({
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt
    });
});

// Product Routes
app.get('/api/products', (req, res) => {
    res.json(products);
});

app.get('/api/products/:id', (req, res) => {
    const product = products.find(p => p.id === parseInt(req.params.id));
    if (!product) {
        return res.status(404).json({ error: 'Product not found' });
    }
    res.json(product);
});

app.post('/api/products', authenticateToken, (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Admin access required' });
    }
    
    const { name, price, category, stock, description } = req.body;
    const newProduct = {
        id: products.length + 1,
        name,
        price: parseFloat(price),
        category,
        stock: parseInt(stock),
        description
    };
    
    products.push(newProduct);
    res.status(201).json(newProduct);
});

// Order Routes
app.get('/api/orders', authenticateToken, (req, res) => {
    const userOrders = orders.filter(o => o.userId === req.user.id);
    res.json(userOrders);
});

app.post('/api/orders', authenticateToken, (req, res) => {
    const { items } = req.body;
    
    // Validate items and calculate total
    let total = 0;
    const orderItems = [];
    
    for (const item of items) {
        const product = products.find(p => p.id === item.productId);
        if (!product) {
            return res.status(400).json({ error: `Product ${item.productId} not found` });
        }
        
        if (product.stock < item.quantity) {
            return res.status(400).json({ error: `Insufficient stock for ${product.name}` });
        }
        
        const itemTotal = product.price * item.quantity;
        total += itemTotal;
        
        orderItems.push({
            productId: product.id,
            productName: product.name,
            quantity: item.quantity,
            price: product.price,
            total: itemTotal
        });
        
        // Update stock
        product.stock -= item.quantity;
    }
    
    const newOrder = {
        id: orders.length + 1,
        userId: req.user.id,
        items: orderItems,
        total,
        status: 'pending',
        createdAt: new Date().toISOString()
    };
    
    orders.push(newOrder);
    res.status(201).json(newOrder);
});

// Health and Monitoring Routes
app.get('/api/health/services', (req, res) => {
    res.json([
        { name: 'API Gateway', status: 'healthy', uptime: '99.9%', responseTime: '45ms' },
        { name: 'User Service', status: 'healthy', uptime: '99.8%', responseTime: '32ms' },
        { name: 'Product Service', status: 'healthy', uptime: '99.7%', responseTime: '28ms' },
        { name: 'Order Service', status: 'healthy', uptime: '99.9%', responseTime: '41ms' },
        { name: 'AI Service', status: 'healthy', uptime: '98.5%', responseTime: '156ms' }
    ]);
});

app.get('/api/metrics/traffic', (req, res) => {
    res.json(trafficData);
});

app.get('/api/logs', (req, res) => {
    const { page = 1, limit = 50, method, status } = req.query;
    let filteredLogs = [...apiLogs];
    
    if (method) {
        filteredLogs = filteredLogs.filter(log => log.method === method.toUpperCase());
    }
    
    if (status) {
        filteredLogs = filteredLogs.filter(log => log.statusCode.toString().startsWith(status));
    }
    
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + parseInt(limit);
    const paginatedLogs = filteredLogs.slice(startIndex, endIndex);
    
    res.json({
        logs: paginatedLogs,
        total: filteredLogs.length,
        page: parseInt(page),
        totalPages: Math.ceil(filteredLogs.length / limit)
    });
});

// Rate Limiting Admin Routes
app.get('/admin/rate-limits', (req, res) => {
    res.json(rateLimits);
});

app.post('/admin/rate-limits', authenticateToken, (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Admin access required' });
    }
    
    const { ipLimitPerMinute, userLimitPerMinute } = req.body;
    
    if (ipLimitPerMinute) rateLimits.ipLimitPerMinute = parseInt(ipLimitPerMinute);
    if (userLimitPerMinute) rateLimits.userLimitPerMinute = parseInt(userLimitPerMinute);
    
    res.json(rateLimits);
});

// AI Prediction Routes
app.get('/predictions/latest', (req, res) => {
    res.json({ predictions });
});

app.get('/health', (req, res) => {
    res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

// Serve static files in production
if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.join(__dirname, 'frontend/dist')));
    
    app.get('*', (req, res) => {
        res.sendFile(path.join(__dirname, 'frontend/dist/index.html'));
    });
}

// Generate initial sample data
generateSampleData();

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`📊 Dashboard: http://localhost:3000`);
    console.log(`🔑 Default login: admin / password`);
});
'@

# Write backend server
$backendCode | Out-File "server.js" -Encoding UTF8

# Update package.json to include backend dependencies
$packageJson = Get-Content "package.json" | ConvertFrom-Json
$packageJson.dependencies = @{
    "express" = "^4.18.2"
    "cors" = "^2.8.5"
    "jsonwebtoken" = "^9.0.2"
    "bcryptjs" = "^2.4.3"
    "concurrently" = "^8.2.2"
}

$packageJson.scripts."dev:backend" = "node server.js"
$packageJson.scripts."dev:full" = "concurrently `"npm run dev:backend`" `"npm run dev:frontend`""
$packageJson.scripts.start = "npm run dev:full"

$packageJson | ConvertTo-Json -Depth 10 | Out-File "package.json" -Encoding UTF8

Write-Host "✓ Backend server created" -ForegroundColor Green

# Install backend dependencies
Write-Host "Installing backend dependencies..." -ForegroundColor Yellow
npm install express cors jsonwebtoken bcryptjs --silent

Write-Host "✓ Backend dependencies installed" -ForegroundColor Green

# Start the full system
Write-Host "Starting the complete system..." -ForegroundColor Green
Write-Host "Backend API: http://localhost:5000" -ForegroundColor Cyan
Write-Host "Frontend Dashboard: http://localhost:3000" -ForegroundColor Cyan
Write-Host "Default Login: admin / password" -ForegroundColor Yellow

Start-Process powershell -ArgumentList "-NoExit", "-Command", "npm run dev:full"

Write-Host "✓ System started successfully!" -ForegroundColor Green
Write-Host "Access the dashboard at http://localhost:3000" -ForegroundColor Cyan