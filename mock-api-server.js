const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// Mock data generators
function generateTrafficData() {
  const services = ['user-service', 'product-service', 'order-service', 'gateway'];
  const now = new Date();
  
  return services.map(service => {
    const baseRps = {
      'user-service': 25,
      'product-service': 45,
      'order-service': 15,
      'gateway': 85
    }[service];
    
    const data = [];
    for (let i = 23; i >= 0; i--) {
      const timestamp = new Date(now.getTime() - i * 60 * 60 * 1000);
      const hourMultiplier = 0.3 + 0.7 * (1 + Math.sin((timestamp.getHours() - 6) * Math.PI / 12)) / 2;
      const noise = 0.8 + Math.random() * 0.4;
      
      data.push({
        timestamp: timestamp.toISOString(),
        requests: Math.floor(baseRps * hourMultiplier * noise * 60), // requests per hour
        responseTime: 50 + Math.random() * 100,
        errorRate: Math.random() * 0.05
      });
    }
    
    return { service, data };
  });
}

function generateLogData() {
  const levels = ['INFO', 'WARN', 'ERROR', 'DEBUG'];
  const services = ['user-service', 'product-service', 'order-service', 'gateway'];
  const logs = [];
  
  for (let i = 0; i < 50; i++) {
    const timestamp = new Date(Date.now() - Math.random() * 24 * 60 * 60 * 1000);
    const service = services[Math.floor(Math.random() * services.length)];
    const level = levels[Math.floor(Math.random() * levels.length)];
    
    logs.push({
      id: `log-${i}`,
      timestamp: timestamp.toISOString(),
      level,
      service,
      message: `Sample log message from ${service} - ${level} level`,
      details: { requestId: `req-${Math.floor(Math.random() * 10000)}` }
    });
  }
  
  return logs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
}

function generateRateLimitData() {
  return {
    currentLimits: {
      ipLimitPerMinute: 60,
      userLimitPerMinute: 120,
      globalLimitPerSecond: 1000
    },
    effectiveness: {
      requestsBlocked: 1250,
      totalRequests: 45000,
      blockRate: 2.8,
      falsePositives: 12
    },
    recentAdjustments: [
      {
        timestamp: new Date(Date.now() - 300000).toISOString(),
        type: 'AI_ADJUSTMENT',
        oldLimit: 100,
        newLimit: 120,
        reason: 'Traffic spike predicted',
        confidence: 0.85
      },
      {
        timestamp: new Date(Date.now() - 600000).toISOString(),
        type: 'MANUAL_ADJUSTMENT',
        oldLimit: 80,
        newLimit: 100,
        reason: 'Manual increase for peak hours',
        confidence: 1.0
      }
    ]
  };
}

// API Routes

// Health endpoints for services
app.get('/actuator/health', (req, res) => {
  res.json({
    status: 'UP',
    components: {
      redis: { status: 'UP', details: { version: '7.0' } },
      kafka: { status: 'UP', details: { brokers: 1 } },
      database: { status: 'UP', details: { database: 'PostgreSQL' } }
    }
  });
});

// Traffic data
app.get('/api/traffic/patterns', (req, res) => {
  res.json({
    data: generateTrafficData(),
    timestamp: new Date().toISOString()
  });
});

app.get('/api/traffic/realtime', (req, res) => {
  const services = ['user-service', 'product-service', 'order-service', 'gateway'];
  const data = services.map(service => ({
    service,
    currentRps: Math.floor(Math.random() * 50) + 10,
    avgResponseTime: Math.floor(Math.random() * 100) + 50,
    errorRate: Math.random() * 0.05,
    activeConnections: Math.floor(Math.random() * 100) + 20
  }));
  
  res.json({ data, timestamp: new Date().toISOString() });
});

// Logs data
app.get('/api/logs', (req, res) => {
  const logs = generateLogData();
  const { level, service, limit = 50 } = req.query;
  
  let filteredLogs = logs;
  if (level) filteredLogs = filteredLogs.filter(log => log.level === level);
  if (service) filteredLogs = filteredLogs.filter(log => log.service === service);
  
  res.json({
    logs: filteredLogs.slice(0, parseInt(limit)),
    total: filteredLogs.length,
    timestamp: new Date().toISOString()
  });
});

