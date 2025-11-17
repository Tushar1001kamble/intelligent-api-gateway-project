const express = require('express');
const { query, validationResult } = require('express-validator');
const { RequestLog, ApiKey } = require('../models');
const { Op } = require('sequelize');

const router = express.Router();

// Validation middleware for requests endpoint
const validateRequestsQuery = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 1000 })
    .withMessage('Limit must be between 1 and 1000'),
  query('method')
    .optional()
    .isIn(['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'])
    .withMessage('Invalid HTTP method'),
  query('endpoint')
    .optional()
    .isLength({ min: 1, max: 500 })
    .withMessage('Endpoint filter must be between 1 and 500 characters'),
  query('status')
    .optional()
    .isInt({ min: 100, max: 599 })
    .withMessage('Status must be a valid HTTP status code'),
  query('client_name')
    .optional()
    .isLength({ min: 1, max: 255 })
    .withMessage('Client name must be between 1 and 255 characters'),
  query('start_date')
    .optional()
    .isISO8601()
    .withMessage('Start date must be a valid ISO 8601 date'),
  query('end_date')
    .optional()
    .isISO8601()
    .withMessage('End date must be a valid ISO 8601 date'),
  query('search')
    .optional()
    .isLength({ min: 1, max: 255 })
    .withMessage('Search term must be between 1 and 255 characters'),
  query('sort_by')
    .optional()
    .isIn(['timestamp', 'method', 'endpoint', 'status', 'latency_ms'])
    .withMessage('Invalid sort field'),
  query('sort_order')
    .optional()
    .isIn(['ASC', 'DESC'])
    .withMessage('Sort order must be ASC or DESC'),
  query('_t')
    .optional()
    .isNumeric()
    .withMessage('Timestamp must be numeric')
];

/**
 * GET /api/requests
 * Retrieve API request logs with pagination and filtering
 */
router.get('/', validateRequestsQuery, async (req, res) => {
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

    const {
      page = 1,
      limit = 50,
      method,
      endpoint,
      status,
      client_name,
      start_date,
      end_date,
      search,
      sort_by = 'timestamp',
      sort_order = 'DESC'
    } = req.query;

    // Build where clause for filtering
    const whereClause = {};
    const includeClause = [];

    // Add filters
    if (method) {
      whereClause.method = method;
    }

    if (endpoint) {
      whereClause.endpoint = {
        [Op.like]: `%${endpoint}%`
      };
    }

    if (status) {
      whereClause.status = status;
    }

    if (start_date || end_date) {
      whereClause.timestamp = {};
      if (start_date) {
        whereClause.timestamp[Op.gte] = new Date(start_date);
      }
      if (end_date) {
        whereClause.timestamp[Op.lte] = new Date(end_date);
      }
    }

    // Add search functionality
    if (search) {
      whereClause[Op.or] = [
        { endpoint: { [Op.like]: `%${search}%` } },
        { method: { [Op.like]: `%${search}%` } }
      ];
    }

    // Include ApiKey for client filtering
    const apiKeyInclude = {
      model: ApiKey,
      as: 'apiKey',
      attributes: ['client_name'],
      required: false
    };

    if (client_name) {
      apiKeyInclude.where = {
        client_name: {
          [Op.like]: `%${client_name}%`
        }
      };
      apiKeyInclude.required = true;
    }

    includeClause.push(apiKeyInclude);

    // Calculate offset for pagination
    const offset = (parseInt(page) - 1) * parseInt(limit);

    // Execute query with pagination and filtering
    const { count, rows } = await RequestLog.findAndCountAll({
      where: whereClause,
      include: includeClause,
      limit: parseInt(limit),
      offset: offset,
      order: [[sort_by, sort_order.toUpperCase()]],
      distinct: true
    });

    // Format response data
    const formattedRows = rows.map(row => ({
      id: row.id,
      method: row.method,
      endpoint: row.endpoint,
      status: row.status,
      latency_ms: row.latency_ms,
      timestamp: row.timestamp,
      client_name: row.apiKey ? row.apiKey.client_name : null,
      request_body: row.request_body,
      response_body: row.response_body
    }));

    // Calculate pagination metadata
    const totalPages = Math.ceil(count / parseInt(limit));
    const hasNextPage = parseInt(page) < totalPages;
    const hasPrevPage = parseInt(page) > 1;

    res.status(200).json({
      success: true,
      data: formattedRows,
      pagination: {
        current_page: parseInt(page),
        total_pages: totalPages,
        total_records: count,
        records_per_page: parseInt(limit),
        has_next_page: hasNextPage,
        has_prev_page: hasPrevPage
      },
      filters: {
        method,
        endpoint,
        status,
        client_name,
        start_date,
        end_date,
        search,
        sort_by,
        sort_order
      }
    });

  } catch (error) {
    global.logger.error('Error retrieving requests:', error);
    
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to retrieve requests',
        timestamp: new Date().toISOString()
      }
    });
  }
});

module.exports = router;