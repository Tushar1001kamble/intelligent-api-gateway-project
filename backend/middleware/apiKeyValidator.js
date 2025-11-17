const { ApiKey } = require('../models');

/**
 * Middleware to validate API keys for protected endpoints
 * This middleware checks if the provided API key exists and is valid
 */
const validateApiKey = async (req, res, next) => {
  try {
    // Get API key from various sources
    let apiKey = req.headers['x-api-key'] || 
                 req.headers['authorization']?.replace('Bearer ', '') ||
                 req.query.api_key ||
                 req.body.api_key;

    // If no API key provided, return error
    if (!apiKey) {
      return res.status(401).json({
        error: {
          code: 'MISSING_API_KEY',
          message: 'API key is required',
          timestamp: new Date().toISOString()
        }
      });
    }

    // Validate API key format (should be 64 characters hex string)
    if (!/^[a-f0-9]{64}$/i.test(apiKey)) {
      return res.status(401).json({
        error: {
          code: 'INVALID_API_KEY_FORMAT',
          message: 'API key format is invalid',
          timestamp: new Date().toISOString()
        }
      });
    }

    // Find the API key in database
    const apiKeyRecord = await ApiKey.findOne({
      where: { api_key: apiKey },
      attributes: ['id', 'client_name', 'rate_limit', 'created_at']
    });

    if (!apiKeyRecord) {
      return res.status(401).json({
        error: {
          code: 'INVALID_API_KEY',
          message: 'API key is invalid or has been revoked',
          timestamp: new Date().toISOString()
        }
      });
    }

    // Attach API key info to request for use in other middleware/routes
    req.apiKey = {
      id: apiKeyRecord.id,
      key: apiKey,
      client_name: apiKeyRecord.client_name,
      rate_limit: apiKeyRecord.rate_limit,
      created_at: apiKeyRecord.created_at
    };

    next();

  } catch (error) {
    global.logger.error('Error validating API key:', error);
    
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
 * Optional API key validation middleware
 * This middleware validates API key if provided, but doesn't require it
 */
const optionalApiKeyValidation = async (req, res, next) => {
  try {
    // Get API key from various sources
    let apiKey = req.headers['x-api-key'] || 
                 req.headers['authorization']?.replace('Bearer ', '') ||
                 req.query.api_key ||
                 req.body.api_key;

    // If no API key provided, continue without validation
    if (!apiKey) {
      return next();
    }

    // Validate API key format
    if (!/^[a-f0-9]{64}$/i.test(apiKey)) {
      return res.status(401).json({
        error: {
          code: 'INVALID_API_KEY_FORMAT',
          message: 'API key format is invalid',
          timestamp: new Date().toISOString()
        }
      });
    }

    // Find the API key in database
    const apiKeyRecord = await ApiKey.findOne({
      where: { api_key: apiKey },
      attributes: ['id', 'client_name', 'rate_limit', 'created_at']
    });

    if (!apiKeyRecord) {
      return res.status(401).json({
        error: {
          code: 'INVALID_API_KEY',
          message: 'API key is invalid or has been revoked',
          timestamp: new Date().toISOString()
        }
      });
    }

    // Attach API key info to request
    req.apiKey = {
      id: apiKeyRecord.id,
      key: apiKey,
      client_name: apiKeyRecord.client_name,
      rate_limit: apiKeyRecord.rate_limit,
      created_at: apiKeyRecord.created_at
    };

    next();

  } catch (error) {
    global.logger.error('Error in optional API key validation:', error);
    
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
 * Middleware to extract and validate API key for rate limiting
 * This is used by the rate limiter to identify clients
 */
const extractApiKeyForRateLimit = async (req, res, next) => {
  try {
    // Get API key from various sources
    let apiKey = req.headers['x-api-key'] || 
                 req.headers['authorization']?.replace('Bearer ', '') ||
                 req.query.api_key ||
                 req.body.api_key;

    if (apiKey && /^[a-f0-9]{64}$/i.test(apiKey)) {
      // Find the API key in database to get rate limit info
      const apiKeyRecord = await ApiKey.findOne({
        where: { api_key: apiKey },
        attributes: ['id', 'client_name', 'rate_limit']
      });

      if (apiKeyRecord) {
        req.rateLimitInfo = {
          clientId: `api_key_${apiKeyRecord.id}`,
          clientName: apiKeyRecord.client_name,
          rateLimit: apiKeyRecord.rate_limit
        };
      }
    }

    // If no valid API key, use IP-based rate limiting
    if (!req.rateLimitInfo) {
      req.rateLimitInfo = {
        clientId: `ip_${req.ip}`,
        clientName: `IP ${req.ip}`,
        rateLimit: 100 // Default rate limit for non-authenticated requests
      };
    }

    next();

  } catch (error) {
    global.logger.error('Error extracting API key for rate limiting:', error);
    
    // Continue with IP-based rate limiting on error
    req.rateLimitInfo = {
      clientId: `ip_${req.ip}`,
      clientName: `IP ${req.ip}`,
      rateLimit: 100
    };
    
    next();
  }
};

module.exports = {
  validateApiKey,
  optionalApiKeyValidation,
  extractApiKeyForRateLimit
};