const express = require('express');
const { query, validationResult } = require('express-validator');
const { RequestLog, ApiKey } = require('../models');
const { Op, fn, col, literal } = require('sequelize');
const { sequelize } = require('../config/database');

const router = express.Router();

// Validation middleware for traffic endpoint
const validateTrafficQuery = [
  query('time_range')
    .optional()
    .isIn(['15min', '1hour', '1day', '7days', '30days'])
    .withMessage('Time range must be one of: 15min, 1hour, 1day, 7days, 30days'),
  query('start_date')
    .optional()
    .isISO8601()
    .withMessage('Start date must be a valid ISO 8601 date'),
  query('end_date')
    .optional()
    .isISO8601()
    .withMessage('End date must be a valid ISO 8601 date'),
  query('group_by')
    .optional()
    .isIn(['endpoint', 'client', 'hour', 'day'])
    .withMessage('Group by must be one of: endpoint, client, hour, day'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('_t')
    .optional()
    .isNumeric()
    .withMessage('Timestamp must be numeric')
];

/**
 * GET /api/traffic
 * Retrieve traffic analysis data with various grouping and filtering options
 */
router.get('/', validateTrafficQuery, async (req, res) => {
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
      time_range = '1hour',
      start_date,
      end_date,
      group_by = 'endpoint',
      limit = 20
    } = req.query;

    // Calculate time range
    let timeFilter = {};
    const now = new Date();
    
    if (start_date && end_date) {
      timeFilter = {
        timestamp: {
          [Op.between]: [new Date(start_date), new Date(end_date)]
        }
      };
    } else {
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
        case '30days':
          startTime = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          break;
        default:
          startTime = new Date(now.getTime() - 60 * 60 * 1000);
      }
      
      timeFilter = {
        timestamp: {
          [Op.gte]: startTime
        }
      };
    }

    let groupByField, attributes, include = [];

    // Configure grouping based on group_by parameter
    switch (group_by) {
      case 'endpoint':
        attributes = [
          'endpoint',
          [fn('COUNT', col('id')), 'request_count'],
          [fn('AVG', col('latency_ms')), 'avg_latency'],
          [fn('MIN', col('timestamp')), 'first_request'],
          [fn('MAX', col('timestamp')), 'last_request']
        ];
        groupByField = ['endpoint'];
        break;
        
      case 'client':
        attributes = [
          [col('apiKey.client_name'), 'client_name'],
          [fn('COUNT', col('RequestLog.id')), 'request_count'],
          [fn('AVG', col('RequestLog.latency_ms')), 'avg_latency'],
          [fn('MIN', col('RequestLog.timestamp')), 'first_request'],
          [fn('MAX', col('RequestLog.timestamp')), 'last_request']
        ];
        include = [{
          model: ApiKey,
          as: 'apiKey',
          attributes: [],
          required: true
        }];
        groupByField = [col('apiKey.client_name')];
        break;
        
      case 'hour':
        // Use database-specific date formatting
        if (sequelize.getDialect() === 'mysql') {
          attributes = [
            [fn('DATE_FORMAT', col('timestamp'), '%Y-%m-%d %H:00:00'), 'hour'],
            [fn('COUNT', col('id')), 'request_count'],
            [fn('AVG', col('latency_ms')), 'avg_latency']
          ];
          groupByField = [fn('DATE_FORMAT', col('timestamp'), '%Y-%m-%d %H:00:00')];
        } else {
          attributes = [
            [fn('strftime', '%Y-%m-%d %H:00:00', col('timestamp')), 'hour'],
            [fn('COUNT', col('id')), 'request_count'],
            [fn('AVG', col('latency_ms')), 'avg_latency']
          ];
          groupByField = [fn('strftime', '%Y-%m-%d %H:00:00', col('timestamp'))];
        }
        break;
        
      case 'day':
        if (sequelize.getDialect() === 'mysql') {
          attributes = [
            [fn('DATE', col('timestamp')), 'date'],
            [fn('COUNT', col('id')), 'request_count'],
            [fn('AVG', col('latency_ms')), 'avg_latency']
          ];
          groupByField = [fn('DATE', col('timestamp'))];
        } else {
          attributes = [
            [fn('strftime', '%Y-%m-%d', col('timestamp')), 'date'],
            [fn('COUNT', col('id')), 'request_count'],
            [fn('AVG', col('latency_ms')), 'avg_latency']
          ];
          groupByField = [fn('strftime', '%Y-%m-%d', col('timestamp'))];
        }
        break;
    }

    // Execute query
    const trafficData = await RequestLog.findAll({
      attributes,
      include,
      where: timeFilter,
      group: groupByField,
      order: [[fn('COUNT', col('id')), 'DESC']],
      limit: parseInt(limit),
      raw: true
    });

    // Format the response data
    const formattedData = trafficData.map(item => {
      const formatted = {
        request_count: parseInt(item.request_count),
        avg_latency: item.avg_latency ? Math.round(parseFloat(item.avg_latency)) : 0
      };

      if (group_by === 'endpoint') {
        formatted.endpoint = item.endpoint;
        formatted.first_request = item.first_request;
        formatted.last_request = item.last_request;
      } else if (group_by === 'client') {
        formatted.client_name = item.client_name || 'Unknown';
        formatted.first_request = item.first_request;
        formatted.last_request = item.last_request;
      } else if (group_by === 'hour') {
        formatted.hour = item.hour;
      } else if (group_by === 'day') {
        formatted.date = item.date;
      }

      return formatted;
    });

    res.status(200).json({
      success: true,
      data: formattedData,
      metadata: {
        group_by,
        time_range,
        start_date: start_date || timeFilter.timestamp[Op.gte]?.toISOString(),
        end_date: end_date || now.toISOString(),
        total_records: formattedData.length,
        limit: parseInt(limit)
      }
    });

  } catch (error) {
    global.logger.error('Error retrieving traffic data:', error);
    
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to retrieve traffic data',
        timestamp: new Date().toISOString()
      }
    });
  }
});