// Rate limiting data
app.get('/api/rate-limits', (req, res) => {
  res.json(generateRateLimitData());
});

app.post('/api/rate-limits', (req, res) => {
  const { ipLimitPerMinute, userLimitPerMinute } = req.body;
  res.json({
    success: true,
    message: 'Rate limits updated successfully',
    newLimits: { ipLimitPerMinute, userLimitPerMinute },
    timestamp: new Date().toISOString()
  });
});

// Admin rate limiting endpoints
app.get('/admin/rate-limits', (req, res) => {
  res.json({
    defaultIpLimitPerMinute: 60,
    defaultUserLimitPerMinute: 120,
    windowSizeSeconds: 60,
    algorithm: 'token_bucket',
    timestamp: Date.now()
  });
});

app.post('/admin/rate-limits', (req, res) => {
  const { type, identifier, newLimit } = req.body;
  res.json({
    message: `Rate limit updated successfully for ${type}`,
    type,
    identifier,
    newLimitPerMinute: newLimit,
    timestamp: Date.now()
  });
});

app.get('/admin/rate-limits/status', (req, res) => {
  res.json({
    rateLimitingEnabled: true,
    algorithm: 'token_bucket',
    defaultLimits: {
      ipPerMinute: 60,
      userPerMinute: 120
    },
    features: {
      dynamicUpdates: true,
      aiPredictions: true,
      atomicOperations: true
    },
    timestamp: Date.now()
  });
});

app.get('/admin/rate-limits/metrics', (req, res) => {
  res.json({
    currentLimits: {
      userLimitPerMinute: 120,
      ipLimitPerMinute: 60
    },
    userHistory: {
      currentLimit: 120,
      previousLimit: 100,
      hasChanged: true,
      changePercentage: 20,
      updatedAt: new Date(Date.now() - 300000).toISOString()
    },
    ipHistory: {
      currentLimit: 60,
      previousLimit: 50,
      hasChanged: true,
      changePercentage: 20,
      updatedAt: new Date(Date.now() - 300000).toISOString()
    },
    timestamp: Date.now()
  });
});

app.post('/admin/rate-limits/rollback', (req, res) => {
  const { type } = req.query;
  res.json({
    message: `Rate limit rollback successful for ${type}`,
    type,
    status: 'success',
    timestamp: Date.now()
  });
});

app.get('/admin/predictions/stats', (req, res) => {
  res.json({
    totalPredictionsProcessed: 1250,
    successfulAdjustments: 1100,
    successRate: 88.0,
    activeFeedbackEntries: 45,
    duplicateDetectionEntries: 12,
    timestamp: Date.now()
  });
});

app.get('/admin/predictions/effectiveness', (req, res) => {
  res.json({
    totalFeedbackEntries: 1100,
    averageConfidence: 0.82,
    averagePredictedRps: 75.5,
    successfulAdjustments: 1100,
    timestamp: Date.now()
  });
});

// Traffic admin endpoints
app.get('/admin/traffic/metrics', (req, res) => {
  res.json({
    total_requests: Math.floor(Math.random() * 100000) + 50000,
    requests_per_second: Math.floor(Math.random() * 100) + 20,
    average_latency: Math.floor(Math.random() * 200) + 50,
    error_rate: Math.random() * 5,
    top_routes: [
      { route: '/api/products', count: 15420, average_latency: 45 },
      { route: '/api/users', count: 8930, average_latency: 32 },
      { route: '/api/orders', count: 6750, average_latency: 78 },
      { route: '/api/auth/login', count: 4320, average_latency: 25 },
      { route: '/api/auth/register', count: 1890, average_latency: 67 }
    ]
  });
});

