const Alert = require('../models/Alert');
const { Op } = require('sequelize');

/**
 * Alert Service for generating and managing alerts
 * Requirements: 10.4, 10.5, 10.6
 */
class AlertService {
  constructor() {
    // Alert cooldown periods (in minutes) to prevent spam
    this.cooldownPeriods = {
      error_rate: 10,      // 10 minutes
      latency_spike: 5,    // 5 minutes
      traffic_spike: 15,   // 15 minutes
      service_down: 2      // 2 minutes
    };
  }
  
  /**
   * Generate a new alert if not in cooldown period
   */
  async generateAlert(type, message) {
    try {
      // Validate alert type
      const validTypes = ['error_rate', 'latency_spike', 'traffic_spike', 'service_down'];
      if (!validTypes.includes(type)) {
        throw new Error(`Invalid alert type: ${type}`);
      }
      
      // Check if we're in cooldown period for this alert type
      const isInCooldown = await this.isInCooldownPeriod(type);
      if (isInCooldown) {
        global.logger?.debug(`Alert type '${type}' is in cooldown period, skipping alert generation`);
        return null;
      }
      
      // Create the alert
      const alert = await Alert.create({
        type,
        message,
        created_at: new Date(),
        resolved: false
      });
      
      global.logger?.info(`Generated alert [${type}]: ${message}`);
      
      // Log alert for monitoring/notification systems
      this.logAlertForNotification(alert);
      
      return alert;
      
    } catch (error) {
      global.logger?.error('Error generating alert:', error);
      throw error;
    }
  }
  
  /**
   * Check if alert type is in cooldown period
   */
  async isInCooldownPeriod(type) {
    try {
      const cooldownMinutes = this.cooldownPeriods[type] || 5;
      const cooldownTime = new Date(Date.now() - cooldownMinutes * 60 * 1000);
      
      const recentAlert = await Alert.findOne({
        where: {
          type,
          created_at: {
            [Op.gte]: cooldownTime
          }
        },
        order: [['created_at', 'DESC']]
      });
      
      return recentAlert !== null;
      
    } catch (error) {
      global.logger?.error('Error checking cooldown period:', error);
      return false; // If error, allow alert generation
    }
  }
  
  /**
   * Resolve an alert by ID
   */
  async resolveAlert(alertId) {
    try {
      const alert = await Alert.findByPk(alertId);
      
      if (!alert) {
        throw new Error(`Alert with ID ${alertId} not found`);
      }
      
      if (alert.resolved) {
        global.logger?.warn(`Alert ${alertId} is already resolved`);
        return alert;
      }
      
      alert.resolved = true;
      await alert.save();
      
      global.logger?.info(`Resolved alert ${alertId}: ${alert.message}`);
      
      return alert;
      
    } catch (error) {
      global.logger?.error('Error resolving alert:', error);
      throw error;
    }
  }
  
  /**
   * Resolve all alerts of a specific type
   */
  async resolveAlertsByType(type) {
    try {
      const validTypes = ['error_rate', 'latency_spike', 'traffic_spike', 'service_down'];
      if (!validTypes.includes(type)) {
        throw new Error(`Invalid alert type: ${type}`);
      }
      
      const [updatedCount] = await Alert.update(
        { resolved: true },
        {
          where: {
            type,
            resolved: false
          }
        }
      );
      
      global.logger?.info(`Resolved ${updatedCount} alerts of type '${type}'`);
      
      return updatedCount;
      
    } catch (error) {
      global.logger?.error('Error resolving alerts by type:', error);
      throw error;
    }
  }
  
  /**
   * Get unresolved alerts
   */
  async getUnresolvedAlerts(limit = 50) {
    try {
      const alerts = await Alert.findAll({
        where: { resolved: false },
        order: [['created_at', 'DESC']],
        limit
      });
      
      return alerts;
      
    } catch (error) {
      global.logger?.error('Error fetching unresolved alerts:', error);
      throw error;
    }
  }
  
