const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const axios = require('axios');
const { ExternalApi, ExternalApiLog } = require('../models');
const { Op } = require('sequelize');

const router = express.Router();

// Validation middleware for creating external APIs
const validateCreateExternalApi = [
  body('name')
    .isLength({ min: 1, max: 255 })
    .withMessage('API name must be between 1 and 255 characters')
    .trim(),
  body('base_url')
    .isURL()
    .withMessage('Base URL must be a valid URL')
    .trim(),
  body('description')
    .optional({ checkFalsy: true })
    .isLength({ max: 1000 })
    .withMessage('Description cannot exceed 1000 characters')
    .trim(),
  body('auth_type')
    .isIn(['none', 'api_key', 'bearer_token', 'basic_auth'])
    .withMessage('Auth type must be one of: none, api_key, bearer_token, basic_auth'),
  body('auth_config')
    .optional()
    .isObject()
    .withMessage('Auth config must be an object'),
  body('headers')
    .optional()
    .isObject()
    .withMessage('Headers must be an object'),
  body('timeout')
    .optional({ checkFalsy: true })
    .isInt({ min: 1000, max: 60000 })
    .withMessage('Timeout must be between 1000 and 60000 milliseconds')
    .toInt(),
  body('rate_limit')
    .optional({ checkFalsy: true })
    .isInt({ min: 1, max: 10000 })
    .withMessage('Rate limit must be between 1 and 10000 requests per minute')
    .toInt()
];

// Validation middleware for external API ID parameter
const validateExternalApiId = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('External API ID must be a positive integer')
    .toInt()
];

// Validation middleware for listing external APIs
const validateListExternalApis = [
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
  query('status')
    .optional({ checkFalsy: true })
    .isIn(['active', 'inactive', 'error'])
    .withMessage('Status must be one of: active, inactive, error'),
  query('_t')
    .optional()
    .isNumeric()
    .withMessage('Timestamp must be numeric')
];

/**
 * POST /api/external-apis
 * Create a new external API configuration
 */
router.post('/', validateCreateExternalApi, async (req, res) => {
  try {
    // Debug: Log the received data
    console.log('🔍 Received request body:', JSON.stringify(req.body, null, 2));
    console.log('🔍 Request headers:', req.headers['content-type']);
    
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.log('❌ Validation errors:', errors.array());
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
      name,
      base_url,
      description = '',
      auth_type = 'none',
      auth_config = {},
      headers = {},
      timeout = 10000,
      rate_limit = 60
    } = req.body;

    // Test the API connection (don't fail API creation if health check fails)
    let connectionStatus = 'unknown';
    let lastError = null;

    try {
      // Simple health check - just try to reach the base URL
      const testResponse = await axios.get(base_url, {
        timeout: 5000,
        headers: {
          'User-Agent': 'API-Manager-Health-Check/1.0'
        },
        validateStatus: () => true // Accept any status code
      });
      
      // Consider any response as "reachable"
      connectionStatus = testResponse.status < 500 ? 'active' : 'warning';
      console.log('✅ API reachability test:', { status: testResponse.status, connectionStatus });
      
    } catch (error) {
      // Even if health check fails, still create the API
      connectionStatus = 'unknown';
      lastError = `Health check failed: ${error.message}`;
      console.log('⚠️ API health check failed, but creating API anyway:', error.message);
    }

    // Create the external API record
    const newExternalApi = await ExternalApi.create({
      name,
      base_url,
      description,
      auth_type,
      auth_config: JSON.stringify(auth_config),
      headers: JSON.stringify(headers),
      timeout,
      rate_limit,
      status: connectionStatus,
      last_error: lastError,
      last_checked: new Date()
    });

    // Log the creation
    global.logger.info('External API created', {
      id: newExternalApi.id,
      name,
      base_url,
      status: connectionStatus
    });

    res.status(201).json({
      success: true,
      data: {
        id: newExternalApi.id,
        name: newExternalApi.name,
        base_url: newExternalApi.base_url,
        description: newExternalApi.description,
        auth_type: newExternalApi.auth_type,
        timeout: newExternalApi.timeout,
        rate_limit: newExternalApi.rate_limit,
        status: newExternalApi.status,
        last_error: newExternalApi.last_error,
        last_checked: newExternalApi.last_checked,
        created_at: newExternalApi.created_at
      },
      message: 'External API created successfully'
    });

  } catch (error) {
    global.logger.error('Error creating external API:', error);
    
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to create external API',
        timestamp: new Date().toISOString()
      }
    });
  }
});

