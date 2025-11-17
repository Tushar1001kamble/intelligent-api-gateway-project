const express = require('express');
const { Op } = require('sequelize');
const ServiceHealth = require('../models/ServiceHealth');

const router = express.Router();

/**
 * GET /service-health
 * Retrieve service health status information
 * Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 9.9
 */
router.get('/', async (req, res) => {
  try {
    const { status, service_name } = req.query;
    
    // Build where clause based on query parameters
    const whereClause = {};
    
    if (status && ['up', 'down', 'warning'].includes(status)) {
      whereClause.status = status;
    }
    
    if (service_name) {
      whereClause.service_name = {
        [Op.like]: `%${service_name}%`
      };
    }
    
    // Fetch service health records
    const services = await ServiceHealth.findAll({
      where: whereClause,
      order: [
        ['status', 'ASC'], // Show 'down' services first, then 'warning', then 'up'
        ['last_checked', 'DESC']
      ]
    });
    
    // Calculate summary statistics
    const totalServices = services.length;
    const upServices = services.filter(s => s.status === 'up').length;
    const downServices = services.filter(s => s.status === 'down').length;
    const warningServices = services.filter(s => s.status === 'warning').length;
    
    // Calculate average uptime and latency
    const avgUptime = totalServices > 0 
      ? services.reduce((sum, s) => sum + parseFloat(s.uptime), 0) / totalServices 
      : 0;
    const avgLatency = totalServices > 0 
      ? services.reduce((sum, s) => sum + s.latency_avg, 0) / totalServices 
      : 0;
    
    res.json({
      summary: {
        total_services: totalServices,
        up_services: upServices,
        down_services: downServices,
        warning_services: warningServices,
        average_uptime: Math.round(avgUptime * 100) / 100,
        average_latency: Math.round(avgLatency)
      },
      services: services.map(service => ({
        id: service.id,
        service_name: service.service_name,
        status: service.status,
        uptime: parseFloat(service.uptime),
        latency_avg: service.latency_avg,
        last_checked: service.last_checked
      }))
    });
    
  } catch (error) {
    global.logger?.error('Error fetching service health:', error);
    res.status(500).json({
      error: {
        code: 'SERVICE_HEALTH_ERROR',
        message: 'Failed to retrieve service health information',
        timestamp: new Date().toISOString()
      }
    });
  }
});

/**
 * GET /service-health/:serviceName
 * Get detailed health information for a specific service
 */
router.get('/:serviceName', async (req, res) => {
  try {
    const { serviceName } = req.params;
    
    const service = await ServiceHealth.findOne({
      where: { service_name: serviceName }
    });
    
    if (!service) {
      return res.status(404).json({
        error: {
          code: 'SERVICE_NOT_FOUND',
          message: `Service '${serviceName}' not found`,
          timestamp: new Date().toISOString()
        }
      });
    }
    
    res.json({
      id: service.id,
      service_name: service.service_name,
      status: service.status,
      uptime: parseFloat(service.uptime),
      latency_avg: service.latency_avg,
      last_checked: service.last_checked
    });
    
  } catch (error) {
    global.logger?.error('Error fetching service health details:', error);
    res.status(500).json({
      error: {
        code: 'SERVICE_HEALTH_ERROR',
        message: 'Failed to retrieve service health details',
        timestamp: new Date().toISOString()
      }
    });
  }
});

module.exports = router;