  /**
   * Get alert statistics
   */
  async getAlertStatistics(hours = 24) {
    try {
      const timeThreshold = new Date(Date.now() - hours * 60 * 60 * 1000);
      
      // Get total alerts in time period
      const totalAlerts = await Alert.count({
        where: {
          created_at: {
            [Op.gte]: timeThreshold
          }
        }
      });
      
      // Get unresolved alerts
      const unresolvedAlerts = await Alert.count({
        where: {
          resolved: false,
          created_at: {
            [Op.gte]: timeThreshold
          }
        }
      });
      
      // Get alerts by type
      const alertsByType = await Alert.findAll({
        attributes: [
          'type',
          [Alert.sequelize.fn('COUNT', Alert.sequelize.col('id')), 'count']
        ],
        where: {
          created_at: {
            [Op.gte]: timeThreshold
          }
        },
        group: ['type'],
        raw: true
      });
      
      const typeStats = alertsByType.reduce((acc, alert) => {
        acc[alert.type] = parseInt(alert.count);
        return acc;
      }, {});
      
      return {
        total_alerts: totalAlerts,
        unresolved_alerts: unresolvedAlerts,
        resolved_alerts: totalAlerts - unresolvedAlerts,
        alerts_by_type: {
          error_rate: typeStats.error_rate || 0,
          latency_spike: typeStats.latency_spike || 0,
          traffic_spike: typeStats.traffic_spike || 0,
          service_down: typeStats.service_down || 0
        },
        time_period_hours: hours
      };
      
    } catch (error) {
      global.logger?.error('Error getting alert statistics:', error);
      throw error;
    }
  }
  
  /**
   * Clean up old resolved alerts
   */
  async cleanupOldAlerts(daysOld = 30) {
    try {
      const cutoffDate = new Date(Date.now() - daysOld * 24 * 60 * 60 * 1000);
      
      const deletedCount = await Alert.destroy({
        where: {
          resolved: true,
          created_at: {
            [Op.lt]: cutoffDate
          }
        }
      });
      
      global.logger?.info(`Cleaned up ${deletedCount} old resolved alerts (older than ${daysOld} days)`);
      
      return deletedCount;
      
    } catch (error) {
      global.logger?.error('Error cleaning up old alerts:', error);
      throw error;
    }
  }
  
  /**
   * Log alert for external notification systems
   * This is where you would integrate with email, Slack, PagerDuty, etc.
   */
  logAlertForNotification(alert) {
    // In a production system, you would integrate with notification services here
    // For now, we'll just log at a high level
    
    const severity = this.getAlertSeverity(alert.type);
    
    global.logger?.warn(`[ALERT-${severity}] ${alert.type.toUpperCase()}: ${alert.message}`, {
      alertId: alert.id,
      alertType: alert.type,
      severity,
      timestamp: alert.created_at
    });
    
    // TODO: Integrate with notification services
    // - Email notifications for critical alerts
    // - Slack/Teams integration
    // - PagerDuty for service_down alerts
    // - SMS for critical alerts during off-hours
  }
  
  /**
   * Get alert severity level
   */
  getAlertSeverity(alertType) {
    const severityMap = {
      service_down: 'CRITICAL',
      error_rate: 'HIGH',
      latency_spike: 'MEDIUM',
      traffic_spike: 'LOW'
    };
    
    return severityMap[alertType] || 'MEDIUM';
  }
  
  /**
   * Update cooldown periods
   */
  updateCooldownPeriods(newCooldowns) {
    this.cooldownPeriods = {
      ...this.cooldownPeriods,
      ...newCooldowns
    };
    
    global.logger?.info('Updated alert cooldown periods:', this.cooldownPeriods);
  }
  
  /**
   * Get current cooldown periods
   */
  getCooldownPeriods() {
    return { ...this.cooldownPeriods };
  }
}

// Create singleton instance
const alertService = new AlertService();

/**
 * Convenience function for generating alerts
 */
async function generateAlert(type, message) {
  return await alertService.generateAlert(type, message);
}

module.exports = {
  AlertService,
  alertService,
  generateAlert
};