/**
 * GET /api/external-apis
 * List all external APIs with pagination and search
 */
router.get('/', validateListExternalApis, async (req, res) => {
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
    const status = req.query.status;
    const offset = (page - 1) * limit;

    // Build where clause for search and filtering
    const whereClause = {};
    
    if (search) {
      whereClause[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { description: { [Op.like]: `%${search}%` } },
        { base_url: { [Op.like]: `%${search}%` } }
      ];
    }

    if (status) {
      whereClause.status = status;
    }

    // Get external APIs with pagination
    const { count, rows: externalApis } = await ExternalApi.findAndCountAll({
      where: whereClause,
      attributes: [
        'id', 'name', 'base_url', 'description', 'auth_type', 
        'timeout', 'rate_limit', 'status', 'last_error', 
        'last_checked', 'created_at', 'updated_at'
      ],
      order: [['created_at', 'DESC']],
      limit,
      offset
    });

    // Format the response data
    const formattedApis = externalApis.map(api => ({
      ...api.toJSON(),
      auth_config: undefined, // Don't expose sensitive auth data
      headers: undefined // Don't expose sensitive headers
    }));

    // Calculate pagination info
    const totalPages = Math.ceil(count / limit);
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;

    res.status(200).json({
      success: true,
      data: {
        apis: formattedApis,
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
    global.logger.error('Error listing external APIs:', error);
    
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to retrieve external APIs',
        timestamp: new Date().toISOString()
      }
    });
  }
});

/**
 * GET /api/external-apis/:id
 * Get details of a specific external API
 */
router.get('/:id', validateExternalApiId, async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid external API ID',
          details: errors.array(),
          timestamp: new Date().toISOString()
        }
      });
    }

    const { id } = req.params;

    // Find the external API
    const externalApi = await ExternalApi.findByPk(id);

    if (!externalApi) {
      return res.status(404).json({
        error: {
          code: 'API_NOT_FOUND',
          message: 'External API not found',
          timestamp: new Date().toISOString()
        }
      });
    }

    // Get usage statistics for this API
    const now = new Date();
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

    const [totalRequests, requestsLast24h, requestsLastHour, avgResponseTime] = await Promise.all([
      ExternalApiLog.count({ where: { external_api_id: id } }),
      ExternalApiLog.count({ 
        where: { 
          external_api_id: id,
          timestamp: { [Op.gte]: oneDayAgo }
        }
      }),
      ExternalApiLog.count({ 
        where: { 
          external_api_id: id,
          timestamp: { [Op.gte]: oneHourAgo }
        }
      }),
      ExternalApiLog.findOne({
        where: { external_api_id: id },
        attributes: [[ExternalApiLog.sequelize.fn('AVG', ExternalApiLog.sequelize.col('response_time')), 'avg_response_time']]
      })
    ]);

    res.status(200).json({
      success: true,
      data: {
        ...externalApi.toJSON(),
        auth_config: undefined, // Don't expose sensitive auth data in details
        usage_stats: {
          total_requests: totalRequests,
          requests_last_24h: requestsLast24h,
          requests_last_hour: requestsLastHour,
          avg_response_time: Math.round(avgResponseTime?.dataValues?.avg_response_time || 0)
        }
      }
    });

  } catch (error) {
    global.logger.error('Error retrieving external API:', error);
    
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to retrieve external API',
        timestamp: new Date().toISOString()
      }
    });
  }
});

/**
 * PUT /api/external-apis/:id
 * Update an existing external API
 */
