const os = require('os');
const process = require('process');

/**
 * System monitoring utilities for production
 */
class SystemMonitor {
  
  /**
   * Get system health metrics
   */
  static getSystemMetrics() {
    const memUsage = process.memoryUsage();
    const cpuUsage = process.cpuUsage();
    
    return {
      timestamp: new Date().toISOString(),
      uptime: {
        process: Math.floor(process.uptime()),
        system: Math.floor(os.uptime())
      },
      memory: {
        rss: Math.round(memUsage.rss / 1024 / 1024), // MB
        heapTotal: Math.round(memUsage.heapTotal / 1024 / 1024), // MB
        heapUsed: Math.round(memUsage.heapUsed / 1024 / 1024), // MB
        external: Math.round(memUsage.external / 1024 / 1024), // MB
        systemTotal: Math.round(os.totalmem() / 1024 / 1024), // MB
        systemFree: Math.round(os.freemem() / 1024 / 1024), // MB
        systemUsage: Math.round(((os.totalmem() - os.freemem()) / os.totalmem()) * 100) // %
      },
      cpu: {
        user: cpuUsage.user,
        system: cpuUsage.system,
        cores: os.cpus().length,
        loadAverage: os.loadavg()
      },
      platform: {
        type: os.type(),
        platform: os.platform(),
        arch: os.arch(),
        release: os.release(),
        hostname: os.hostname()
      }
    };
  }
  
  /**
   * Get application-specific metrics
   */
  static async getApplicationMetrics() {
    const { cache } = require('./cache');
    
    // Database connection pool stats (if available)
    let dbStats = {};
    try {
      const { sequelize } = require('../config/database');
      if (sequelize.connectionManager && sequelize.connectionManager.pool) {
        const pool = sequelize.connectionManager.pool;
        dbStats = {
          total: pool.options.max,
          active: pool.used.length,
          idle: pool.available.length,
          pending: pool.pending.length
        };
      }
    } catch (error) {
      // Database stats not available
    }
    
    return {
      timestamp: new Date().toISOString(),
      cache: cache.getStats(),
      database: {
        connectionPool: dbStats
      },
      environment: {
        nodeVersion: process.version,
        nodeEnv: process.env.NODE_ENV,
        pid: process.pid,
        ppid: process.ppid
      }
    };
  }
  
