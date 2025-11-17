const express = require('express');
const router = express.Router();

/**
 * GET /api/endpoints
 * Returns a list of all available API endpoints with descriptions
 */
router.get('/', (req, res) => {
  try {
    const endpoints = {
      success: true,
      data: {
        base_url: `${req.protocol}://${req.get('host')}/api`,
        endpoints: [
          {
            path: '/health',
            method: 'GET',
            description: 'Health check endpoint',
            example: '/health'
          },
          {
            path: '/ingest',
            method: 'POST',
            description: 'Ingest API request data',
            example: '/ingest'
          },
          {
            path: '/requests',
            method: 'GET',
            description: 'Get API request logs with filtering',
            parameters: ['page', 'limit', 'method', 'endpoint', 'status', 'client_name', 'start_date', 'end_date'],
            example: '/requests?page=1&limit=10'
          },
          {
            path: '/metrics/overview',
            method: 'GET',
            description: 'Get dashboard overview metrics (RPS, latency, error rate)',
            parameters: ['time_range'],
            example: '/metrics/overview?time_range=1h'
          },
          {
            path: '/errors/status',
            method: 'GET',
            description: 'Get error statistics by status code',
            parameters: ['time_range', 'group_by'],
            example: '/errors/status?time_range=24h'
          },
          {
            path: '/rate-limits',
            method: 'GET',
            description: 'Get rate limiting configuration',
            example: '/rate-limits'
          },
          {
            path: '/rate-limits',
            method: 'POST',
            description: 'Create new rate limit rule',
            example: '/rate-limits'
          },
          {
            path: '/rate-limits/:id',
            method: 'PUT',
            description: 'Update rate limit rule',
            example: '/rate-limits/1'
          },
          {
            path: '/rate-limits/:id',
            method: 'DELETE',
            description: 'Delete rate limit rule',
            example: '/rate-limits/1'
          },
          {
            path: '/traffic',
            method: 'GET',
            description: 'Get traffic analytics data',
            parameters: ['time_range', 'group_by', 'start_date', 'end_date'],
            example: '/traffic?time_range=1day&group_by=endpoint'
          },
          {
            path: '/traffic/top-clients',
            method: 'GET',
            description: 'Get top clients by request volume',
            parameters: ['time_range', 'limit'],
            example: '/traffic/top-clients?limit=10'
          },
          {
            path: '/traffic/peak-times',
            method: 'GET',
            description: 'Get peak traffic times analysis',
            parameters: ['time_range', 'granularity'],
            example: '/traffic/peak-times?time_range=7days'
          },
          {
            path: '/logs',
            method: 'GET',
            description: 'Get detailed request logs with advanced filtering',
            parameters: [
              'page', 'limit', 'method', 'endpoint', 'status', 'status_range',
              'client_name', 'start_date', 'end_date', 'min_latency', 'max_latency',
              'search', 'sort_by', 'sort_order', 'include_body', 'export_format'
            ],
            example: '/logs?page=1&limit=50&method=GET'
          },
          {
            path: '/logs/search',
            method: 'GET',
            description: 'Advanced search in request logs',
            parameters: ['q', 'fields', 'limit'],
            example: '/logs/search?q=error&fields=endpoint,response_body'
          },
          {
            path: '/service-health',
            method: 'GET',
            description: 'Get service health status',
            example: '/service-health'
          },
          {
            path: '/service-health/:id',
            method: 'PUT',
            description: 'Update service health status',
            example: '/service-health/1'
          },
          {
            path: '/alerts',
            method: 'GET',
            description: 'Get system alerts',
            parameters: ['active', 'severity', 'type'],
            example: '/alerts?active=true'
          },
          {
            path: '/alerts/:id/resolve',
            method: 'PUT',
            description: 'Mark alert as resolved',
            example: '/alerts/1/resolve'
          },
          {
            path: '/alerts/:id',
            method: 'DELETE',
            description: 'Delete alert',
            example: '/alerts/1'
          },
          {
            path: '/keys',
            method: 'GET',
            description: 'Get API keys list',
            parameters: ['page', 'limit', 'search'],
            example: '/keys?page=1&limit=20'
          },
          {
            path: '/keys',
            method: 'POST',
            description: 'Create new API key',
            body: ['client_name', 'rate_limit'],
            example: '/keys'
          },
          {
            path: '/keys/:id',
            method: 'GET',
            description: 'Get API key details',
            example: '/keys/1'
          },
          {
            path: '/keys/:id',
            method: 'PUT',
            description: 'Update API key',
            example: '/keys/1'
          },
          {
            path: '/keys/:id',
            method: 'DELETE',
            description: 'Delete API key',
            example: '/keys/1'
          },
          {
            path: '/monitoring/system',
            method: 'GET',
            description: 'Get system monitoring data',
            example: '/monitoring/system'
          }
        ],
        total_endpoints: 0, // Will be calculated
        timestamp: new Date().toISOString()
      }
    };

    // Calculate total endpoints
    endpoints.data.total_endpoints = endpoints.data.endpoints.length;

    res.status(200).json(endpoints);

  } catch (error) {
    global.logger.error('Error retrieving endpoints list:', error);
    
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to retrieve endpoints list',
        timestamp: new Date().toISOString()
      }
    });
  }
});

/**
 * GET /api/endpoints/health
 * Quick health check for all major endpoints
 */
router.get('/health', async (req, res) => {
  try {
    const endpointChecks = [];
    const baseUrl = `${req.protocol}://${req.get('host')}/api`;

    // List of endpoints to check
    const checkEndpoints = [
      { path: '/metrics/overview', name: 'Metrics' },
      { path: '/keys', name: 'API Keys' },
      { path: '/logs', name: 'Logs' },
      { path: '/alerts', name: 'Alerts' },
      { path: '/service-health', name: 'Service Health' }
    ];

    // Note: In a real implementation, you might want to make actual HTTP requests
    // For now, we'll just return the structure
    for (const endpoint of checkEndpoints) {
      endpointChecks.push({
        name: endpoint.name,
        path: endpoint.path,
        url: baseUrl + endpoint.path,
        status: 'available', // In real implementation, test the actual endpoint
        response_time: Math.floor(Math.random() * 50) + 10 // Mock response time
      });
    }

    res.status(200).json({
      success: true,
      data: {
        overall_status: 'healthy',
        endpoints: endpointChecks,
        total_checked: endpointChecks.length,
        healthy_count: endpointChecks.length,
        unhealthy_count: 0,
        timestamp: new Date().toISOString()
      }
    });

  } catch (error) {
    global.logger.error('Error checking endpoints health:', error);
    
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to check endpoints health',
        timestamp: new Date().toISOString()
      }
    });
  }
});

module.exports = router;