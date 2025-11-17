const express = require('express');
const { query, validationResult } = require('express-validator');
const { RequestLog, ApiKey } = require('../models');
const { Op, fn, col } = require('sequelize');

const router = express.Router();

// Validation middleware for logs endpoint
const validateLogsQuery = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 1000 })
    .withMessage('Limit must be between 1 and 1000'),
  query('method')
    .optional({ checkFalsy: true })
    .isIn(['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'])
    .withMessage('Invalid HTTP method'),
  query('endpoint')
    .optional({ checkFalsy: true })
    .isLength({ min: 1, max: 500 })
    .withMessage('Endpoint filter must be between 1 and 500 characters'),
  query('status')
    .optional()
    .isInt({ min: 100, max: 599 })
    .withMessage('Status must be a valid HTTP status code'),
  query('status_range')
    .optional({ checkFalsy: true })
    .isIn(['2xx', '3xx', '4xx', '5xx'])
    .withMessage('Status range must be one of: 2xx, 3xx, 4xx, 5xx'),
  query('client_name')
    .optional({ checkFalsy: true })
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
  query('min_latency')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Minimum latency must be a non-negative integer'),
  query('max_latency')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Maximum latency must be a non-negative integer'),
  query('search')
    .optional({ checkFalsy: true })
    .isLength({ min: 1, max: 255 })
    .withMessage('Search term must be between 1 and 255 characters'),
  query('search_fields')
    .optional({ checkFalsy: true })
    .custom((value) => {
      const validFields = ['endpoint', 'method', 'request_body', 'response_body', 'client_name'];
      const fields = value.split(',');
      return fields.every(field => validFields.includes(field.trim()));
    })
    .withMessage('Search fields must be comma-separated list of: endpoint, method, request_body, response_body, client_name'),
  query('sort_by')
    .optional()
    .isIn(['timestamp', 'method', 'endpoint', 'status', 'latency_ms', 'client_name'])
    .withMessage('Invalid sort field'),
  query('sort_order')
    .optional()
    .isIn(['ASC', 'DESC'])
    .withMessage('Sort order must be ASC or DESC'),
  query('include_body')
    .optional()
    .isBoolean()
    .withMessage('Include body must be a boolean'),
  query('export_format')
    .optional({ checkFalsy: true })
    .isIn(['json', 'csv'])
    .withMessage('Export format must be json or csv'),
  query('_t')
    .optional()
    .isNumeric()
    .withMessage('Timestamp must be numeric')
];

/**
 * GET /api/logs
 * Retrieve detailed request logs with advanced filtering and search capabilities
 */