app.get('/admin/traffic/timeseries', (req, res) => {
  const { startTime, endTime, interval = '5m' } = req.query;
  
  // Generate mock time series data
  const data = [];
  const now = new Date();
  const intervalMs = 5 * 60 * 1000; // 5 minutes
  
  for (let i = 0; i < 24; i++) { // Last 24 data points
    const timestamp = new Date(now.getTime() - i * intervalMs);
    const hour = timestamp.getHours();
    
    let baseRps = 20;
    if (hour >= 9 && hour <= 17) {
      baseRps = 60 + Math.sin((hour - 9) / 8 * Math.PI) * 30;
    } else if (hour >= 18 && hour <= 22) {
      baseRps = 40 + Math.random() * 20;
    }
    
    data.push({
      timestamp: timestamp.toISOString(),
      requests_per_second: Math.max(1, baseRps + (Math.random() - 0.5) * 20),
      average_latency: 50 + Math.random() * 100,
      error_rate: Math.random() * 3
    });
  }
  
  res.json({ timeseries: data.reverse() });
});

app.get('/admin/traffic/services', (req, res) => {
  const services = [
    { service: 'User Service', request_count: 25000, percentage: 25, average_latency: 65, error_rate: 1.2 },
    { service: 'Product Service', request_count: 40000, percentage: 40, average_latency: 45, error_rate: 0.8 },
    { service: 'Order Service', request_count: 20000, percentage: 20, average_latency: 85, error_rate: 2.1 },
    { service: 'Auth Service', request_count: 15000, percentage: 15, average_latency: 35, error_rate: 0.5 }
  ];
  
  res.json({ services });
});

app.get('/admin/traffic/patterns', (req, res) => {
  const patterns = [];
  const now = new Date();
  
  for (let i = 0; i < 6; i++) {
    const windowStart = new Date(now.getTime() - (i + 1) * 4 * 60 * 60 * 1000);
    const windowEnd = new Date(now.getTime() - i * 4 * 60 * 60 * 1000);
    const hour = windowStart.getHours();
    
    let pattern, rps;
    if (hour >= 2 && hour <= 6) {
      pattern = 'low';
      rps = 10 + Math.random() * 10;
    } else if ((hour >= 9 && hour <= 11) || (hour >= 14 && hour <= 16)) {
      pattern = 'peak';
      rps = 80 + Math.random() * 40;
    } else if ((hour >= 12 && hour <= 13) || (hour >= 19 && hour <= 21)) {
      pattern = 'high';
      rps = 50 + Math.random() * 30;
    } else {
      pattern = 'normal';
      rps = 25 + Math.random() * 25;
    }
    
    patterns.push({
      time_window: `${windowStart.toLocaleTimeString()} - ${windowEnd.toLocaleTimeString()}`,
      pattern,
      requests_per_second: rps,
      confidence: 0.7 + Math.random() * 0.3
    });
  }
  
  res.json({ patterns: patterns.reverse() });
});

// Logs admin endpoints
app.get('/admin/logs', (req, res) => {
  const { page = 1, pageSize = 50, route, method, status } = req.query;
  
  // Generate mock logs
  const logs = generateLogData();
  let filteredLogs = logs;
  
  // Apply filters
  if (route) filteredLogs = filteredLogs.filter(log => log.route.includes(route));
  if (method) filteredLogs = filteredLogs.filter(log => log.method === method);
  if (status) filteredLogs = filteredLogs.filter(log => log.status === parseInt(status));
  
  // Pagination
  const startIndex = (parseInt(page) - 1) * parseInt(pageSize);
  const endIndex = startIndex + parseInt(pageSize);
  const paginatedLogs = filteredLogs.slice(startIndex, endIndex);
  
  res.json({
    requests: paginatedLogs.map(log => ({
      timestamp: log.timestamp,
      ip: `192.168.1.${Math.floor(Math.random() * 254) + 1}`,
      user_id: Math.random() > 0.5 ? `user-${Math.floor(Math.random() * 1000)}` : null,
      route: log.route || '/api/products',
      method: log.method || 'GET',
      status: log.status || 200,
      latency_ms: Math.floor(Math.random() * 500) + 20,
      user_agent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      request_id: `req-${Math.random().toString(36).substr(2, 9)}`
    })),
    total_count: filteredLogs.length,
    page: parseInt(page),
    page_size: parseInt(pageSize),
    has_more: endIndex < filteredLogs.length
  });
});

