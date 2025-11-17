const { Op } = require('sequelize');

/**
 * Query optimization utilities for better database performance
 */
class QueryOptimizer {
  
  /**
   * Optimize request log queries with proper indexing and pagination
   */
  static getOptimizedRequestLogQuery(filters = {}, pagination = {}) {
    const { page = 1, limit = 50, sortBy = 'timestamp', sortOrder = 'DESC' } = pagination;
    const offset = (page - 1) * limit;
    
    const where = {};
    const include = [];
    
    // Optimize date range queries
    if (filters.startDate || filters.endDate) {
      where.timestamp = {};
      if (filters.startDate) {
        where.timestamp[Op.gte] = new Date(filters.startDate);
      }
      if (filters.endDate) {
        where.timestamp[Op.lte] = new Date(filters.endDate);
      }
    }
    
    // Optimize status filtering
    if (filters.status) {
      if (Array.isArray(filters.status)) {
        where.status = { [Op.in]: filters.status };
      } else {
        where.status = filters.status;
      }
    }
    
    // Optimize endpoint filtering with LIKE optimization
    if (filters.endpoint) {
      // Use prefix matching for better index usage
      where.endpoint = {
        [Op.like]: `${filters.endpoint}%`
      };
    }
    
    // Optimize API key filtering
    if (filters.apiKeyId) {
      where.api_key_id = filters.apiKeyId;
    }
    
    // Include API key data only when needed
    if (filters.includeApiKey) {
      include.push({
        model: require('../models/ApiKey'),
        attributes: ['client_name', 'api_key'],
        required: false
      });
    }
    
    return {
      where,
      include,
      limit: Math.min(limit, 1000), // Cap at 1000 for performance
      offset,
      order: [[sortBy, sortOrder]],
      // Use raw queries for better performance when possible
      raw: !filters.includeApiKey,
      // Optimize memory usage
      logging: process.env.NODE_ENV === 'development' ? console.log : false
    };
  }
  
  /**
   * Optimize metrics queries with aggregation
   */
  static getOptimizedMetricsQuery(timeRange = '15m') {
    const timeRanges = {
      '15m': 15 * 60 * 1000,
      '1h': 60 * 60 * 1000,
      '24h': 24 * 60 * 60 * 1000,
      '7d': 7 * 24 * 60 * 60 * 1000
    };
    
    const rangeMs = timeRanges[timeRange] || timeRanges['15m'];
    const startTime = new Date(Date.now() - rangeMs);
    
    return {
      where: {
        timestamp: {
          [Op.gte]: startTime
        }
      },
      // Use database-level aggregation for better performance
      attributes: [
        [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'total_requests'],
        [require('sequelize').fn('AVG', require('sequelize').col('latency_ms')), 'avg_latency'],
        [require('sequelize').fn('COUNT', require('sequelize').literal('CASE WHEN status >= 400 THEN 1 END')), 'error_count'],
        [require('sequelize').fn('COUNT', require('sequelize').literal('DISTINCT api_key_id')), 'active_users']
      ],
      raw: true,
      logging: false
    };
  }
  
  /**
   * Optimize traffic analysis queries
   */
  static getOptimizedTrafficQuery(timeRange = '1h', groupBy = 'endpoint') {
    const timeRanges = {
      '15m': 15 * 60 * 1000,
      '1h': 60 * 60 * 1000,
      '24h': 24 * 60 * 60 * 1000
    };
    
    const rangeMs = timeRanges[timeRange] || timeRanges['1h'];
    const startTime = new Date(Date.now() - rangeMs);
    
    const groupByField = groupBy === 'client' ? 'api_key_id' : 'endpoint';
    
    return {
      where: {
        timestamp: {
          [Op.gte]: startTime
        }
      },
      attributes: [
        groupByField,
        [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'request_count'],
        [require('sequelize').fn('AVG', require('sequelize').col('latency_ms')), 'avg_latency'],
        [require('sequelize').fn('MAX', require('sequelize').col('timestamp')), 'last_request']
      ],
      group: [groupByField],
      order: [[require('sequelize').literal('request_count'), 'DESC']],
      limit: 50,
      raw: true,
      logging: false
    };
  }
  
  /**
   * Optimize alert queries
   */
  static getOptimizedAlertQuery(filters = {}) {
    const where = {};
    
    // Default to unresolved alerts for performance
    where.resolved = filters.resolved !== undefined ? filters.resolved : false;
    
    if (filters.type) {
      where.type = filters.type;
    }
    
    if (filters.since) {
      where.created_at = {
        [Op.gte]: new Date(filters.since)
      };
    }
    
    return {
      where,
      order: [['created_at', 'DESC']],
      limit: filters.limit || 100,
      raw: true,
      logging: false
    };
  }
  
  /**
   * Optimize rate limiting rule queries
   */
  static getOptimizedRateLimitQuery(activeOnly = true) {
    const where = {};
    
    if (activeOnly) {
      where.active = true;
    }
    
    return {
      where,
      order: [['path', 'ASC']],
      // Cache frequently accessed rate limit rules
      cache: true,
      raw: true,
      logging: false
    };
  }
  
  /**
   * Get optimized query for time-series data
   */
  static getTimeSeriesQuery(table, timeRange = '1h', interval = '5m') {
    const intervals = {
      '1m': 'INTERVAL 1 MINUTE',
      '5m': 'INTERVAL 5 MINUTE',
      '15m': 'INTERVAL 15 MINUTE',
      '1h': 'INTERVAL 1 HOUR'
    };
    
    const timeRanges = {
      '15m': 'INTERVAL 15 MINUTE',
      '1h': 'INTERVAL 1 HOUR',
      '24h': 'INTERVAL 24 HOUR',
      '7d': 'INTERVAL 7 DAY'
    };
    
    const intervalClause = intervals[interval] || intervals['5m'];
    const rangeClause = timeRanges[timeRange] || timeRanges['1h'];
    
    return `
      SELECT 
        DATE_FORMAT(
          DATE_SUB(
            FROM_UNIXTIME(
              CEILING(UNIX_TIMESTAMP(timestamp) / (${intervalClause.split(' ')[1]} * 60)) * (${intervalClause.split(' ')[1]} * 60)
            ), 
            ${intervalClause}
          ), 
          '%Y-%m-%d %H:%i:00'
        ) as time_bucket,
        COUNT(*) as request_count,
        AVG(latency_ms) as avg_latency,
        COUNT(CASE WHEN status >= 400 THEN 1 END) as error_count
      FROM ${table}
      WHERE timestamp >= DATE_SUB(NOW(), ${rangeClause})
      GROUP BY time_bucket
      ORDER BY time_bucket ASC
    `;
  }
  
  /**
   * Batch insert optimization for high-volume data
   */
  static getBatchInsertOptions(batchSize = 1000) {
    return {
      batch: batchSize,
      ignoreDuplicates: true,
      logging: false,
      // Use bulk insert for better performance
      updateOnDuplicate: false,
      // Disable individual validations for batch operations
      validate: false,
      // Use raw SQL for maximum performance
      raw: true
    };
  }
}

module.exports = QueryOptimizer;