router.get('/', validateLogsQuery, async (req, res) => {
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
      status_range,
      client_name,
      start_date,
      end_date,
      min_latency,
      max_latency,
      search,
      search_fields = 'endpoint,method',
      sort_by = 'timestamp',
      sort_order = 'DESC',
      include_body = false,
      export_format
    } = req.query;

    // Build where clause for filtering
    const whereClause = {};
    const includeClause = [];

    // Method filter
    if (method) {
      whereClause.method = method;
    }

    // Endpoint filter (partial match)
    if (endpoint) {
      whereClause.endpoint = {
        [Op.like]: `%${endpoint}%`
      };
    }

    // Status filters
    if (status) {
      whereClause.status = status;
    } else if (status_range) {
      const rangeStart = parseInt(status_range.charAt(0)) * 100;
      const rangeEnd = rangeStart + 99;
      whereClause.status = {
        [Op.between]: [rangeStart, rangeEnd]
      };
    }

    // Date range filter
    if (start_date || end_date) {
      whereClause.timestamp = {};
      if (start_date) {
        whereClause.timestamp[Op.gte] = new Date(start_date);
      }
      if (end_date) {
        whereClause.timestamp[Op.lte] = new Date(end_date);
      }
    }

    // Latency range filter
    if (min_latency || max_latency) {
      whereClause.latency_ms = {};
      if (min_latency) {
        whereClause.latency_ms[Op.gte] = parseInt(min_latency);
      }
      if (max_latency) {
        whereClause.latency_ms[Op.lte] = parseInt(max_latency);
      }
    }

    // Include ApiKey for client filtering and data
    const apiKeyInclude = {
      model: ApiKey,
      as: 'apiKey',
      attributes: ['client_name', 'api_key'],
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

    // Advanced search functionality
    if (search) {
      const searchFieldsArray = search_fields.split(',').map(field => field.trim());
      const searchConditions = [];

      searchFieldsArray.forEach(field => {
        switch (field) {
          case 'endpoint':
            searchConditions.push({ endpoint: { [Op.like]: `%${search}%` } });
            break;
          case 'method':
            searchConditions.push({ method: { [Op.like]: `%${search}%` } });
            break;
          case 'request_body':
            searchConditions.push({ request_body: { [Op.like]: `%${search}%` } });
            break;
          case 'response_body':
            searchConditions.push({ response_body: { [Op.like]: `%${search}%` } });
            break;
          case 'client_name':
            // This will be handled in the include clause
            break;
        }
      });

      if (searchConditions.length > 0) {
        whereClause[Op.or] = searchConditions;
      }

      // Handle client_name search separately
      if (searchFieldsArray.includes('client_name')) {
        if (!apiKeyInclude.where) {
          apiKeyInclude.where = {};
        }
        apiKeyInclude.where[Op.or] = [
          ...(apiKeyInclude.where[Op.or] || []),
          { client_name: { [Op.like]: `%${search}%` } }
        ];
      }
    }

    // Determine attributes to select
    let attributes = [
      'id', 'method', 'endpoint', 'status', 'latency_ms', 'timestamp'
    ];

    if (include_body === 'true' || include_body === true) {
      attributes.push('request_body', 'response_body');
    }

    // Handle export vs pagination
    let queryOptions = {
      where: whereClause,
      include: includeClause,
      attributes,
      order: [[sort_by, sort_order.toUpperCase()]]
    };

    if (export_format) {
      // For export, don't paginate but limit to reasonable size
      queryOptions.limit = 10000;
    } else {
      // Regular pagination
      const offset = (parseInt(page) - 1) * parseInt(limit);
      queryOptions.limit = parseInt(limit);
      queryOptions.offset = offset;
    }

    // Execute query
    let result;
    if (export_format) {
      result = { rows: await RequestLog.findAll(queryOptions) };
    } else {
      result = await RequestLog.findAndCountAll({
        ...queryOptions,
        distinct: true
      });
    }

    // Format response data
    const formattedRows = result.rows.map(row => {
      const formatted = {
        id: row.id,
        method: row.method,
        endpoint: row.endpoint,
        status: row.status,
        latency_ms: row.latency_ms,
        timestamp: row.timestamp,
        client_name: row.apiKey ? row.apiKey.client_name : null,
        api_key: row.apiKey ? row.apiKey.api_key : null
      };

      if (include_body === 'true' || include_body === true) {
        formatted.request_body = row.request_body;
        formatted.response_body = row.response_body;
      }

      return formatted;
    });

    // Handle export formats
    if (export_format === 'csv') {
      const csvHeaders = [
        'ID', 'Method', 'Endpoint', 'Status', 'Latency (ms)', 'Timestamp', 'Client Name', 'API Key'
      ];
      
      if (include_body === 'true' || include_body === true) {
        csvHeaders.push('Request Body', 'Response Body');
      }

      let csvContent = csvHeaders.join(',') + '\n';
      
      formattedRows.forEach(row => {
        const csvRow = [
          row.id,
          row.method,
          `"${row.endpoint}"`,
          row.status,
          row.latency_ms,
          row.timestamp,
          `"${row.client_name || ''}"`,
          `"${row.api_key || ''}"`
        ];

        if (include_body === 'true' || include_body === true) {
          csvRow.push(
            `"${(row.request_body || '').replace(/"/g, '""')}"`,
            `"${(row.response_body || '').replace(/"/g, '""')}"`
          );
        }

        csvContent += csvRow.join(',') + '\n';
      });

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="api-logs-${new Date().toISOString().split('T')[0]}.csv"`);
      return res.send(csvContent);
    }

    if (export_format === 'json') {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="api-logs-${new Date().toISOString().split('T')[0]}.json"`);
      return res.json({
        export_timestamp: new Date().toISOString(),
        total_records: formattedRows.length,
        filters: {
          method, endpoint, status, status_range, client_name,
          start_date, end_date, min_latency, max_latency,
          search, search_fields, sort_by, sort_order
        },
        data: formattedRows
      });
    }

    // Regular response with pagination
    const totalPages = Math.ceil(result.count / parseInt(limit));
    const hasNextPage = parseInt(page) < totalPages;
    const hasPrevPage = parseInt(page) > 1;

    res.status(200).json({
      success: true,
      data: formattedRows,
      pagination: {
        current_page: parseInt(page),
        total_pages: totalPages,
        total_records: result.count,
        records_per_page: parseInt(limit),
        has_next_page: hasNextPage,
        has_prev_page: hasPrevPage
      },
      filters: {
        method, endpoint, status, status_range, client_name,
        start_date, end_date, min_latency, max_latency,
        search, search_fields, sort_by, sort_order, include_body
      }
    });

  } catch (error) {
    global.logger.error('Error retrieving logs:', error);
    
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to retrieve logs',
        timestamp: new Date().toISOString()
      }
    });
  }
});

