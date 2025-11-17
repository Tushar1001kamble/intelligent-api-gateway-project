const express = require('express');
const { Op } = require('sequelize');
const Alert = require('../models/Alert');

const router = express.Router();

/**
 * GET /alerts
 * Retrieve alerts with filtering and pagination
 * Requirements: 5.4, 9.9, 10.4, 10.5, 10.6
 */
router.get('/', async (req, res) => {
  try {
    const {
      type,
      resolved,
      limit = 50,
      offset = 0,
      sort_by = 'created_at',
      sort_order = 'DESC'
    } = req.query;
    
    // Build where clause based on query parameters
    const whereClause = {};
    
    if (type && ['error_rate', 'latency_spike', 'traffic_spike', 'service_down'].includes(type)) {
      whereClause.type = type;
    }
    
    if (resolved !== undefined) {
      whereClause.resolved = resolved === 'true';
    }
    
    // Validate sort parameters
    const validSortFields = ['created_at', 'type', 'resolved'];
    const validSortOrders = ['ASC', 'DESC'];
    
    const sortField = validSortFields.includes(sort_by) ? sort_by : 'created_at';
    const sortOrder = validSortOrders.includes(sort_order.toUpperCase()) ? sort_order.toUpperCase() : 'DESC';
    
    // Parse pagination parameters
    const limitNum = Math.min(parseInt(limit) || 50, 100); // Max 100 records
    const offsetNum = parseInt(offset) || 0;
    
    // Fetch alerts with pagination
    const { count, rows: alerts } = await Alert.findAndCountAll({
      where: whereClause,
      limit: limitNum,
      offset: offsetNum,
      order: [[sortField, sortOrder]]
    });
    
    // Calculate summary statistics
    const totalAlerts = count;
    const unresolvedAlerts = await Alert.count({
      where: { resolved: false }
    });
    
    // Get alert counts by type for unresolved alerts
    const alertsByType = await Alert.findAll({
      attributes: [
        'type',
        [Alert.sequelize.fn('COUNT', Alert.sequelize.col('id')), 'count']
      ],
      where: { resolved: false },
      group: ['type'],
      raw: true
    });
    
    const typeStats = alertsByType.reduce((acc, alert) => {
      acc[alert.type] = parseInt(alert.count);
      return acc;
    }, {});
    
    res.json({
      summary: {
        total_alerts: totalAlerts,
        unresolved_alerts: unresolvedAlerts,
        alerts_by_type: {
          error_rate: typeStats.error_rate || 0,
          latency_spike: typeStats.latency_spike || 0,
          traffic_spike: typeStats.traffic_spike || 0,
          service_down: typeStats.service_down || 0
        }
      },
      pagination: {
        total: totalAlerts,
        limit: limitNum,
        offset: offsetNum,
        has_more: offsetNum + limitNum < totalAlerts
      },
      alerts: alerts.map(alert => ({
        id: alert.id,
        type: alert.type,
        message: alert.message,
        created_at: alert.created_at,
        resolved: alert.resolved
      }))
    });
    
  } catch (error) {
    global.logger?.error('Error fetching alerts:', error);
    res.status(500).json({
      error: {
        code: 'ALERTS_ERROR',
        message: 'Failed to retrieve alerts',
        timestamp: new Date().toISOString()
      }
    });
  }
});

/**
 * PUT /alerts/:id/resolve
 * Mark an alert as resolved
 */
router.put('/:id/resolve', async (req, res) => {
  try {
    const { id } = req.params;
    
    const alert = await Alert.findByPk(id);
    
    if (!alert) {
      return res.status(404).json({
        error: {
          code: 'ALERT_NOT_FOUND',
          message: `Alert with ID ${id} not found`,
          timestamp: new Date().toISOString()
        }
      });
    }
    
    if (alert.resolved) {
      return res.status(400).json({
        error: {
          code: 'ALERT_ALREADY_RESOLVED',
          message: 'Alert is already resolved',
          timestamp: new Date().toISOString()
        }
      });
    }
    
    alert.resolved = true;
    await alert.save();
    
    global.logger?.info(`Alert ${id} marked as resolved`);
    
    res.json({
      message: 'Alert marked as resolved',
      alert: {
        id: alert.id,
        type: alert.type,
        message: alert.message,
        created_at: alert.created_at,
        resolved: alert.resolved
      }
    });
    
  } catch (error) {
    global.logger?.error('Error resolving alert:', error);
    res.status(500).json({
      error: {
        code: 'ALERT_RESOLVE_ERROR',
        message: 'Failed to resolve alert',
        timestamp: new Date().toISOString()
      }
    });
  }
});

/**
 * GET /alerts/recent
 * Get recent unresolved alerts (last 24 hours)
 */
router.get('/recent', async (req, res) => {
  try {
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    
    const recentAlerts = await Alert.findAll({
      where: {
        resolved: false,
        created_at: {
          [Op.gte]: twentyFourHoursAgo
        }
      },
      order: [['created_at', 'DESC']],
      limit: 20
    });
    
    res.json({
      alerts: recentAlerts.map(alert => ({
        id: alert.id,
        type: alert.type,
        message: alert.message,
        created_at: alert.created_at,
        resolved: alert.resolved
      }))
    });
    
  } catch (error) {
    global.logger?.error('Error fetching recent alerts:', error);
    res.status(500).json({
      error: {
        code: 'RECENT_ALERTS_ERROR',
        message: 'Failed to retrieve recent alerts',
        timestamp: new Date().toISOString()
      }
    });
  }
});

module.exports = router;