router.put('/:id', [...validateExternalApiId, ...validateCreateExternalApi], async (req, res) => {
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
    const {
      name,
      base_url,
      description,
      auth_type,
      auth_config,
      headers,
      timeout,
      rate_limit
    } = req.body;

    // Find the external API
    const externalApi = await ExternalApi.findByPk(id);

    if (!externalApi) {
      return res.status(404).json({
        error: {
          code: 'API_NOT_FOUND',
          message: 'External API not found',
          timestamp: new Date().toISOString()
        }
      });
    }

    // Test the updated API connection
    let connectionStatus = 'unknown';
    let lastError = null;

    try {
      const testResponse = await axios.get(base_url, {
        timeout: 5000,
        headers: {
          'User-Agent': 'API-Manager-Health-Check/1.0',
          ...headers
        }
      });
      connectionStatus = testResponse.status < 400 ? 'active' : 'error';
    } catch (error) {
      connectionStatus = 'error';
      lastError = error.message;
    }

    // Update the external API
    await externalApi.update({
      name,
      base_url,
      description,
      auth_type,
      auth_config: JSON.stringify(auth_config || {}),
      headers: JSON.stringify(headers || {}),
      timeout,
      rate_limit,
      status: connectionStatus,
      last_error: lastError,
      last_checked: new Date()
    });

    // Log the update
    global.logger.info('External API updated', {
      id: externalApi.id,
      name,
      base_url,
      status: connectionStatus
    });

    res.status(200).json({
      success: true,
      data: {
        id: externalApi.id,
        name: externalApi.name,
        base_url: externalApi.base_url,
        description: externalApi.description,
        auth_type: externalApi.auth_type,
        timeout: externalApi.timeout,
        rate_limit: externalApi.rate_limit,
        status: externalApi.status,
        last_error: externalApi.last_error,
        last_checked: externalApi.last_checked,
        updated_at: externalApi.updated_at
      },
      message: 'External API updated successfully'
    });

  } catch (error) {
    global.logger.error('Error updating external API:', error);
    
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to update external API',
        timestamp: new Date().toISOString()
      }
    });
  }
});

/**
 * DELETE /api/external-apis/:id
 * Delete an external API configuration
 */
router.delete('/:id', validateExternalApiId, async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid external API ID',
          details: errors.array(),
          timestamp: new Date().toISOString()
        }
      });
    }

    const { id } = req.params;

    // Find the external API
    const externalApi = await ExternalApi.findByPk(id);

    if (!externalApi) {
      return res.status(404).json({
        error: {
          code: 'API_NOT_FOUND',
          message: 'External API not found',
          timestamp: new Date().toISOString()
        }
      });
    }

    // Store API info for logging before deletion
    const apiInfo = {
      id: externalApi.id,
      name: externalApi.name,
      base_url: externalApi.base_url
    };

    // Delete the external API (this will cascade delete logs if configured)
    await externalApi.destroy();

    // Log the deletion
    global.logger.info('External API deleted', apiInfo);

    res.status(200).json({
      success: true,
      message: 'External API deleted successfully'
    });

  } catch (error) {
    global.logger.error('Error deleting external API:', error);
    
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to delete external API',
        timestamp: new Date().toISOString()
      }
    });
  }
});

/**
 * GET /api/external-apis/:id/statistics
 * Get detailed statistics for an external API
 */
router.get('/:id/statistics', validateExternalApiId, async (req, res) => {
  try {
    const { id } = req.params;

    // Find the external API
    const externalApi = await ExternalApi.findByPk(id);

    if (!externalApi) {
      return res.status(404).json({
        error: {
          code: 'API_NOT_FOUND',
          message: 'External API not found',
          timestamp: new Date().toISOString()
        }
      });
    }

    // Get statistics from monitoring service
    const externalApiMonitoringService = require('../services/externalApiMonitoringService');
    const statistics = await externalApiMonitoringService.getApiStatistics(id);

    if (!statistics) {
      return res.status(500).json({
        error: {
          code: 'STATISTICS_ERROR',
          message: 'Failed to retrieve API statistics',
          timestamp: new Date().toISOString()
        }
      });
    }

    res.status(200).json({
      success: true,
      data: {
        api: {
          id: externalApi.id,
          name: externalApi.name,
          base_url: externalApi.base_url,
          status: externalApi.status,
          last_checked: externalApi.last_checked
        },
        statistics,
        timestamp: new Date().toISOString()
      }
    });

  } catch (error) {
    global.logger.error('Error retrieving external API statistics:', error);
    
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to retrieve API statistics',
        timestamp: new Date().toISOString()
      }
    });
  }
});