app.get('/admin/logs/recent', (req, res) => {
  const { limit = 100 } = req.query;
  const logs = generateLogData().slice(0, parseInt(limit));
  
  res.json({
    requests: logs.map(log => ({
      timestamp: log.timestamp,
      ip: `192.168.1.${Math.floor(Math.random() * 254) + 1}`,
      user_id: Math.random() > 0.5 ? `user-${Math.floor(Math.random() * 1000)}` : null,
      route: log.route || '/api/products',
      method: log.method || 'GET',
      status: log.status || 200,
      latency_ms: Math.floor(Math.random() * 500) + 20,
      user_agent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      request_id: `req-${Math.random().toString(36).substr(2, 9)}`
    }))
  });
});

app.get('/admin/logs/statistics', (req, res) => {
  res.json({
    total_requests: 125000 + Math.floor(Math.random() * 10000),
    requests_last_24h: 8500 + Math.floor(Math.random() * 1000),
    average_latency: 65 + Math.random() * 30,
    error_rate: Math.random() * 5,
    top_routes: [
      { route: '/api/products', count: 15420, average_latency: 45 },
      { route: '/api/users', count: 8930, average_latency: 32 },
      { route: '/api/orders', count: 6750, average_latency: 78 },
      { route: '/api/auth/login', count: 4320, average_latency: 25 },
      { route: '/api/auth/register', count: 1890, average_latency: 67 }
    ],
    top_ips: [
      { ip: '192.168.1.100', count: 1250 },
      { ip: '10.0.0.50', count: 980 },
      { ip: '203.0.113.25', count: 750 },
      { ip: '198.51.100.10', count: 650 },
      { ip: '172.16.0.5', count: 520 }
    ],
    status_code_distribution: [
      { status: 200, count: 85000, percentage: 68.0 },
      { status: 201, count: 15000, percentage: 12.0 },
      { status: 400, count: 8000, percentage: 6.4 },
      { status: 404, count: 6000, percentage: 4.8 },
      { status: 401, count: 5000, percentage: 4.0 },
      { status: 500, count: 6000, percentage: 4.8 }
    ]
  });
});

// Service health data
app.get('/api/health/services', (req, res) => {
  const services = [
    { name: 'API Gateway', status: 'healthy', uptime: 99.5, responseTime: 45, instances: 1 },
    { name: 'User Service', status: 'healthy', uptime: 98.2, responseTime: 67, instances: 1 },
    { name: 'Product Service', status: 'healthy', uptime: 99.8, responseTime: 52, instances: 1 },
    { name: 'Order Service', status: 'healthy', uptime: 97.9, responseTime: 78, instances: 1 },
    { name: 'AI Prediction Service', status: 'healthy', uptime: 99.1, responseTime: 34, instances: 1 },
    { name: 'Redis Cache', status: 'warning', uptime: 95.5, responseTime: 12, instances: 1 },
    { name: 'Kafka Message Queue', status: 'warning', uptime: 94.2, responseTime: 23, instances: 1 }
  ];
  
  res.json({
    services,
    timestamp: new Date().toISOString()
  });
});

// Metrics endpoint
app.get('/api/metrics', (req, res) => {
  res.json({
    totalRequests: 125000 + Math.floor(Math.random() * 1000),
    activeUsers: 450 + Math.floor(Math.random() * 50),
    avgResponseTime: 65 + Math.random() * 20,
    errorRate: Math.random() * 0.05,
    throughput: 850 + Math.random() * 100,
    timestamp: new Date().toISOString()
  });
});

