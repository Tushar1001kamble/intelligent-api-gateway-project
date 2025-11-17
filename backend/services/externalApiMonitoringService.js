const axios = require('axios');
const cron = require('node-cron');
const { ExternalApi, ExternalApiLog } = require('../models');
const { Op } = require('sequelize');

class ExternalApiMonitoringService {
  constructor() {
    this.isRunning = false;
    this.monitoringInterval = null;
    this.healthCheckJobs = new Map();
  }

  /**
   * Start the monitoring service
   */
  start() {
    if (this.isRunning) {
      console.log('External API monitoring service is already running');
      return;
    }

    console.log('🔍 Starting External API Monitoring Service...');
    this.isRunning = true;

    // Schedule health checks every 2 minutes
    this.monitoringInterval = cron.schedule('*/2 * * * *', async () => {
      await this.performHealthChecks();
    }, {
      scheduled: true,
      timezone: "UTC"
    });

    // Schedule detailed monitoring every 30 seconds for active APIs
    this.detailedMonitoringInterval = cron.schedule('*/30 * * * * *', async () => {
      await this.performDetailedMonitoring();
    }, {
      scheduled: true,
      timezone: "UTC"
    });

    // Schedule cleanup of old logs every hour
    this.cleanupInterval = cron.schedule('0 * * * *', async () => {
      await this.cleanupOldLogs();
    }, {
      scheduled: true,
      timezone: "UTC"
    });

    console.log('✅ External API monitoring service started');
  }

  /**
   * Stop the monitoring service
   */
  stop() {
    if (!this.isRunning) {
      return;
    }

    console.log('🛑 Stopping External API Monitoring Service...');
    
    if (this.monitoringInterval) {
      this.monitoringInterval.destroy();
    }
    
    if (this.detailedMonitoringInterval) {
      this.detailedMonitoringInterval.destroy();
    }
    
    if (this.cleanupInterval) {
      this.cleanupInterval.destroy();
    }

    // Stop individual health check jobs
    this.healthCheckJobs.forEach(job => job.destroy());
    this.healthCheckJobs.clear();

    this.isRunning = false;
    console.log('✅ External API monitoring service stopped');
  }

  /**
   * Perform health checks on all external APIs
   */
  async performHealthChecks() {
    try {
      const externalApis = await ExternalApi.findAll({
        where: {
          status: {
            [Op.in]: ['active', 'error', 'unknown']
          }
        }
      });

      console.log(`🔍 Performing health checks on ${externalApis.length} external APIs...`);

      const healthCheckPromises = externalApis.map(api => this.checkApiHealth(api));
      await Promise.allSettled(healthCheckPromises);

      console.log('✅ Health checks completed');
    } catch (error) {
      console.error('❌ Error during health checks:', error);
    }
  }

  /**
   * Perform detailed monitoring on active APIs
   */
  async performDetailedMonitoring() {
    try {
      const activeApis = await ExternalApi.findAll({
        where: {
          status: 'active'
        }
      });

      if (activeApis.length === 0) return;

      console.log(`📊 Performing detailed monitoring on ${activeApis.length} active APIs...`);

      const monitoringPromises = activeApis.map(api => this.performDetailedCheck(api));
      await Promise.allSettled(monitoringPromises);

    } catch (error) {
      console.error('❌ Error during detailed monitoring:', error);
    }
  }

