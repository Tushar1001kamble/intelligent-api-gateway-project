const cron = require('node-cron');
const axios = require('axios');
const ServiceHealth = require('../models/ServiceHealth');
const { generateAlert } = require('./alertService');

class HealthCheckService {
  constructor() {
    this.isRunning = false;
    this.checkInterval = null;
    
    // Default services to monitor
    this.monitoredServices = [
      {
        name: 'api-gateway',
        url: process.env.API_GATEWAY_URL || 'http://localhost:5000/health',
        timeout: 5000
      },
      {
        name: 'database',
        url: null, // Special case - will check database connection directly
        timeout: 3000
      },
      {
        name: 'external-api',
        url: process.env.EXTERNAL_API_URL || 'https://jsonplaceholder.typicode.com/posts/1',
        timeout: 10000
      }
    ];
  }
  
  /**
   * Start the health check service
   * Runs every 30 seconds
   */
  start() {
    if (this.isRunning) {
      global.logger?.warn('Health check service is already running');
      return;
    }
    
    global.logger?.info('Starting health check service');
    this.isRunning = true;
    
    // Run initial health check
    this.performHealthChecks();
    
    // Schedule health checks every 30 seconds
    this.checkInterval = cron.schedule('*/30 * * * * *', () => {
      this.performHealthChecks();
    }, {
      scheduled: true
    });
    
    global.logger?.info('Health check service started - running every 30 seconds');
  }
  
  /**
   * Stop the health check service
   */
  stop() {
    if (!this.isRunning) {
      global.logger?.warn('Health check service is not running');
      return;
    }
    
    global.logger?.info('Stopping health check service');
    this.isRunning = false;
    
    if (this.checkInterval) {
      this.checkInterval.stop();
      this.checkInterval = null;
    }
    
    global.logger?.info('Health check service stopped');
  }
  
  /**
   * Perform health checks for all monitored services
   */
  async performHealthChecks() {
    try {
      global.logger?.debug('Performing health checks for all services');
      
      const healthCheckPromises = this.monitoredServices.map(service => 
        this.checkServiceHealth(service)
      );
      
      await Promise.allSettled(healthCheckPromises);
      
    } catch (error) {
      global.logger?.error('Error during health checks:', error);
    }
  }
  
  /**
   * Check health of a specific service
   */
  async checkServiceHealth(service) {
    const startTime = Date.now();
    let status = 'down';
    let latency = 0;
    
    try {
      if (service.name === 'database') {
        // Special case for database health check
        await this.checkDatabaseHealth();
        status = 'up';
        latency = Date.now() - startTime;
      } else if (service.url) {
        // HTTP health check
        const response = await axios.get(service.url, {
          timeout: service.timeout,
          validateStatus: (status) => status < 500 // Accept 2xx, 3xx, 4xx as "up"
        });
        
        latency = Date.now() - startTime;
        
        if (response.status >= 200 && response.status < 400) {
          status = 'up';
        } else if (response.status >= 400 && response.status < 500) {
          status = 'warning'; // Client errors but service is responding
        }
      }
      
    } catch (error) {
      latency = Date.now() - startTime;
      
      if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
        status = 'warning'; // Timeout - service might be slow
      } else {
        status = 'down'; // Connection refused, DNS error, etc.
      }
      
      global.logger?.debug(`Health check failed for ${service.name}:`, error.message);
    }
    
    // Update service health record
    await this.updateServiceHealth(service.name, status, latency);
    