// Mock user authentication endpoints
const mockUsers = [
  {
    id: 1,
    username: 'admin',
    email: 'admin@gmail.com',
    password: 'admin123', // In real app, this would be hashed
    firstName: 'Admin',
    lastName: 'User',
    role: 'ADMIN'
  },
  {
    id: 2,
    username: 'demo',
    email: 'demo@apigateway.com',
    password: 'demo123',
    firstName: 'Demo',
    lastName: 'User',
    role: 'USER'
  },
  {
    id: 3,
    username: 'user',
    email: 'user@gmail.com',
    password: 'user123',
    firstName: 'Regular',
    lastName: 'User',
    role: 'USER'
  }
];

// Generate a simple JWT-like token (for demo purposes only)
function generateToken(user) {
  return `mock-jwt-token-${user.id}-${Date.now()}`;
}

// User authentication endpoints
app.post('/api/users/login', (req, res) => {
  const { username, password } = req.body;
  
  console.log('Login attempt:', { username, password });
  
  // Find user by username or email
  const user = mockUsers.find(u => 
    u.username === username || u.email === username
  );
  
  if (!user || user.password !== password) {
    return res.status(401).json({
      message: 'Invalid username or password'
    });
  }
  
  const token = generateToken(user);
  
  res.json({
    token,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role
    }
  });
});

app.post('/api/users/register', (req, res) => {
  const { username, email, password, firstName, lastName } = req.body;
  
  console.log('Registration attempt:', { username, email, firstName, lastName });
  
  // Check if user already exists
  const existingUser = mockUsers.find(u => 
    u.username === username || u.email === email
  );
  
  if (existingUser) {
    return res.status(400).json({
      message: existingUser.username === username 
        ? 'Username already exists' 
        : 'Email already exists'
    });
  }
  
  // Create new user
  const newUser = {
    id: mockUsers.length + 1,
    username,
    email,
    password, // In real app, this would be hashed
    firstName,
    lastName,
    role: 'USER'
  };
  
  mockUsers.push(newUser);
  
  const token = generateToken(newUser);
  
  res.status(201).json({
    token,
    user: {
      id: newUser.id,
      username: newUser.username,
      email: newUser.email,
      firstName: newUser.firstName,
      lastName: newUser.lastName
    }
  });
});

app.post('/api/users/validate-token', (req, res) => {
  const { token } = req.body;
  
  // Simple token validation (in real app, this would verify JWT)
  if (!token || !token.startsWith('mock-jwt-token-')) {
    return res.status(401).json({
      valid: false,
      message: 'Invalid token'
    });
  }
  
  // Extract user ID from token
  const parts = token.split('-');
  const userId = parseInt(parts[3]);
  const user = mockUsers.find(u => u.id === userId);
  
  if (!user) {
    return res.status(401).json({
      valid: false,
      message: 'User not found'
    });
  }
  
  res.json({
    valid: true,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName
    }
  });
});

app.get('/api/users/health', (req, res) => {
  res.json({ status: 'User Service is healthy' });
});

