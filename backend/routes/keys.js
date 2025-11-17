const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const crypto = require('crypto');
const { ApiKey, RequestLog } = require('../models');
const { Op } = require('sequelize');

const router = express.Router();

// Validation middleware for creating API keys
const validateCreateKey = [
  body('client_name')
    .isLength({ min: 1, max: 255 })
    .withMessage('Client name must be between 1 and 255 characters')
    .trim(),
  body('rate_limit')
    .optional()
    .isInt({ min: 1, max: 1000000 })
    .withMessage('Rate limit must be between 1 and 1,000,000')
    .toInt()
];

// Validation middleware for key ID parameter
const validateKeyId = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('Key ID must be a positive integer')
    .toInt()
];

// Validation middleware for listing keys
const validateListKeys = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer')
    .toInt(),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
    .toInt(),
  query('search')
    .optional({ checkFalsy: true })
    .isLength({ max: 255 })
    .withMessage('Search term cannot exceed 255 characters')
    .trim(),
  query('_t')
    .optional()
    .isNumeric()
    .withMessage('Timestamp must be numeric')
];

/**
 * Generate a secure API key
 */
function generateApiKey() {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * POST /api/keys
 * Create a new API key
 */
router.post('/', validateCreateKey, async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid request data',
          details: errors.array(),
          timestamp: new Date().toISOString()
        }
      });
    }

    const { client_name, rate_limit = 1000 } = req.body;

    // Generate a unique API key
    let api_key;
    let isUnique = false;
    let attempts = 0;
    const maxAttempts = 5;

    while (!isUnique && attempts < maxAttempts) {
      api_key = generateApiKey();
      const existingKey = await ApiKey.findOne({ where: { api_key } });
      if (!existingKey) {
        isUnique = true;
      }
      attempts++;
    }

    if (!isUnique) {
      return res.status(500).json({
        error: {
          code: 'KEY_GENERATION_ERROR',
          message: 'Failed to generate unique API key',
          timestamp: new Date().toISOString()
        }
      });
    }

    // Create the API key record
    const newApiKey = await ApiKey.create({
      api_key,
      client_name,
      rate_limit
    });

    // Log the creation
    global.logger.info('API key created', {
      id: newApiKey.id,
      client_name,
      rate_limit
    });

    res.status(201).json({
      success: true,
      data: {
        id: newApiKey.id,
        api_key: newApiKey.api_key,
        client_name: newApiKey.client_name,
        rate_limit: newApiKey.rate_limit,
        created_at: newApiKey.created_at
      },
      message: 'API key created successfully'
    });

  } catch (error) {
    global.logger.error('Error creating API key:', error);
    
    // Handle unique constraint violation
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(409).json({
        error: {
          code: 'DUPLICATE_KEY',
          message: 'API key already exists',
          timestamp: new Date().toISOString()
        }
      });
    }

    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to create API key',
        timestamp: new Date().toISOString()
      }
    });
  }
});

/**
 * GET /api/keys
 * List all API keys with pagination and search
 */
router.get('/', validateListKeys, async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid query parameters',
          details: errors.array(),
          timestamp: new Date().toISOString()
        }
      });
    }

    const page = req.query.page || 1;
    const limit = req.query.limit || 20;
    const search = req.query.search;
    const offset = (page - 1) * limit;

    // Build where clause for search
    const whereClause = {};
    if (search) {
      whereClause.client_name = {
        [Op.like]: `%${search}%`
      };
    }

    // Get API keys with pagination
    const { count, rows: apiKeys } = await ApiKey.findAndCountAll({
      where: whereClause,
      attributes: ['id', 'api_key', 'client_name', 'rate_limit', 'created_at'],
      order: [['created_at', 'DESC']],
      limit,
      offset
    });

    // Calculate pagination info
    const totalPages = Math.ceil(count / limit);
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;

    res.status(200).json({
      success: true,
      data: {
        keys: apiKeys,
        pagination: {
          current_page: page,
          total_pages: totalPages,
          total_count: count,
          per_page: limit,
          has_next_page: hasNextPage,
          has_prev_page: hasPrevPage
        }
      }
    });

  } catch (error) {
    global.logger.error('Error listing API keys:', error);
    
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to retrieve API keys',
        timestamp: new Date().toISOString()
      }
    });
  }
});