/**
 * POST /api/external-apis/:id/test
 * Test connection to an external API
 */
router.post('/:id/test', validateExternalApiId, async (req, res) => {
  try {
    const { id } = req.params;

    // Find the external API
    const externalApi = await ExternalApi.findByPk(id);

    if (!externalApi) {
      return res.status(404).json({
        error: {
          code: 'API_NOT_FOUND',
          message: 'External API not found',
          timestamp: new Date().toISOString()
        }
      });
    }

    const startTime = Date.now();
    let testResult = {
      success: false,
      status_code: null,
      response_time: 0,
      error: null,
      timestamp: new Date().toISOString()
    };

    try {
      // Parse stored configuration
      const headers = JSON.parse(externalApi.headers || '{}');
      const authConfig = JSON.parse(externalApi.auth_config || '{}');

      // Build request headers with authentication
      const requestHeaders = {
        'User-Agent': 'API-Manager-Test/1.0',
        ...headers
      };

      // Add authentication headers based on auth type
      if (externalApi.auth_type === 'api_key' && authConfig.key && authConfig.value) {
        requestHeaders[authConfig.key] = authConfig.value;
      } else if (externalApi.auth_type === 'bearer_token' && authConfig.token) {
        requestHeaders['Authorization'] = `Bearer ${authConfig.token}`;
      } else if (externalApi.auth_type === 'basic_auth' && authConfig.username && authConfig.password) {
        const credentials = Buffer.from(`${authConfig.username}:${authConfig.password}`).toString('base64');
        requestHeaders['Authorization'] = `Basic ${credentials}`;
      }

      // Make test request
      const response = await axios.get(externalApi.base_url, {
        timeout: externalApi.timeout || 10000,
        headers: requestHeaders,
        validateStatus: () => true // Don't throw on non-2xx status codes
      });

      const responseTime = Date.now() - startTime;

      testResult = {
        success: response.status < 400,
        status_code: response.status,
        response_time: responseTime,
        error: response.status >= 400 ? `HTTP ${response.status}: ${response.statusText}` : null,
        timestamp: new Date().toISOString()
      };

      // Update the external API status
      await externalApi.update({
        status: testResult.success ? 'active' : 'error',
        last_error: testResult.error,
        last_checked: new Date()
      });

      // Log the test result
      await ExternalApiLog.create({
        external_api_id: id,
        method: 'GET',
        endpoint: externalApi.base_url,
        status_code: response.status,
        response_time: responseTime,
        success: testResult.success,
        error_message: testResult.error,
        timestamp: new Date()
      });

    } catch (error) {
      const responseTime = Date.now() - startTime;
      
      testResult = {
        success: false,
        status_code: null,
        response_time: responseTime,
        error: error.message,
        timestamp: new Date().toISOString()
      };

      // Update the external API status
      await externalApi.update({
        status: 'error',
        last_error: error.message,
        last_checked: new Date()
      });

      // Log the failed test
      await ExternalApiLog.create({
        external_api_id: id,
        method: 'GET',
        endpoint: externalApi.base_url,
        status_code: null,
        response_time: responseTime,
        success: false,
        error_message: error.message,
        timestamp: new Date()
      });
    }

    res.status(200).json({
      success: true,
      data: testResult
    });

  } catch (error) {
    global.logger.error('Error testing external API:', error);
    
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to test external API',
        timestamp: new Date().toISOString()
      }
    });
  }
});

/**
 * GET /api/external-apis/:id/metrics
 * Get metrics for a specific external API
 */