  /**
   * Get request metrics from the last period
   */
  static async getRequestMetrics(minutes = 5) {
    try {
      const { RequestLog } = require('../models');
      const { Op } = require('sequelize');
      
      const startTime = new Date(Date.now() - minutes * 60 * 1000);
      
      const metrics = await RequestLog.findOne({
        where: {
          timestamp: {
            [Op.gte]: startTime
          }
        },
        attributes: [
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'total_requests'],
          [require('sequelize').fn('AVG', require('sequelize').col('latency_ms')), 'avg_latency'],
          [require('sequelize').fn('MIN', require('sequelize').col('latency_ms')), 'min_latency'],
          [require('sequelize').fn('MAX', require('sequelize').col('latency_ms')), 'max_latency'],
          [require('sequelize').fn('COUNT', require('sequelize').literal('CASE WHEN status >= 400 THEN 1 END')), 'error_count'],
          [require('sequelize').fn('COUNT', require('sequelize').literal('CASE WHEN status >= 500 THEN 1 END')), 'server_error_count']
        ],
        raw: true
      });
      
      const totalRequests = parseInt(metrics?.total_requests || 0);
      const errorCount = parseInt(metrics?.error_count || 0);
      const serverErrorCount = parseInt(metrics?.server_error_count || 0);
      
      return {
        timestamp: new Date().toISOString(),
        period_minutes: minutes,
        requests: {
          total: totalRequests,
          rate_per_minute: Math.round(totalRequests / minutes),
          rate_per_second: Math.round(totalRequests / (minutes * 60))
        },
        latency: {
          average: Math.round(parseFloat(metrics?.avg_latency || 0)),
          minimum: parseInt(metrics?.min_latency || 0),
          maximum: parseInt(metrics?.max_latency || 0)
        },
        errors: {
          total: errorCount,
          rate: totalRequests > 0 ? Math.round((errorCount / totalRequests) * 100) : 0,
          server_errors: serverErrorCount,
          server_error_rate: totalRequests > 0 ? Math.round((serverErrorCount / totalRequests) * 100) : 0
        }
      };
    } catch (error) {
      global.logger.error('Failed to get request metrics:', error);
      return {
        timestamp: new Date().toISOString(),
        error: 'Failed to retrieve request metrics'
      };
    }
  }
  
  /**
   * Check system health status
   */
  static checkHealthStatus() {
    const metrics = this.getSystemMetrics();
    const issues = [];
    
    // Check memory usage
    if (metrics.memory.systemUsage > 90) {
      issues.push({
        type: 'memory',
        severity: 'critical',
        message: `System memory usage is ${metrics.memory.systemUsage}%`
      });
    } else if (metrics.memory.systemUsage > 80) {
      issues.push({
        type: 'memory',
        severity: 'warning',
        message: `System memory usage is ${metrics.memory.systemUsage}%`
      });
    }
    
    // Check heap usage
    const heapUsagePercent = Math.round((metrics.memory.heapUsed / metrics.memory.heapTotal) * 100);
    if (heapUsagePercent > 90) {
      issues.push({
        type: 'heap',
        severity: 'critical',
        message: `Heap usage is ${heapUsagePercent}%`
      });
    }
    
    // Check load average (for Unix systems)
    if (metrics.cpu.loadAverage && metrics.cpu.loadAverage[0] > metrics.cpu.cores * 2) {
      issues.push({
        type: 'cpu',
        severity: 'warning',
        message: `High CPU load: ${metrics.cpu.loadAverage[0].toFixed(2)}`
      });
    }
    
    return {
      status: issues.length === 0 ? 'healthy' : 
              issues.some(i => i.severity === 'critical') ? 'critical' : 'warning',
      issues,
      metrics
    };
  }
}

/**
 * Performance monitoring middleware
 */
function performanceMonitoring(req, res, next) {
  const startTime = process.hrtime.bigint();
  
  // Override res.end to capture response time
  const originalEnd = res.end;
  res.end = function(...args) {
    const endTime = process.hrtime.bigint();
    const responseTime = Number(endTime - startTime) / 1000000; // Convert to milliseconds
    
    // Add performance headers
    res.set({
      'X-Response-Time': `${responseTime.toFixed(2)}ms`,
      'X-Process-Time': new Date().toISOString()
    });
    
    // Log slow requests
    if (responseTime > 1000) { // Log requests slower than 1 second
      global.logger.warn('Slow request detected', {
        method: req.method,
        url: req.originalUrl,
        responseTime: `${responseTime.toFixed(2)}ms`,
        statusCode: res.statusCode,
        userAgent: req.get('User-Agent'),
        ip: req.ip
      });
    }
    
    originalEnd.apply(this, args);
  };
  
  next();
}

/**
 * Error tracking and alerting
 */
class ErrorTracker {
  
  static trackError(error, context = {}) {
    const errorInfo = {
      timestamp: new Date().toISOString(),
      message: error.message,
      stack: error.stack,
      name: error.name,
      context,
      system: SystemMonitor.getSystemMetrics()
    };
    
    // Log error
    global.logger.error('Application error tracked', errorInfo);
    
    // In production, you might want to send this to an external service
    // like Sentry, DataDog, or custom alerting system
    if (process.env.NODE_ENV === 'production') {
      this.sendAlert(errorInfo);
    }
    
    return errorInfo;
  }
  
  static sendAlert(errorInfo) {
    // Implement alerting logic here
    // This could be email, Slack, PagerDuty, etc.
    console.error('PRODUCTION ALERT:', errorInfo);
  }
}

module.exports = {
  SystemMonitor,
  performanceMonitoring,
  ErrorTracker
};