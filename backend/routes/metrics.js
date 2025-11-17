const express = require('express');
const { query, validationResult } = require('express-validator');
const { RequestLog, ApiKey } = require('../models');
const { Op, fn, col, literal } = require('sequelize');
const { cacheMiddleware, AppCache } = require('../utils/cache');

const router = express.Router();

// Validation middleware for metrics endpoint
const validateMetricsQuery = [
  query('time_range')
    .optional()
    .isIn(['15m', '1h', '24h', '7d'])
    .withMessage('Time range must be one of: 15m, 1h, 24h, 7d'),
  query('_t')
    .optional()
    .isNumeric()
    .withMessage('Timestamp must be numeric')
];

/**
 * GET /api/metrics/overview
 * Get dashboard KPIs including RPS, latency, error rate, and active users
 * Cached for 30 seconds for better performance
 */
router.get('/overview', 
  cacheMiddleware(30, (req) => `metrics:overview:${req.query.time_range || '15m'}`),
  validateMetricsQuery, 
  async (req, res) => {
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

    const { time_range = '15m' } = req.query;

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
        startTime = new Date(now.getTime() - 15 * 60 * 1000);
    }

    const timeFilter = {
      timestamp: {
        [Op.gte]: startTime,
        [Op.lte]: now
      }
    };

    // Calculate RPS (Requests Per Second)
    const totalRequests = await RequestLog.count({
      where: timeFilter
    });
    
    const timeRangeSeconds = Math.floor((now - startTime) / 1000);
    const rps = timeRangeSeconds > 0 ? (totalRequests / timeRangeSeconds).toFixed(2) : 0;

    // Calculate average latency
    const latencyResult = await RequestLog.findOne({
      where: timeFilter,
      attributes: [
        [fn('AVG', col('latency_ms')), 'avg_latency']
      ]
    });
    
    const avgLatency = latencyResult?.dataValues?.avg_latency 
      ? Math.round(parseFloat(latencyResult.dataValues.avg_latency))
      : 0;

    // Calculate error rate (4xx and 5xx status codes)
    const errorRequests = await RequestLog.count({
      where: {
        ...timeFilter,
        status: {
          [Op.gte]: 400
        }
      }
    });
    
    const errorRate = totalRequests > 0 
      ? ((errorRequests / totalRequests) * 100).toFixed(2)
      : 0;

    // Calculate active users (unique API keys in time range)
    const activeUsers = await RequestLog.count({
      where: {
        ...timeFilter,
        api_key_id: {
          [Op.not]: null
        }
      },
      distinct: true,
      col: 'api_key_id'
    });

    // Get requests per minute for chart data (last 15 minutes regardless of time_range)
    const chartStartTime = new Date(now.getTime() - 15 * 60 * 1000);
    
    // Use database-agnostic date formatting
    let dateFormat;
    if (process.env.NODE_ENV === 'test') {
      // SQLite date formatting
      dateFormat = fn('strftime', '%Y-%m-%d %H:%M:00', col('timestamp'));
    } else {
      // MySQL date formatting
      dateFormat = fn('DATE_FORMAT', col('timestamp'), '%Y-%m-%d %H:%i:00');
    }
    
    const requestsPerMinute = await RequestLog.findAll({
      where: {
        timestamp: {
          [Op.gte]: chartStartTime,
          [Op.lte]: now
        }
      },
      attributes: [
        [dateFormat, 'minute'],
        [fn('COUNT', col('id')), 'request_count']
      ],
      group: [literal('minute')],
      order: [[literal('minute'), 'ASC']]
    });

    // Format chart data
    const chartData = requestsPerMinute.map(row => ({
      timestamp: row.dataValues.minute,
      requests: parseInt(row.dataValues.request_count)
    }));

    // Get recent activity summary
    const recentActivity = await RequestLog.findAll({
      where: timeFilter,
      include: [{
        model: ApiKey,
        as: 'apiKey',
        attributes: ['client_name'],
        required: false
      }],
      attributes: ['method', 'endpoint', 'status', 'latency_ms', 'timestamp'],
      order: [['timestamp', 'DESC']],
      limit: 10
    });

    const formattedActivity = recentActivity.map(row => ({
      method: row.method,
      endpoint: row.endpoint,
      status: row.status,
      latency_ms: row.latency_ms,
      timestamp: row.timestamp,
      client_name: row.apiKey ? row.apiKey.client_name : 'Unknown'
    }));

    res.status(200).json({
      success: true,
      data: {
        overview: {
          rps: parseFloat(rps),
          avg_latency_ms: avgLatency,
          error_rate_percent: parseFloat(errorRate),
          active_users: activeUsers,
          total_requests: totalRequests,
          time_range: time_range,
          period_start: startTime.toISOString(),
          period_end: now.toISOString()
        },
        chart_data: chartData,
        recent_activity: formattedActivity
      },
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    global.logger.error('Error retrieving metrics overview:', error);
    
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to retrieve metrics overview',
        timestamp: new Date().toISOString()
      }
    });
  }
});

module.exports = router;