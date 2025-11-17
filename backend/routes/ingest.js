const express = require('express');
const { body, validationResult } = require('express-validator');
const { RequestLog, ApiKey } = require('../models');

const router = express.Router();

// Validation middleware for ingest endpoint
const validateIngestRequest = [
  body('method')
    .isIn(['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'])
    .withMessage('Invalid HTTP method'),
  body('endpoint')
    .isLength({ min: 1, max: 500 })
    .withMessage('Endpoint must be between 1 and 500 characters'),
  body('status')
    .isInt({ min: 100, max: 599 })
    .withMessage('Status must be a valid HTTP status code (100-599)'),
  body('latency_ms')
    .isInt({ min: 0 })
    .withMessage('Latency must be a non-negative integer'),
  body('api_key')
    .optional()
    .isLength({ min: 32, max: 255 })
    .withMessage('API key must be between 32 and 255 characters'),
  body('request_body')
    .optional()
    .isString()
    .withMessage('Request body must be a string'),
  body('response_body')
    .optional()
    .isString()
    .withMessage('Response body must be a string')
];

/**
 * POST /api/ingest
 * Log API request data for monitoring and analytics
 */
router.post('/', validateIngestRequest, async (req, res) => {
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

    const {
      method,
      endpoint,
      status,
      latency_ms,
      api_key,
      request_body,
      response_body
    } = req.body;

    let api_key_id = null;

    // If API key is provided, validate it exists
    if (api_key) {
      const apiKeyRecord = await ApiKey.findOne({
        where: { api_key },
        attributes: ['id']
      });

      if (!apiKeyRecord) {
        return res.status(400).json({
          error: {
            code: 'INVALID_API_KEY',
            message: 'Provided API key does not exist',
            timestamp: new Date().toISOString()
          }
        });
      }

      api_key_id = apiKeyRecord.id;
    }

    // Create request log entry
    const requestLog = await RequestLog.create({
      api_key_id,
      method,
      endpoint,
      status,
      latency_ms,
      request_body: request_body || null,
      response_body: response_body || null,
      timestamp: new Date()
    });

    // Log the ingestion for monitoring
    global.logger.info('Request ingested', {
      id: requestLog.id,
      method,
      endpoint,
      status,
      latency_ms,
      api_key_id
    });

    res.status(201).json({
      success: true,
      data: {
        id: requestLog.id,
        timestamp: requestLog.timestamp
      },
      message: 'Request logged successfully'
    });

  } catch (error) {
    global.logger.error('Error ingesting request:', error);
    
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to log request',
        timestamp: new Date().toISOString()
      }
    });
  }
});

module.exports = router;