/**
 * GET /api/traffic/top-clients
 * Get top clients by request volume
 */
router.get('/top-clients', [
  query('time_range')
    .optional()
    .isIn(['15min', '1hour', '1day', '7days', '30days'])
    .withMessage('Time range must be one of: 15min, 1hour, 1day, 7days, 30days'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be between 1 and 50'),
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

    const { time_range = '1day', limit = 10 } = req.query;

    // Calculate time filter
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
      case '30days':
        startTime = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      default:
        startTime = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    }

    const topClients = await RequestLog.findAll({
      attributes: [
        [col('apiKey.client_name'), 'client_name'],
        [fn('COUNT', col('RequestLog.id')), 'request_count'],
        [fn('AVG', col('latency_ms')), 'avg_latency'],
        [fn('COUNT', literal('CASE WHEN status >= 400 THEN 1 END')), 'error_count']
      ],
      include: [{
        model: ApiKey,
        as: 'apiKey',
        attributes: [],
        required: true
      }],
      where: {
        timestamp: {
          [Op.gte]: startTime
        }
      },
      group: [col('apiKey.client_name')],
      order: [[fn('COUNT', col('RequestLog.id')), 'DESC']],
      limit: parseInt(limit),
      raw: true
    });

    const formattedData = topClients.map(client => ({
      client_name: client.client_name,
      request_count: parseInt(client.request_count),
      avg_latency: Math.round(parseFloat(client.avg_latency) || 0),
      error_count: parseInt(client.error_count),
      error_rate: client.request_count > 0 ? 
        Math.round((client.error_count / client.request_count) * 100 * 100) / 100 : 0
    }));

    res.status(200).json({
      success: true,
      data: formattedData,
      metadata: {
        time_range,
        start_time: startTime.toISOString(),
        end_time: now.toISOString(),
        limit: parseInt(limit)
      }
    });

  } catch (error) {
    global.logger.error('Error retrieving top clients:', error);
    
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to retrieve top clients',
        timestamp: new Date().toISOString()
      }
    });
  }
});

/**
 * GET /api/traffic/peak-times
 * Get peak traffic times analysis
 */
router.get('/peak-times', [
  query('time_range')
    .optional()
    .isIn(['1day', '7days', '30days'])
    .withMessage('Time range must be one of: 1day, 7days, 30days'),
  query('granularity')
    .optional()
    .isIn(['hour', 'day'])
    .withMessage('Granularity must be either hour or day'),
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

    const { time_range = '7days', granularity = 'hour' } = req.query;

    // Calculate time filter
    const now = new Date();
    let startTime;
    
    switch (time_range) {
      case '1day':
        startTime = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case '7days':
        startTime = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30days':
        startTime = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      default:
        startTime = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    }

    let dateFormat, groupByClause;
    if (granularity === 'hour') {
      dateFormat = '%Y-%m-%d %H:00:00';
      if (sequelize.getDialect() === 'mysql') {
        groupByClause = fn('DATE_FORMAT', col('timestamp'), '%Y-%m-%d %H:00:00');
      } else {
        groupByClause = fn('strftime', '%Y-%m-%d %H:00:00', col('timestamp'));
      }
    } else {
      dateFormat = '%Y-%m-%d';
      if (sequelize.getDialect() === 'mysql') {
        groupByClause = fn('DATE', col('timestamp'));
      } else {
        groupByClause = fn('strftime', '%Y-%m-%d', col('timestamp'));
      }
    }

    const peakData = await RequestLog.findAll({
      attributes: [
        [groupByClause, 'time_period'],
        [fn('COUNT', col('id')), 'request_count'],
        [fn('AVG', col('latency_ms')), 'avg_latency']
      ],
      where: {
        timestamp: {
          [Op.gte]: startTime
        }
      },
      group: [groupByClause],
      order: [[fn('COUNT', col('id')), 'DESC']],
      raw: true
    });

    const formattedData = peakData.map(item => ({
      time_period: item.time_period,
      request_count: parseInt(item.request_count),
      avg_latency: Math.round(parseFloat(item.avg_latency) || 0)
    }));

    // Calculate peak statistics
    const totalRequests = formattedData.reduce((sum, item) => sum + item.request_count, 0);
    const avgRequestsPerPeriod = totalRequests / formattedData.length || 0;
    const peakPeriod = formattedData[0] || null;

    res.status(200).json({
      success: true,
      data: formattedData,
      statistics: {
        total_requests: totalRequests,
        avg_requests_per_period: Math.round(avgRequestsPerPeriod),
        peak_period: peakPeriod,
        total_periods: formattedData.length
      },
      metadata: {
        time_range,
        granularity,
        start_time: startTime.toISOString(),
        end_time: now.toISOString()
      }
    });

  } catch (error) {
    global.logger.error('Error retrieving peak times:', error);
    
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to retrieve peak times data',
        timestamp: new Date().toISOString()
      }
    });
  }
});

module.exports = router;