// Mock product data
const mockProducts = [
  {
    id: 1,
    name: 'MacBook Pro 16"',
    description: 'Powerful laptop with M2 Pro chip, perfect for developers and creators.',
    price: 2499.99,
    stockQuantity: 15,
    category: { id: 1, name: 'Laptops', description: 'High-performance laptops' },
    imageUrl: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=500',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 2,
    name: 'iPhone 15 Pro',
    description: 'Latest iPhone with titanium design and advanced camera system.',
    price: 999.99,
    stockQuantity: 25,
    category: { id: 2, name: 'Smartphones', description: 'Latest smartphones' },
    imageUrl: 'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=500',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 3,
    name: 'AirPods Pro',
    description: 'Premium wireless earbuds with active noise cancellation.',
    price: 249.99,
    stockQuantity: 50,
    category: { id: 3, name: 'Audio', description: 'Audio devices and accessories' },
    imageUrl: 'https://images.unsplash.com/photo-1606220945770-b5b6c2c55bf1?w=500',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 4,
    name: 'iPad Air',
    description: 'Versatile tablet perfect for work, creativity, and entertainment.',
    price: 599.99,
    stockQuantity: 20,
    category: { id: 4, name: 'Tablets', description: 'Tablets and accessories' },
    imageUrl: 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=500',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 5,
    name: 'Apple Watch Series 9',
    description: 'Advanced smartwatch with health monitoring and fitness tracking.',
    price: 399.99,
    stockQuantity: 30,
    category: { id: 5, name: 'Wearables', description: 'Smartwatches and wearable tech' },
    imageUrl: 'https://images.unsplash.com/photo-1434493789847-2f02dc6ca35d?w=500',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 6,
    name: 'Magic Keyboard',
    description: 'Wireless keyboard with numeric keypad and rechargeable battery.',
    price: 149.99,
    stockQuantity: 40,
    category: { id: 6, name: 'Accessories', description: 'Computer accessories' },
    imageUrl: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=500',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

// Product endpoints
app.get('/api/products', (req, res) => {
  const { page = 1, size = 10, category, search } = req.query;
  
  let filteredProducts = [...mockProducts];
  
  // Filter by category if provided
  if (category) {
    filteredProducts = filteredProducts.filter(p => 
      p.category.name.toLowerCase().includes(category.toLowerCase())
    );
  }
  
  // Filter by search term if provided
  if (search) {
    filteredProducts = filteredProducts.filter(p => 
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.description.toLowerCase().includes(search.toLowerCase())
    );
  }
  
  // Pagination
  const startIndex = (parseInt(page) - 1) * parseInt(size);
  const endIndex = startIndex + parseInt(size);
  const paginatedProducts = filteredProducts.slice(startIndex, endIndex);
  
  res.json({
    content: paginatedProducts,
    totalElements: filteredProducts.length,
    totalPages: Math.ceil(filteredProducts.length / parseInt(size)),
    size: parseInt(size),
    number: parseInt(page) - 1,
    first: parseInt(page) === 1,
    last: endIndex >= filteredProducts.length
  });
});

app.get('/api/products/:id', (req, res) => {
  const productId = parseInt(req.params.id);
  const product = mockProducts.find(p => p.id === productId);
  
  if (!product) {
    return res.status(404).json({ message: 'Product not found' });
  }
  
  res.json(product);
});

app.get('/api/categories', (req, res) => {
  const categories = [
    { id: 1, name: 'Laptops', description: 'High-performance laptops' },
    { id: 2, name: 'Smartphones', description: 'Latest smartphones' },
    { id: 3, name: 'Audio', description: 'Audio devices and accessories' },
    { id: 4, name: 'Tablets', description: 'Tablets and accessories' },
    { id: 5, name: 'Wearables', description: 'Smartwatches and wearable tech' },
    { id: 6, name: 'Accessories', description: 'Computer accessories' }
  ];
  
  res.json(categories);
});

// Start the main server on port 8080
app.listen(8080, () => {
  console.log('Main mock API server running on port 8080');
  console.log('Authentication endpoints available:');
  console.log('  POST /api/users/login');
  console.log('  POST /api/users/register');
  console.log('  POST /api/users/validate-token');
  console.log('');
  console.log('Demo credentials:');
  console.log('  Email: admin@gmail.com');
  console.log('  Password: admin123');
});

// Start user service mock on port 8081
const userServiceApp = express();
userServiceApp.use(cors());
userServiceApp.use(express.json());

// Copy authentication endpoints to user service port
userServiceApp.post('/api/users/login', (req, res) => {
  const { username, password } = req.body;
  
  console.log('User Service - Login attempt:', { username, password });
  
  const user = mockUsers.find(u => 
    u.username === username || u.email === username
  );
  
  if (!user || user.password !== password) {
    return res.status(401).json({
      message: 'Invalid username or password'
    });
  }
  
  const token = generateToken(user);
  
  res.json({
    token,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role
    }
  });
});

userServiceApp.post('/api/users/register', (req, res) => {
  const { username, email, password, firstName, lastName } = req.body;
  
  console.log('User Service - Registration attempt:', { username, email, firstName, lastName });
  
  const existingUser = mockUsers.find(u => 
    u.username === username || u.email === email
  );
  
  if (existingUser) {
    return res.status(400).json({
      message: existingUser.username === username 
        ? 'Username already exists' 
        : 'Email already exists'
    });
  }
  
  const newUser = {
    id: mockUsers.length + 1,
    username,
    email,
    password,
    firstName,
    lastName,
    role: 'USER'
  };
  
  mockUsers.push(newUser);
  
  const token = generateToken(newUser);
  
  res.status(201).json({
    token,
    user: {
      id: newUser.id,
      username: newUser.username,
      email: newUser.email,
      firstName: newUser.firstName,
      lastName: newUser.lastName
    }
  });
});

userServiceApp.post('/api/users/validate-token', (req, res) => {
  const { token } = req.body;
  
  if (!token || !token.startsWith('mock-jwt-token-')) {
    return res.status(401).json({
      valid: false,
      message: 'Invalid token'
    });
  }
  
  const parts = token.split('-');
  const userId = parseInt(parts[3]);
  const user = mockUsers.find(u => u.id === userId);
  
  if (!user) {
    return res.status(401).json({
      valid: false,
      message: 'User not found'
    });
  }
  
  res.json({
    valid: true,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName
    }
  });
});