  /**
   * Check the health of a specific API
   */
  async checkApiHealth(api) {
    const startTime = Date.now();
    let testResult = {
      success: false,
      status_code: null,
      response_time: 0,
      error: null,
      headers: null
    };

    try {
      // Parse stored configuration
      const headers = JSON.parse(api.headers || '{}');
      const authConfig = JSON.parse(api.auth_config || '{}');

      // Build request headers with authentication
      const requestHeaders = {
        'User-Agent': 'API-Manager-Monitor/1.0',
        ...headers
      };

      // Add authentication headers based on auth type
      if (api.auth_type === 'api_key' && authConfig.key && authConfig.value) {
        requestHeaders[authConfig.key] = authConfig.value;
      } else if (api.auth_type === 'bearer_token' && authConfig.token) {
        requestHeaders['Authorization'] = `Bearer ${authConfig.token}`;
      } else if (api.auth_type === 'basic_auth' && authConfig.username && authConfig.password) {
        const credentials = Buffer.from(`${authConfig.username}:${authConfig.password}`).toString('base64');
        requestHeaders['Authorization'] = `Basic ${credentials}`;
      }

      // Make health check request
      const response = await axios.get(api.base_url, {
        timeout: api.timeout || 10000,
        headers: requestHeaders,
        validateStatus: () => true // Don't throw on non-2xx status codes
      });

      const responseTime = Date.now() - startTime;

      testResult = {
        success: response.status < 400,
        status_code: response.status,
        response_time: responseTime,
        error: response.status >= 400 ? `HTTP ${response.status}: ${response.statusText}` : null,
        headers: JSON.stringify(response.headers)
      };

      // Update API status
      const newStatus = testResult.success ? 'active' : 'error';
      await api.update({
        status: newStatus,
        last_error: testResult.error,
        last_checked: new Date()
      });

      // Log the result
      await ExternalApiLog.create({
        external_api_id: api.id,
        method: 'GET',
        endpoint: api.base_url,
        status_code: response.status,
        response_time: responseTime,
        success: testResult.success,
        error_message: testResult.error,
        request_headers: JSON.stringify(requestHeaders),
        response_headers: testResult.headers,
        timestamp: new Date()
      });

      if (testResult.success) {
        console.log(`✅ ${api.name}: ${responseTime}ms (${response.status})`);
      } else {
        console.log(`❌ ${api.name}: ${testResult.error} (${responseTime}ms)`);
      }

    } catch (error) {
      const responseTime = Date.now() - startTime;
      
      testResult = {
        success: false,
        status_code: null,
        response_time: responseTime,
        error: error.message,
        headers: null
      };

      // Update API status
      await api.update({
        status: 'error',
        last_error: error.message,
        last_checked: new Date()
      });

      // Log the failed check
      await ExternalApiLog.create({
        external_api_id: api.id,
        method: 'GET',
        endpoint: api.base_url,
        status_code: null,
        response_time: responseTime,
        success: false,
        error_message: error.message,
        timestamp: new Date()
      });

      console.log(`❌ ${api.name}: ${error.message} (${responseTime}ms)`);
    }

    return testResult;
  }

  /**
   * Perform detailed check with multiple endpoints if available
   */
  async performDetailedCheck(api) {
    try {
      // For detailed monitoring, we can test multiple common endpoints
      const commonEndpoints = [
        '', // Base URL
        '/health',
        '/status',
        '/ping',
        '/v1',
        '/v2',
        '/api'
      ];

      const baseUrl = api.base_url.replace(/\/$/, ''); // Remove trailing slash
      
      for (const endpoint of commonEndpoints) {
        const fullUrl = baseUrl + endpoint;
        
        try {
          const result = await this.quickCheck(api, fullUrl);
          if (result.success) {
            // If we find a working endpoint, update the base URL if it's different
            if (endpoint && fullUrl !== api.base_url) {
              console.log(`📍 Found working endpoint for ${api.name}: ${fullUrl}`);
              // Optionally update the base URL to the working one
              // await api.update({ base_url: fullUrl });
            }
            break; // Stop checking once we find a working endpoint
          }
        } catch (error) {
          // Continue to next endpoint
          continue;
        }
      }
    } catch (error) {
      console.error(`❌ Detailed check failed for ${api.name}:`, error.message);
    }
  }

  /**
   * Quick check for a specific URL
   */
  async quickCheck(api, url) {
    const startTime = Date.now();
    
    try {
      const headers = JSON.parse(api.headers || '{}');
      const authConfig = JSON.parse(api.auth_config || '{}');

      const requestHeaders = {
        'User-Agent': 'API-Manager-Quick-Check/1.0',
        ...headers
      };

      // Add authentication
      if (api.auth_type === 'api_key' && authConfig.key && authConfig.value) {
        requestHeaders[authConfig.key] = authConfig.value;
      } else if (api.auth_type === 'bearer_token' && authConfig.token) {
        requestHeaders['Authorization'] = `Bearer ${authConfig.token}`;
      } else if (api.auth_type === 'basic_auth' && authConfig.username && authConfig.password) {
        const credentials = Buffer.from(`${authConfig.username}:${authConfig.password}`).toString('base64');
        requestHeaders['Authorization'] = `Basic ${credentials}`;
      }

      const response = await axios.get(url, {
        timeout: 5000, // Shorter timeout for quick checks
        headers: requestHeaders,
        validateStatus: () => true
      });

      const responseTime = Date.now() - startTime;
      const success = response.status < 400;

      // Log successful quick checks
      if (success) {
        await ExternalApiLog.create({
          external_api_id: api.id,
          method: 'GET',
          endpoint: url,
          status_code: response.status,
          response_time: responseTime,
          success: true,
          timestamp: new Date()
        });
      }

      return {
        success,
        status_code: response.status,
        response_time: responseTime,
        url
      };

    } catch (error) {
      return {
        success: false,
        error: error.message,
        response_time: Date.now() - startTime,
        url
      };
    }
  }