/**
 * GET /api/logs/search
 * Advanced search endpoint with full-text search capabilities
 */
router.get('/search', [
  query('q')
    .notEmpty()
    .isLength({ min: 1, max: 255 })
    .withMessage('Search query is required and must be between 1 and 255 characters'),
  query('fields')
    .optional()
    .custom((value) => {
      const validFields = ['endpoint', 'method', 'request_body', 'response_body', 'client_name'];
      const fields = value.split(',');
      return fields.every(field => validFields.includes(field.trim()));
    })
    .withMessage('Search fields must be comma-separated list of: endpoint, method, request_body, response_body, client_name'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('_t')
    .optional()
    .isNumeric()
    .withMessage('Timestamp must be numeric')
], async (req, res) => {
  try {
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
      q: searchQuery,
      fields = 'endpoint,method,request_body,response_body',
      limit = 50
    } = req.query;

    const searchFields = fields.split(',').map(field => field.trim());
    const searchConditions = [];

    // Build search conditions for each field
    searchFields.forEach(field => {
      switch (field) {
        case 'endpoint':
          searchConditions.push({ endpoint: { [Op.like]: `%${searchQuery}%` } });
          break;
        case 'method':
          searchConditions.push({ method: { [Op.like]: `%${searchQuery}%` } });
          break;
        case 'request_body':
          searchConditions.push({ request_body: { [Op.like]: `%${searchQuery}%` } });
          break;
        case 'response_body':
          searchConditions.push({ response_body: { [Op.like]: `%${searchQuery}%` } });
          break;
      }
    });

    const includeClause = [{
      model: ApiKey,
      as: 'apiKey',
      attributes: ['client_name'],
      required: false
    }];

    // Handle client_name search
    if (searchFields.includes('client_name')) {
      includeClause[0].where = {
        client_name: { [Op.like]: `%${searchQuery}%` }
      };
    }

    const searchResults = await RequestLog.findAll({
      where: searchConditions.length > 0 ? { [Op.or]: searchConditions } : {},
      include: includeClause,
      attributes: [
        'id', 'method', 'endpoint', 'status', 'latency_ms', 'timestamp',
        'request_body', 'response_body'
      ],
      order: [['timestamp', 'DESC']],
      limit: parseInt(limit)
    });

    const formattedResults = searchResults.map(row => ({
      id: row.id,
      method: row.method,
      endpoint: row.endpoint,
      status: row.status,
      latency_ms: row.latency_ms,
      timestamp: row.timestamp,
      client_name: row.apiKey ? row.apiKey.client_name : null,
      request_body: row.request_body,
      response_body: row.response_body,
      // Add relevance score based on matches
      relevance_score: calculateRelevanceScore(row, searchQuery, searchFields)
    }));

    // Sort by relevance score
    formattedResults.sort((a, b) => b.relevance_score - a.relevance_score);

    res.status(200).json({
      success: true,
      data: formattedResults,
      search_metadata: {
        query: searchQuery,
        fields: searchFields,
        total_results: formattedResults.length,
        limit: parseInt(limit)
      }
    });

  } catch (error) {
    global.logger.error('Error performing search:', error);
    
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to perform search',
        timestamp: new Date().toISOString()
      }
    });
  }
});

/**
 * Calculate relevance score for search results
 */
function calculateRelevanceScore(row, searchQuery, searchFields) {
  let score = 0;
  const query = searchQuery.toLowerCase();

  searchFields.forEach(field => {
    let fieldValue = '';
    
    switch (field) {
      case 'endpoint':
        fieldValue = row.endpoint || '';
        break;
      case 'method':
        fieldValue = row.method || '';
        break;
      case 'request_body':
        fieldValue = row.request_body || '';
        break;
      case 'response_body':
        fieldValue = row.response_body || '';
        break;
      case 'client_name':
        fieldValue = row.apiKey ? row.apiKey.client_name || '' : '';
        break;
    }

    fieldValue = fieldValue.toLowerCase();
    
    // Exact match gets highest score
    if (fieldValue === query) {
      score += 10;
    }
    // Starts with query gets high score
    else if (fieldValue.startsWith(query)) {
      score += 5;
    }
    // Contains query gets medium score
    else if (fieldValue.includes(query)) {
      score += 2;
    }
  });

  return score;
}

module.exports = router;