const express = require('express');
const { query, validationResult } = require('express-validator');
const { RequestLog, ApiKey } = require('../models');
const { Op, fn, col, literal } = require('sequelize');

const router = express.Router();

// Validation middleware for errors endpoint
const validateErrorsQuery = [
  query('time_range')
    .optional()
    .isIn(['15m', '1h', '24h', '7d'])
    .withMessage('Time range must be one of: 15m, 1h, 24h, 7d'),
  query('group_by')
    .optional()
    .isIn(['status', 'endpoint', 'client'])
    .withMessage('Group by must be one of: status, endpoint, client'),
  query('_t')
    .optional()
    .isNumeric()
    .withMessage('Timestamp must be numeric')
];

/**
 * GET /api/errors/status
 * Get error analysis grouped by status code, endpoint, or client
 */
router.get('/status', validateErrorsQuery, async (req, res) => {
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

    const { time_range = '1h', group_by = 'status' } = req.query;

    // Calculate time boundaries based on time_range
    const now = new Date();
    let startTime;
    
    switch (time_range) {
      case '15m':
        startTime = new Date(now.getTime() - 15 * 60 * 1000);
        break;
      case '1h':
        startTime = new Date(now.getTime() - 60 * 60 * 1000);
        break;
      case '24h':
        startTime = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case '7d':
        startTime = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      default:
        startTime = new Date(now.getTime() - 60 * 60 * 1000);
    }

    const timeFilter = {
      timestamp: {
        [Op.gte]: startTime,
        [Op.lte]: now
      },
      status: {
        [Op.gte]: 400 // Only error status codes (4xx and 5xx)
      }
    };

    let groupByField;
    let includeClause = [];
    let attributes;

    // Configure grouping based on group_by parameter
    switch (group_by) {
      case 'status':
        groupByField = 'status';
        attributes = [
          'status',
          [fn('COUNT', col('id')), 'error_count'],
          [fn('AVG', col('latency_ms')), 'avg_latency']
        ];
        break;
      
      case 'endpoint':
        groupByField = 'endpoint';
        attributes = [
          'endpoint',
          [fn('COUNT', col('id')), 'error_count'],
          [fn('AVG', col('latency_ms')), 'avg_latency']
        ];
        break;
      
      case 'client':
        groupByField = 'apiKey.client_name';
        includeClause = [{
          model: ApiKey,
          as: 'apiKey',
          attributes: ['client_name'],
          required: true
        }];
        attributes = [
          [col('apiKey.client_name'), 'client_name'],
          [fn('COUNT', col('RequestLog.id')), 'error_count'],
          [fn('AVG', col('RequestLog.latency_ms')), 'avg_latency']
        ];
        break;
      
      default:
        groupByField = 'status';
        attributes = [
          'status',
          [fn('COUNT', col('id')), 'error_count'],
          [fn('AVG', col('latency_ms')), 'avg_latency']
        ];
    }

    // Get error statistics grouped by the specified field
    const errorStats = await RequestLog.findAll({
      where: timeFilter,
      include: includeClause,
      attributes: attributes,
      group: group_by === 'client' ? [col('apiKey.client_name')] : [groupByField],
      order: [[fn('COUNT', col(group_by === 'client' ? 'RequestLog.id' : 'id')), 'DESC']],
      limit: 20 // Limit to top 20 results
    });

    // Format the results
    const formattedStats = errorStats.map(row => {
      const data = row.dataValues;
      let result = {
        error_count: parseInt(data.error_count),
        avg_latency_ms: data.avg_latency ? Math.round(parseFloat(data.avg_latency)) : 0
      };

      switch (group_by) {
        case 'status':
          result.status_code = data.status;
          result.status_category = getStatusCategory(data.status);
          break;
        case 'endpoint':
          result.endpoint = data.endpoint;
          break;
        case 'client':
          result.client_name = data.client_name || 'Unknown';
          break;
      }

      return result;
    });

    // Get error trend over time (hourly for the time range)
    // Use database-agnostic date formatting
    let dateFormat;
    if (process.env.NODE_ENV === 'test') {
      // SQLite date formatting
      dateFormat = fn('strftime', '%Y-%m-%d %H:00:00', col('timestamp'));
    } else {
      // MySQL date formatting
      dateFormat = fn('DATE_FORMAT', col('timestamp'), '%Y-%m-%d %H:00:00');
    }
    
    const errorTrend = await RequestLog.findAll({
      where: timeFilter,
      attributes: [
        [dateFormat, 'hour'],
        [fn('COUNT', col('id')), 'error_count']
      ],
      group: [literal('hour')],
      order: [[literal('hour'), 'ASC']]
    });

    const trendData = errorTrend.map(row => ({
      timestamp: row.dataValues.hour,
      error_count: parseInt(row.dataValues.error_count)
    }));

    // Get total error count and error rate
    const totalErrors = await RequestLog.count({ where: timeFilter });
    const totalRequests = await RequestLog.count({
      where: {
        timestamp: {
          [Op.gte]: startTime,
          [Op.lte]: now
        }
      }
    });

    const errorRate = totalRequests > 0 
      ? ((totalErrors / totalRequests) * 100).toFixed(2)
      : 0;

    // Get most common error patterns
    const commonErrors = await RequestLog.findAll({
      where: timeFilter,
      attributes: [
        'status',
        'endpoint',
        [fn('COUNT', col('id')), 'occurrence_count']
      ],
      group: ['status', 'endpoint'],
      order: [[fn('COUNT', col('id')), 'DESC']],
      limit: 10
    });

    const errorPatterns = commonErrors.map(row => ({
      status_code: row.status,
      endpoint: row.endpoint,
      occurrence_count: parseInt(row.dataValues.occurrence_count),
      status_category: getStatusCategory(row.status)
    }));

    res.status(200).json({
      success: true,
      data: {
        summary: {
          total_errors: totalErrors,
          total_requests: totalRequests,
          error_rate_percent: parseFloat(errorRate),
          time_range: time_range,
          group_by: group_by,
          period_start: startTime.toISOString(),
          period_end: now.toISOString()
        },
        grouped_errors: formattedStats,
        error_trend: trendData,
        common_patterns: errorPatterns
      },
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    global.logger.error('Error retrieving error analysis:', error);
    
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to retrieve error analysis',
        timestamp: new Date().toISOString()
      }
    });
  }
});

/**
 * Helper function to categorize HTTP status codes
 */
function getStatusCategory(status) {
  if (status >= 400 && status < 500) {
    return 'Client Error';
  } else if (status >= 500 && status < 600) {
    return 'Server Error';
  }
  return 'Unknown';
}

module.exports = router;