  /**
   * Clean up old logs to prevent database bloat
   */
  async cleanupOldLogs() {
    try {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const deletedCount = await ExternalApiLog.destroy({
        where: {
          timestamp: {
            [Op.lt]: thirtyDaysAgo
          }
        }
      });

      if (deletedCount > 0) {
        console.log(`🧹 Cleaned up ${deletedCount} old external API logs`);
      }
    } catch (error) {
      console.error('❌ Error cleaning up old logs:', error);
    }
  }

  /**
   * Get real-time statistics for an API
   */
  async getApiStatistics(apiId) {
    try {
      const now = new Date();
      const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
      const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

      const [
        totalRequests,
        requestsLastHour,
        requestsLast24h,
        requestsLastWeek,
        avgResponseTime,
        successRate,
        recentErrors
      ] = await Promise.all([
        // Total requests
        ExternalApiLog.count({ where: { external_api_id: apiId } }),
        
        // Requests last hour
        ExternalApiLog.count({ 
          where: { 
            external_api_id: apiId,
            timestamp: { [Op.gte]: oneHourAgo }
          }
        }),
        
        // Requests last 24 hours
        ExternalApiLog.count({ 
          where: { 
            external_api_id: apiId,
            timestamp: { [Op.gte]: oneDayAgo }
          }
        }),
        
        // Requests last week
        ExternalApiLog.count({ 
          where: { 
            external_api_id: apiId,
            timestamp: { [Op.gte]: oneWeekAgo }
          }
        }),
        
        // Average response time (last 24h)
        ExternalApiLog.findOne({
          where: { 
            external_api_id: apiId,
            timestamp: { [Op.gte]: oneDayAgo }
          },
          attributes: [
            [ExternalApiLog.sequelize.fn('AVG', ExternalApiLog.sequelize.col('response_time')), 'avg_response_time']
          ]
        }),
        
        // Success rate (last 24h)
        ExternalApiLog.findAll({
          where: { 
            external_api_id: apiId,
            timestamp: { [Op.gte]: oneDayAgo }
          },
          attributes: [
            'success',
            [ExternalApiLog.sequelize.fn('COUNT', ExternalApiLog.sequelize.col('success')), 'count']
          ],
          group: ['success']
        }),
        
        // Recent errors (last 10)
        ExternalApiLog.findAll({
          where: { 
            external_api_id: apiId,
            success: false,
            error_message: { [Op.ne]: null }
          },
          order: [['timestamp', 'DESC']],
          limit: 10,
          attributes: ['timestamp', 'error_message', 'status_code', 'response_time']
        })
      ]);

      // Calculate success rate
      let successRatePercentage = 0;
      if (successRate.length > 0) {
        const totalChecks = successRate.reduce((sum, item) => sum + parseInt(item.dataValues.count), 0);
        const successfulChecks = successRate.find(item => item.success)?.dataValues.count || 0;
        successRatePercentage = totalChecks > 0 ? (successfulChecks / totalChecks) * 100 : 0;
      }

      return {
        total_requests: totalRequests,
        requests_last_hour: requestsLastHour,
        requests_last_24h: requestsLast24h,
        requests_last_week: requestsLastWeek,
        avg_response_time: Math.round(avgResponseTime?.dataValues?.avg_response_time || 0),
        success_rate: Math.round(successRatePercentage * 100) / 100,
        recent_errors: recentErrors.map(error => ({
          timestamp: error.timestamp,
          error: error.error_message,
          status_code: error.status_code,
          response_time: error.response_time
        }))
      };
    } catch (error) {
      console.error('Error getting API statistics:', error);
      return null;
    }
  }
}

// Create singleton instance
const externalApiMonitoringService = new ExternalApiMonitoringService();

module.exports = externalApiMonitoringService;