/**
 * GET /api/keys/:id
 * Get details of a specific API key
 */
router.get('/:id', validateKeyId, async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid key ID',
          details: errors.array(),
          timestamp: new Date().toISOString()
        }
      });
    }

    const { id } = req.params;

    // Find the API key
    const apiKey = await ApiKey.findByPk(id, {
      attributes: ['id', 'api_key', 'client_name', 'rate_limit', 'created_at']
    });

    if (!apiKey) {
      return res.status(404).json({
        error: {
          code: 'KEY_NOT_FOUND',
          message: 'API key not found',
          timestamp: new Date().toISOString()
        }
      });
    }

    // Get usage statistics for this key
    const now = new Date();
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

    const [totalRequests, requestsLast24h, requestsLastHour] = await Promise.all([
      RequestLog.count({ where: { api_key_id: id } }),
      RequestLog.count({ 
        where: { 
          api_key_id: id,
          timestamp: { [Op.gte]: oneDayAgo }
        }
      }),
      RequestLog.count({ 
        where: { 
          api_key_id: id,
          timestamp: { [Op.gte]: oneHourAgo }
        }
      })
    ]);

    res.status(200).json({
      success: true,
      data: {
        ...apiKey.toJSON(),
        usage_stats: {
          total_requests: totalRequests,
          requests_last_24h: requestsLast24h,
          requests_last_hour: requestsLastHour
        }
      }
    });

  } catch (error) {
    global.logger.error('Error retrieving API key:', error);
    
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to retrieve API key',
        timestamp: new Date().toISOString()
      }
    });
  }
});

/**
 * PUT /api/keys/:id
 * Update an existing API key
 */
router.put('/:id', [...validateKeyId, ...validateCreateKey], async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid request data',
          details: errors.array(),
          timestamp: new Date().toISOString()
        }
      });
    }

    const { id } = req.params;
    const { client_name, rate_limit } = req.body;

    // Find the API key
    const apiKey = await ApiKey.findByPk(id);

    if (!apiKey) {
      return res.status(404).json({
        error: {
          code: 'KEY_NOT_FOUND',
          message: 'API key not found',
          timestamp: new Date().toISOString()
        }
      });
    }

    // Update the API key
    await apiKey.update({
      client_name,
      rate_limit
    });

    // Log the update
    global.logger.info('API key updated', {
      id: apiKey.id,
      client_name,
      rate_limit
    });

    res.status(200).json({
      success: true,
      data: {
        id: apiKey.id,
        api_key: apiKey.api_key,
        client_name: apiKey.client_name,
        rate_limit: apiKey.rate_limit,
        created_at: apiKey.created_at
      },
      message: 'API key updated successfully'
    });

  } catch (error) {
    global.logger.error('Error updating API key:', error);
    
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to update API key',
        timestamp: new Date().toISOString()
      }
    });
  }
});

/**
 * DELETE /api/keys/:id
 * Revoke (delete) an API key
 */
router.delete('/:id', validateKeyId, async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid key ID',
          details: errors.array(),
          timestamp: new Date().toISOString()
        }
      });
    }

    const { id } = req.params;

    // Find the API key
    const apiKey = await ApiKey.findByPk(id);

    if (!apiKey) {
      return res.status(404).json({
        error: {
          code: 'KEY_NOT_FOUND',
          message: 'API key not found',
          timestamp: new Date().toISOString()
        }
      });
    }

    // Store key info for logging before deletion
    const keyInfo = {
      id: apiKey.id,
      client_name: apiKey.client_name,
      api_key: apiKey.api_key
    };

    // Delete the API key
    await apiKey.destroy();

    // Log the deletion
    global.logger.info('API key revoked', keyInfo);

    res.status(200).json({
      success: true,
      message: 'API key revoked successfully'
    });

  } catch (error) {
    global.logger.error('Error revoking API key:', error);
    
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to revoke API key',
        timestamp: new Date().toISOString()
      }
    });
  }
});

module.exports = router;