router.get('/:id/metrics', validateExternalApiId, async (req, res) => {
  try {
    const { id } = req.params;

    // Find the external API
    const externalApi = await ExternalApi.findByPk(id);

    if (!externalApi) {
      return res.status(404).json({
        error: {
          code: 'API_NOT_FOUND',
          message: 'External API not found',
          timestamp: new Date().toISOString()
        }
      });
    }

    // Get time range (default to last 15 minutes)
    const now = new Date();
    const fifteenMinutesAgo = new Date(now.getTime() - 15 * 60 * 1000);

    // Get logs for this API in the time range
    const logs = await ExternalApiLog.findAll({
      where: {
        external_api_id: id,
        timestamp: {
          [Op.gte]: fifteenMinutesAgo
        }
      },
      order: [['timestamp', 'ASC']]
    });

    // Calculate metrics
    const totalRequests = logs.length;
    const successfulRequests = logs.filter(log => log.success).length;
    const errorRate = totalRequests > 0 ? ((totalRequests - successfulRequests) / totalRequests) * 100 : 0;
    const avgLatency = totalRequests > 0 ? logs.reduce((sum, log) => sum + log.response_time, 0) / totalRequests : 0;

    // Calculate RPS (requests per second)
    const timeRangeSeconds = 15 * 60; // 15 minutes in seconds
    const rps = totalRequests / timeRangeSeconds;

    // Group logs by minute for chart data
    const chartData = [];
    const minuteGroups = {};

    logs.forEach(log => {
      const minute = new Date(log.timestamp);
      minute.setSeconds(0, 0); // Round to minute
      const key = minute.toISOString();
      
      if (!minuteGroups[key]) {
        minuteGroups[key] = { timestamp: key, requests: 0 };
      }
      minuteGroups[key].requests++;
    });

    // Fill in missing minutes with 0 requests
    for (let i = 0; i < 15; i++) {
      const minute = new Date(now.getTime() - i * 60 * 1000);
      minute.setSeconds(0, 0);
      const key = minute.toISOString();
      
      if (!minuteGroups[key]) {
        minuteGroups[key] = { timestamp: key, requests: 0 };
      }
    }

    // Sort chart data by timestamp
    Object.values(minuteGroups).forEach(group => chartData.push(group));
    chartData.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

    // Recent activity (last 50 logs)
    const recentActivity = logs.slice(-50).map(log => ({
      timestamp: log.timestamp,
      method: log.method || 'GET',
      endpoint: log.endpoint,
      status: log.status_code,
      latency_ms: log.response_time,
      client_name: 'External API Monitor'
    }));

    res.status(200).json({
      success: true,
      data: {
        overview: {
          total_requests: totalRequests,
          rps: Math.round(rps * 100) / 100,
          avg_latency_ms: Math.round(avgLatency),
          error_rate_percent: Math.round(errorRate * 100) / 100,
          active_users: 1, // External API monitoring
          time_range: '15m',
          period_start: fifteenMinutesAgo.toISOString(),
          period_end: now.toISOString()
        },
        chart_data: chartData,
        recent_activity: recentActivity
      }
    });

  } catch (error) {
    global.logger.error('Error retrieving external API metrics:', error);
    
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to retrieve API metrics',
        timestamp: new Date().toISOString()
      }
    });
  }
});

/**
 * GET /api/external-apis/:id/traffic
 * Get traffic data for a specific external API
 */
