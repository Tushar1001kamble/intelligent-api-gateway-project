const express = require('express');
const { SystemMonitor } = require('../utils/monitoring');
const { cache } = require('../utils/cache');

const router = express.Router();

/**
 * GET /api/monitoring/health
 * Comprehensive health check endpoint
 */
router.get('/health', async (req, res) => {
  try {
    const healthStatus = SystemMonitor.checkHealthStatus();
    const applicationMetrics = await SystemMonitor.getApplicationMetrics();
    const requestMetrics = await SystemMonitor.getRequestMetrics(5);
    
    const response = {
      status: healthStatus.status,
      timestamp: new Date().toISOString(),
      version: process.env.API_VERSION || '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      health: {
        system: healthStatus,
        application: applicationMetrics,
        requests: requestMetrics
      }
    };
    
    // Set appropriate HTTP status based on health
    const statusCode = healthStatus.status === 'healthy' ? 200 :
                      healthStatus.status === 'warning' ? 200 : 503;
    
    res.status(statusCode).json(response);
    
  } catch (error) {
    global.logger.error('Health check failed:', error);
    
    res.status(503).json({
      status: 'error',
      timestamp: new Date().toISOString(),
      error: {
        code: 'HEALTH_CHECK_FAILED',
        message: 'Health check could not be completed',
        details: error.message
      }
    });
  }
});

/**
 * GET /api/monitoring/metrics
 * Detailed system and application metrics
 */
router.get('/metrics', async (req, res) => {
  try {
    const systemMetrics = SystemMonitor.getSystemMetrics();
    const applicationMetrics = await SystemMonitor.getApplicationMetrics();
    const requestMetrics = await SystemMonitor.getRequestMetrics(15);
    
    res.json({
      timestamp: new Date().toISOString(),
      system: systemMetrics,
      application: applicationMetrics,
      requests: requestMetrics
    });
    
  } catch (error) {
    global.logger.error('Failed to retrieve metrics:', error);
    
    res.status(500).json({
      error: {
        code: 'METRICS_ERROR',
        message: 'Failed to retrieve system metrics',
        timestamp: new Date().toISOString()
      }
    });
  }
});

/**
 * GET /api/monitoring/cache
 * Cache statistics and management
 */
router.get('/cache', (req, res) => {
  try {
    const cacheStats = cache.getStats();
    
    res.json({
      timestamp: new Date().toISOString(),
      cache: cacheStats
    });
    
  } catch (error) {
    global.logger.error('Failed to retrieve cache stats:', error);
    
    res.status(500).json({
      error: {
        code: 'CACHE_STATS_ERROR',
        message: 'Failed to retrieve cache statistics',
        timestamp: new Date().toISOString()
      }
    });
  }
});

/**
 * DELETE /api/monitoring/cache
 * Clear application cache
 */
router.delete('/cache', (req, res) => {
  try {
    cache.clear();
    
    res.json({
      success: true,
      message: 'Cache cleared successfully',
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    global.logger.error('Failed to clear cache:', error);
    
    res.status(500).json({
      error: {
        code: 'CACHE_CLEAR_ERROR',
        message: 'Failed to clear cache',
        timestamp: new Date().toISOString()
      }
    });
  }
});

/**
 * GET /api/monitoring/logs
 * Recent application logs (last 100 entries)
 */
router.get('/logs', (req, res) => {
  try {
    const fs = require('fs');
    const path = require('path');
    
    const logFile = path.join(__dirname, '../logs/combined.log');
    
    if (!fs.existsSync(logFile)) {
      return res.json({
        logs: [],
        message: 'Log file not found',
        timestamp: new Date().toISOString()
      });
    }
    
    const logContent = fs.readFileSync(logFile, 'utf8');
    const logLines = logContent.split('\n')
      .filter(line => line.trim())
      .slice(-100) // Last 100 lines
      .map(line => {
        try {
          return JSON.parse(line);
        } catch {
          return { message: line, timestamp: new Date().toISOString() };
        }
      });
    
    res.json({
      logs: logLines,
      count: logLines.length,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    global.logger.error('Failed to retrieve logs:', error);
    
    res.status(500).json({
      error: {
        code: 'LOGS_ERROR',
        message: 'Failed to retrieve application logs',
        timestamp: new Date().toISOString()
      }
    });
  }
});

module.exports = router;