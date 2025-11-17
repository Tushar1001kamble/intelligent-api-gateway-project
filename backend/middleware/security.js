const rateLimit = require('express-rate-limit');

/**
 * Security middleware collection
 */

/**
 * Rate limiting for API endpoints
 */
const createRateLimit = (windowMs, max, message) => {
  return rateLimit({
    windowMs,
    max,
    message: {
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message,
        timestamp: new Date().toISOString()
      }
    },
    standardHeaders: true,
    legacyHeaders: false,
    // Use memory store for development, Redis for production
    store: process.env.NODE_ENV === 'production' ? undefined : undefined,
    keyGenerator: (req) => {
      // Use API key if available, otherwise IP
      return req.apiKey || req.ip;
    }
  });
};

/**
 * General API rate limiting
 */
const generalRateLimit = createRateLimit(
  15 * 60 * 1000, // 15 minutes
  1000, // limit each key to 1000 requests per windowMs
  'Too many requests from this API key or IP, please try again later.'
);

/**
 * Strict rate limiting for authentication endpoints
 */
const authRateLimit = createRateLimit(
  15 * 60 * 1000, // 15 minutes
  5, // limit each key to 5 requests per windowMs
  'Too many authentication attempts, please try again later.'
);

/**
 * Moderate rate limiting for data modification endpoints
 */
const modificationRateLimit = createRateLimit(
  1 * 60 * 1000, // 1 minute
  30, // limit each key to 30 requests per windowMs
  'Too many modification requests, please try again later.'
);

/**
 * Input sanitization middleware
 */
const sanitizeInput = (req, res, next) => {
  // Sanitize query parameters
  for (const key in req.query) {
    if (typeof req.query[key] === 'string') {
      // Remove potential XSS attempts
      req.query[key] = req.query[key]
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        .replace(/javascript:/gi, '')
        .replace(/on\w+\s*=/gi, '');
    }
  }
  
  // Sanitize request body
  if (req.body && typeof req.body === 'object') {
    sanitizeObject(req.body);
  }
  
  next();
};

/**
 * Recursively sanitize object properties
 */
function sanitizeObject(obj) {
  for (const key in obj) {
    if (typeof obj[key] === 'string') {
      obj[key] = obj[key]
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        .replace(/javascript:/gi, '')
        .replace(/on\w+\s*=/gi, '');
    } else if (typeof obj[key] === 'object' && obj[key] !== null) {
      sanitizeObject(obj[key]);
    }
  }
}

/**
 * Request size limiting middleware
 */
const requestSizeLimit = (req, res, next) => {
  const maxSize = 10 * 1024 * 1024; // 10MB
  
  if (req.headers['content-length'] && parseInt(req.headers['content-length']) > maxSize) {
    return res.status(413).json({
      error: {
        code: 'PAYLOAD_TOO_LARGE',
        message: 'Request payload too large',
        maxSize: '10MB',
        timestamp: new Date().toISOString()
      }
    });
  }
  
  next();
};

/**
 * Security headers middleware
 */
const securityHeaders = (req, res, next) => {
  // Remove server information
  res.removeHeader('X-Powered-By');
  
  // Add custom security headers
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'X-XSS-Protection': '1; mode=block',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'geolocation=(), microphone=(), camera=()',
    'X-API-Version': process.env.API_VERSION || '1.0.0'
  });
  
  next();
};

/**
 * API key validation middleware
 */
const validateApiKey = async (req, res, next) => {
  const apiKey = req.headers['x-api-key'] || req.query.api_key;
  
  if (!apiKey) {
    return res.status(401).json({
      error: {
        code: 'API_KEY_MISSING',
        message: 'API key is required',
        timestamp: new Date().toISOString()
      }
    });
  }
  
  try {
    const { AppCache } = require('../utils/cache');
    const keyRecord = await AppCache.getApiKey(apiKey);
    
    if (!keyRecord) {
      return res.status(401).json({
        error: {
          code: 'API_KEY_INVALID',
          message: 'Invalid API key',
          timestamp: new Date().toISOString()
        }
      });
    }
    
    // Attach API key info to request
    req.apiKeyRecord = keyRecord;
    req.apiKey = apiKey;
    
    next();
  } catch (error) {
    global.logger.error('API key validation error:', error);
    
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to validate API key',
        timestamp: new Date().toISOString()
      }
    });
  }
};

/**
 * Request timeout middleware
 */
const requestTimeout = (timeoutMs = 30000) => {
  return (req, res, next) => {
    const timeout = setTimeout(() => {
      if (!res.headersSent) {
        res.status(408).json({
          error: {
            code: 'REQUEST_TIMEOUT',
            message: 'Request timeout',
            timeout: `${timeoutMs}ms`,
            timestamp: new Date().toISOString()
          }
        });
      }
    }, timeoutMs);
    
    // Clear timeout when response is sent
    res.on('finish', () => {
      clearTimeout(timeout);
    });
    
    next();
  };
};

module.exports = {
  generalRateLimit,
  authRateLimit,
  modificationRateLimit,
  sanitizeInput,
  requestSizeLimit,
  securityHeaders,
  validateApiKey,
  requestTimeout
};