userServiceApp.get('/api/users/health', (req, res) => {
  res.json({ status: 'User Service is healthy' });
});

// Add product endpoints to user service port as well
userServiceApp.get('/api/products', (req, res) => {
  const { page = 1, size = 10, category, search } = req.query;
  
  let filteredProducts = [...mockProducts];
  
  if (category) {
    filteredProducts = filteredProducts.filter(p => 
      p.category.name.toLowerCase().includes(category.toLowerCase())
    );
  }
  
  if (search) {
    filteredProducts = filteredProducts.filter(p => 
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.description.toLowerCase().includes(search.toLowerCase())
    );
  }
  
  const startIndex = (parseInt(page) - 1) * parseInt(size);
  const endIndex = startIndex + parseInt(size);
  const paginatedProducts = filteredProducts.slice(startIndex, endIndex);
  
  res.json({
    content: paginatedProducts,
    totalElements: filteredProducts.length,
    totalPages: Math.ceil(filteredProducts.length / parseInt(size)),
    size: parseInt(size),
    number: parseInt(page) - 1,
    first: parseInt(page) === 1,
    last: endIndex >= filteredProducts.length
  });
});

userServiceApp.get('/api/products/:id', (req, res) => {
  const productId = parseInt(req.params.id);
  const product = mockProducts.find(p => p.id === productId);
  
  if (!product) {
    return res.status(404).json({ message: 'Product not found' });
  }
  
  res.json(product);
});

userServiceApp.get('/api/categories', (req, res) => {
  const categories = [
    { id: 1, name: 'Laptops', description: 'High-performance laptops' },
    { id: 2, name: 'Smartphones', description: 'Latest smartphones' },
    { id: 3, name: 'Audio', description: 'Audio devices and accessories' },
    { id: 4, name: 'Tablets', description: 'Tablets and accessories' },
    { id: 5, name: 'Wearables', description: 'Smartwatches and wearable tech' },
    { id: 6, name: 'Accessories', description: 'Computer accessories' }
  ];
  
  res.json(categories);
});

userServiceApp.listen(8081, () => {
  console.log('Mock User Service running on port 8081');
});

// Start additional health check servers on other ports
const additionalPorts = [8082, 8083];

additionalPorts.forEach(port => {
  const server = express();
  server.use(cors());
  server.use(express.json());
  
  server.get('/actuator/health', (req, res) => {
    res.json({
      status: 'UP',
      components: {
        database: { status: 'UP' },
        redis: { status: 'UP' },
        kafka: { status: 'UP' }
      }
    });
  });
  
  server.listen(port, () => {
    console.log(`Mock service running on port ${port}`);
  });
});

console.log('Mock API servers started on ports 8080, 8081, 8082, 8083');
console.log('Main API available at http://localhost:8080');