router.get('/:id/traffic', validateExternalApiId, async (req, res) => {
  try {
    const { id } = req.params;
    const { time_range = '1hour', group_by = 'endpoint', limit = 20 } = req.query;

    // Find the external API
    const externalApi = await ExternalApi.findByPk(id);

    if (!externalApi) {
      return res.status(404).json({
        error: {
          code: 'API_NOT_FOUND',
          message: 'External API not found',
          timestamp: new Date().toISOString()
        }
      });
    }

    // Calculate time range
    const now = new Date();
    let startTime;
    
    switch (time_range) {
      case '15min':
        startTime = new Date(now.getTime() - 15 * 60 * 1000);
        break;
      case '1hour':
        startTime = new Date(now.getTime() - 60 * 60 * 1000);
        break;
      case '1day':
        startTime = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case '7days':
        startTime = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      default:
        startTime = new Date(now.getTime() - 60 * 60 * 1000);
    }

    // Get logs for this API in the time range
    const logs = await ExternalApiLog.findAll({
      where: {
        external_api_id: id,
        timestamp: {
          [Op.gte]: startTime
        }
      },
      order: [['timestamp', 'ASC']]
    });

    // Group by endpoint or time based on group_by parameter
    let trafficData = [];
    
    if (group_by === 'endpoint') {
      const endpointGroups = {};
      logs.forEach(log => {
        const endpoint = log.endpoint || externalApi.base_url;
        if (!endpointGroups[endpoint]) {
          endpointGroups[endpoint] = {
            endpoint,
            request_count: 0,
            avg_latency: 0,
            total_latency: 0,
            first_request: log.timestamp,
            last_request: log.timestamp
          };
        }
        endpointGroups[endpoint].request_count++;
        endpointGroups[endpoint].total_latency += log.response_time;
        endpointGroups[endpoint].last_request = log.timestamp;
      });

      trafficData = Object.values(endpointGroups).map(group => ({
        ...group,
        avg_latency: Math.round(group.total_latency / group.request_count)
      }));
    } else {
      // Group by time (hour)
      const hourGroups = {};
      logs.forEach(log => {
        const hour = new Date(log.timestamp);
        hour.setMinutes(0, 0, 0);
        const key = hour.toISOString();
        
        if (!hourGroups[key]) {
          hourGroups[key] = {
            hour: key,
            request_count: 0,
            avg_latency: 0,
            total_latency: 0
          };
        }
        hourGroups[key].request_count++;
        hourGroups[key].total_latency += log.response_time;
      });

      trafficData = Object.values(hourGroups).map(group => ({
        ...group,
        avg_latency: Math.round(group.total_latency / group.request_count)
      }));
    }

    res.status(200).json({
      success: true,
      data: trafficData.slice(0, parseInt(limit)),
      metadata: {
        api_name: externalApi.name,
        group_by,
        time_range,
        start_time: startTime.toISOString(),
        end_time: now.toISOString(),
        total_records: trafficData.length,
        limit: parseInt(limit)
      }
    });

  } catch (error) {
    global.logger.error('Error retrieving external API traffic:', error);
    
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to retrieve API traffic data',
        timestamp: new Date().toISOString()
      }
    });
  }
});

/**
 * GET /api/external-apis/:id/rate-limits
 * Get rate limiting info for a specific external API
 */
router.get('/:id/rate-limits', validateExternalApiId, async (req, res) => {
  try {
    const { id } = req.params;

    // Find the external API
    const externalApi = await ExternalApi.findByPk(id);

    if (!externalApi) {
      return res.status(404).json({
        error: {
          code: 'API_NOT_FOUND',
          message: 'External API not found',
          timestamp: new Date().toISOString()
        }
      });
    }

    // Calculate usage statistics
    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    const [hourlyRequests, dailyRequests] = await Promise.all([
      ExternalApiLog.count({
        where: {
          external_api_id: id,
          timestamp: { [Op.gte]: oneHourAgo }
        }
      }),
      ExternalApiLog.count({
        where: {
          external_api_id: id,
          timestamp: { [Op.gte]: oneDayAgo }
        }
      })
    ]);

    // Calculate current usage rates
    const currentRatePerMinute = Math.round(hourlyRequests / 60);
    const currentRatePerHour = hourlyRequests;
    const utilizationPercent = externalApi.rate_limit > 0 ? 
      Math.round((currentRatePerMinute / externalApi.rate_limit) * 100) : 0;

    res.status(200).json({
      success: true,
      data: {
        api_info: {
          id: externalApi.id,
          name: externalApi.name,
          configured_rate_limit: externalApi.rate_limit,
          timeout: externalApi.timeout
        },
        current_usage: {
          requests_last_hour: hourlyRequests,
          requests_last_day: dailyRequests,
          current_rate_per_minute: currentRatePerMinute,
          current_rate_per_hour: currentRatePerHour,
          utilization_percent: utilizationPercent
        },
        limits: {
          rate_limit_per_minute: externalApi.rate_limit,
          timeout_ms: externalApi.timeout,
          status: utilizationPercent > 90 ? 'warning' : utilizationPercent > 70 ? 'caution' : 'normal'
        }
      }
    });

  } catch (error) {
    global.logger.error('Error retrieving external API rate limits:', error);
    
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to retrieve API rate limit data',
        timestamp: new Date().toISOString()
      }
    });
  }
});