    // Check if we need to generate alerts
    await this.checkForAlerts(service.name, status, latency);
  }
  
  /**
   * Check database health
   */
  async checkDatabaseHealth() {
    const { sequelize } = require('../config/database');
    await sequelize.authenticate();
  }
  
  /**
   * Update service health record in database
   */
  async updateServiceHealth(serviceName, status, latency) {
    try {
      // Find existing service health record
      let serviceHealth = await ServiceHealth.findOne({
        where: { service_name: serviceName }
      });
      
      if (serviceHealth) {
        // Calculate new uptime based on status history
        const newUptime = await this.calculateUptime(serviceName, status);
        
        // Update existing record
        serviceHealth.status = status;
        serviceHealth.uptime = newUptime;
        serviceHealth.latency_avg = await this.calculateAverageLatency(serviceName, latency);
        serviceHealth.last_checked = new Date();
        
        await serviceHealth.save();
      } else {
        // Create new service health record
        serviceHealth = await ServiceHealth.create({
          service_name: serviceName,
          status: status,
          uptime: status === 'up' ? 100.00 : 0.00,
          latency_avg: latency,
          last_checked: new Date()
        });
      }
      
      global.logger?.debug(`Updated health for ${serviceName}: ${status} (${latency}ms)`);
      
    } catch (error) {
      global.logger?.error(`Error updating service health for ${serviceName}:`, error);
    }
  }
  
  /**
   * Calculate uptime percentage based on recent checks
   * This is a simplified calculation - in production, you might want to store check history
   */
  async calculateUptime(serviceName, currentStatus) {
    try {
      const existingService = await ServiceHealth.findOne({
        where: { service_name: serviceName }
      });
      
      if (!existingService) {
        return currentStatus === 'up' ? 100.00 : 0.00;
      }
      
      // Simple uptime calculation: weight current status with existing uptime
      const currentUptime = existingService.uptime;
      const statusWeight = currentStatus === 'up' ? 1 : (currentStatus === 'warning' ? 0.5 : 0);
      
      // Use exponential moving average with alpha = 0.1
      const newUptime = (0.9 * currentUptime) + (0.1 * statusWeight * 100);
      
      return Math.max(0, Math.min(100, newUptime));
      
    } catch (error) {
      global.logger?.error(`Error calculating uptime for ${serviceName}:`, error);
      return currentStatus === 'up' ? 100.00 : 0.00;
    }
  }
  
  /**
   * Calculate average latency using exponential moving average
   */
  async calculateAverageLatency(serviceName, currentLatency) {
    try {
      const existingService = await ServiceHealth.findOne({
        where: { service_name: serviceName }
      });
      
      if (!existingService) {
        return currentLatency;
      }
      
      // Use exponential moving average with alpha = 0.2
      const currentAvg = existingService.latency_avg;
      const newAvg = (0.8 * currentAvg) + (0.2 * currentLatency);
      
      return Math.round(newAvg);
      
    } catch (error) {
      global.logger?.error(`Error calculating average latency for ${serviceName}:`, error);
      return currentLatency;
    }
  }
  
  /**
   * Check if alerts should be generated based on service health
   */
  async checkForAlerts(serviceName, status, latency) {
    try {
      // Generate service down alert
      if (status === 'down') {
        await generateAlert('service_down', `Service '${serviceName}' is down`);
      }
      
      // Generate latency spike alert (threshold: 5000ms)
      if (latency > 5000) {
        await generateAlert('latency_spike', 
          `High latency detected for service '${serviceName}': ${latency}ms`);
      }
      
    } catch (error) {
      global.logger?.error(`Error checking alerts for ${serviceName}:`, error);
    }
  }
  
  /**
   * Add a new service to monitor
   */
  addService(name, url, timeout = 5000) {
    const existingService = this.monitoredServices.find(s => s.name === name);
    if (existingService) {
      global.logger?.warn(`Service '${name}' is already being monitored`);
      return;
    }
    
    this.monitoredServices.push({ name, url, timeout });
    global.logger?.info(`Added service '${name}' to health monitoring`);
  }
  
  /**
   * Remove a service from monitoring
   */
  removeService(name) {
    const index = this.monitoredServices.findIndex(s => s.name === name);
    if (index === -1) {
      global.logger?.warn(`Service '${name}' is not being monitored`);
      return;
    }
    
    this.monitoredServices.splice(index, 1);
    global.logger?.info(`Removed service '${name}' from health monitoring`);
  }
  
  /**
   * Get list of monitored services
   */
  getMonitoredServices() {
    return this.monitoredServices.map(s => ({
      name: s.name,
      url: s.url,
      timeout: s.timeout
    }));
  }
}

// Create singleton instance
const healthCheckService = new HealthCheckService();

module.exports = healthCheckService;