const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const dotenv = require('dotenv');
const winston = require('winston');
const { sequelize } = require('./config/database');
const errorHandler = require('./middleware/errorHandler');
const { requestLogger, extractApiKey } = require('./middleware/requestLogger');
const { rateLimitMiddleware } = require('./middleware/rateLimiter');
const { 
  generalRateLimit, 
  sanitizeInput, 
  requestSizeLimit, 
  securityHeaders,
  requestTimeout
} = require('./middleware/security');
const { performanceMonitoring } = require('./utils/monitoring');

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Configure Winston logger
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'api-manager-backend' },
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' }),
  ],
});

// Add console transport in development
if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.simple()
  }));
}

// Make logger available globally
global.logger = logger;

// Enhanced security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'"],
      frameSrc: ["'none'"],
      objectSrc: ["'none'"],
      upgradeInsecureRequests: process.env.NODE_ENV === 'production' ? [] : null,
    },
  },
  crossOriginEmbedderPolicy: false, // Allow embedding for development
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  }
}));

// Enhanced CORS configuration
const corsOptions = {
  origin: function (origin, callback) {
    // In development, allow all origins
    if (process.env.NODE_ENV !== 'production') {
      return callback(null, true);
    }
    
    // Allow requests with no origin (mobile apps, etc.)
    if (!origin) return callback(null, true);
    
    const allowedOrigins = [
      process.env.FRONTEND_URL || 'http://localhost:3000',
      'http://localhost:3000',
      'http://localhost:3001', 
      'http://localhost:3002',
      'http://127.0.0.1:3000',
      'http://127.0.0.1:3001',
      'http://127.0.0.1:3002'
    ];
    
    // Add production origins from environment
    if (process.env.ALLOWED_ORIGINS) {
      allowedOrigins.push(...process.env.ALLOWED_ORIGINS.split(','));
    }
    
    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      logger.warn(`CORS blocked origin: ${origin}`);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: [
    'Origin',
    'X-Requested-With',
    'Content-Type',
    'Accept',
    'Authorization',
    'X-API-Key',
    'Cache-Control',
    'Pragma'
  ],
  exposedHeaders: ['X-Total-Count', 'X-Cache'],
  maxAge: 86400 // 24 hours
};

app.use(cors(corsOptions));

// Security middleware
app.use(securityHeaders);
app.use(requestTimeout(30000)); // 30 second timeout
app.use(requestSizeLimit);
app.use(sanitizeInput);

// Performance monitoring
app.use(performanceMonitoring);

// General rate limiting
app.use('/api', generalRateLimit);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// API key extraction middleware (before request logging)
app.use(extractApiKey);

// Request logging middleware
app.use(requestLogger);

// Application-specific rate limiting middleware (temporarily disabled)
// app.use(rateLimitMiddleware);

// Health check endpoint
app.get('/health', async (req, res) => {
  let databaseStatus = 'not_tested';
  
  // Test database connection if not in test environment
  if (process.env.NODE_ENV !== 'test') {
    try {
      await sequelize.authenticate();
      databaseStatus = 'connected';
    } catch (error) {
      databaseStatus = 'disconnected';
    }
  }
  
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
    database: databaseStatus
  });
});

// API routes
const apiRoutes = require('./routes');
app.use('/api', apiRoutes);

// Error handling middleware (must be last)
app.use(errorHandler);

// Database connection and server startup
async function startServer() {
  try {
    console.log('Starting server...');
    console.log('NODE_ENV:', process.env.NODE_ENV);
    
    // Test database connection
    await sequelize.authenticate();
    console.log('Database connection established successfully');
    
    // Sync database models
    await sequelize.sync({ alter: false });
    console.log('Database synchronized');
    
    // Start background services only in non-test environment
    if (process.env.NODE_ENV !== 'test') {
      const healthCheckService = require('./services/healthCheckService');
      const anomalyDetectionService = require('./services/anomalyDetectionService');
      const externalApiMonitoringService = require('./services/externalApiMonitoringService');
      
      healthCheckService.start();
      anomalyDetectionService.start();
      externalApiMonitoringService.start();
      
      console.log('Background services started');
    }
    
    // Start server
    const server = app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
    });
    
    return server;
  } catch (error) {
    console.error('Unable to start server:', error);
    if (process.env.NODE_ENV !== 'test') {
      process.exit(1);
    }
    throw error;
  }
}

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down gracefully');
  
  // Stop background services
  if (process.env.NODE_ENV !== 'test') {
    const healthCheckService = require('./services/healthCheckService');
    const anomalyDetectionService = require('./services/anomalyDetectionService');
    const externalApiMonitoringService = require('./services/externalApiMonitoringService');
    
    healthCheckService.stop();
    anomalyDetectionService.stop();
    externalApiMonitoringService.stop();
  }
  
  await sequelize.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  logger.info('SIGINT received, shutting down gracefully');
  
  // Stop background services
  if (process.env.NODE_ENV !== 'test') {
    const healthCheckService = require('./services/healthCheckService');
    const anomalyDetectionService = require('./services/anomalyDetectionService');
    const externalApiMonitoringService = require('./services/externalApiMonitoringService');
    
    healthCheckService.stop();
    anomalyDetectionService.stop();
    externalApiMonitoringService.stop();
  }
  
  await sequelize.close();
  process.exit(0);
});

// Start the server
startServer();

module.exports = app;