/**
 * GET /api/external-apis/:id/health
 * Get health status for a specific external API
 */
router.get('/:id/health', validateExternalApiId, async (req, res) => {
  try {
    const { id } = req.params;

    // Find the external API
    const externalApi = await ExternalApi.findByPk(id);

    if (!externalApi) {
      return res.status(404).json({
        error: {
          code: 'API_NOT_FOUND',
          message: 'External API not found',
          timestamp: new Date().toISOString()
        }
      });
    }

    // Get recent health check results
    const now = new Date();
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    const recentLogs = await ExternalApiLog.findAll({
      where: {
        external_api_id: id,
        timestamp: { [Op.gte]: oneDayAgo }
      },
      order: [['timestamp', 'DESC']],
      limit: 100
    });

    // Calculate health metrics
    const totalChecks = recentLogs.length;
    const successfulChecks = recentLogs.filter(log => log.success).length;
    const uptime = totalChecks > 0 ? (successfulChecks / totalChecks) * 100 : 0;
    
    const avgResponseTime = totalChecks > 0 ? 
      recentLogs.reduce((sum, log) => sum + log.response_time, 0) / totalChecks : 0;

    // Get recent errors
    const recentErrors = recentLogs
      .filter(log => !log.success)
      .slice(0, 5)
      .map(log => ({
        timestamp: log.timestamp,
        error: log.error_message,
        status_code: log.status_code
      }));

    // Determine overall health status
    let healthStatus = 'up';
    if (uptime < 50) {
      healthStatus = 'down';
    } else if (uptime < 90) {
      healthStatus = 'warning';
    }

    res.status(200).json({
      success: true,
      data: {
        api_info: {
          id: externalApi.id,
          name: externalApi.name,
          base_url: externalApi.base_url,
          auth_type: externalApi.auth_type
        },
        health_status: {
          status: healthStatus,
          uptime_percent: Math.round(uptime * 100) / 100,
          avg_response_time: Math.round(avgResponseTime),
          last_checked: externalApi.last_checked,
          last_error: externalApi.last_error
        },
        statistics: {
          total_checks_24h: totalChecks,
          successful_checks: successfulChecks,
          failed_checks: totalChecks - successfulChecks,
          success_rate: Math.round(uptime * 100) / 100
        },
        recent_errors: recentErrors
      }
    });

  } catch (error) {
    global.logger.error('Error retrieving external API health:', error);
    
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to retrieve API health data',
        timestamp: new Date().toISOString()
      }
    });
  }
});

/**
 * GET /api/external-apis/:id/logs
 * Get logs for a specific external API
 */
router.get('/:id/logs', validateExternalApiId, async (req, res) => {
  try {
    const { id } = req.params;
    const { limit = 50, sortBy = 'timestamp', sortOrder = 'desc', search } = req.query;

    // Find the external API
    const externalApi = await ExternalApi.findByPk(id);

    if (!externalApi) {
      return res.status(404).json({
        error: {
          code: 'API_NOT_FOUND',
          message: 'External API not found',
          timestamp: new Date().toISOString()
        }
      });
    }

    // Build where clause
    const whereClause = {
      external_api_id: id
    };

    if (search) {
      whereClause[Op.or] = [
        { endpoint: { [Op.like]: `%${search}%` } },
        { error_message: { [Op.like]: `%${search}%` } }
      ];
    }

    // Get logs
    const logs = await ExternalApiLog.findAll({
      where: whereClause,
      order: [[sortBy, sortOrder.toUpperCase()]],
      limit: parseInt(limit)
    });

    // Format logs for frontend
    const formattedLogs = logs.map(log => ({
      id: log.id,
      timestamp: log.timestamp,
      method: log.method || 'GET',
      endpoint: log.endpoint,
      status_code: log.status_code,
      response_time: log.response_time,
      success: log.success,
      error_message: log.error_message,
      client_name: 'External API Monitor'
    }));

    res.status(200).json({
      success: true,
      logs: formattedLogs,
      total: logs.length
    });

  } catch (error) {
    global.logger.error('Error retrieving external API logs:', error);
    
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to retrieve API logs',
        timestamp: new Date().toISOString()
      }
    });
  }
});

module.exports = router;