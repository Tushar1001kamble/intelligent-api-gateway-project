'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Check if request logs already exist
    const existingLogs = await queryInterface.sequelize.query(
      'SELECT COUNT(*) as count FROM request_logs',
      { type: Sequelize.QueryTypes.SELECT }
    );
    
    if (existingLogs[0].count > 0) {
      console.log('Request logs already exist, skipping seeding.');
      return;
    }
    
    // Generate sample request logs with realistic data
    const sampleLogs = [];
    const methods = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'];
    const endpoints = [
      '/api/users',
      '/api/users/{id}',
      '/api/products',
      '/api/products/{id}',
      '/api/orders',
      '/api/orders/{id}',
      '/api/auth/login',
      '/api/auth/logout',
      '/api/auth/refresh',
      '/api/payments',
      '/api/payments/{id}',
      '/api/analytics/events',
      '/api/notifications',
      '/api/search',
      '/api/upload',
      '/api/download/{file}',
      '/api/settings',
      '/api/profile',
      '/api/dashboard/stats',
      '/api/reports/generate'
    ];
    const statusCodes = [200, 201, 204, 400, 401, 403, 404, 422, 429, 500, 502, 503];
    const apiKeyIds = [1, 2, 3]; // Corresponding to the API keys from 001-api-keys.js

    // Generate logs for the past 30 days
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - (30 * 24 * 60 * 60 * 1000));

    for (let i = 0; i < 500; i++) {
      // Random timestamp within the last 30 days
      const timestamp = new Date(
        thirtyDaysAgo.getTime() + Math.random() * (now.getTime() - thirtyDaysAgo.getTime())
      );

      const method = methods[Math.floor(Math.random() * methods.length)];
      const endpoint = endpoints[Math.floor(Math.random() * endpoints.length)];
      const status = statusCodes[Math.floor(Math.random() * statusCodes.length)];
      
      // Generate realistic latency based on status code
      let latency;
      if (status >= 500) {
        latency = Math.floor(Math.random() * 5000) + 2000; // 2-7 seconds for server errors
      } else if (status >= 400) {
        latency = Math.floor(Math.random() * 1000) + 100; // 100ms-1.1s for client errors
      } else {
        latency = Math.floor(Math.random() * 800) + 50; // 50-850ms for success
      }

      // Generate request body for POST/PUT/PATCH methods
      let requestBody = null;
      if (['POST', 'PUT', 'PATCH'].includes(method)) {
        if (endpoint.includes('users')) {
          requestBody = JSON.stringify({
            name: `User ${i}`,
            email: `user${i}@example.com`,
            role: Math.random() > 0.5 ? 'user' : 'admin'
          });
        } else if (endpoint.includes('products')) {
          requestBody = JSON.stringify({
            name: `Product ${i}`,
            price: Math.floor(Math.random() * 1000) + 10,
            category: ['electronics', 'clothing', 'books', 'home'][Math.floor(Math.random() * 4)]
          });
        } else if (endpoint.includes('orders')) {
          requestBody = JSON.stringify({
            items: [
              { productId: Math.floor(Math.random() * 100) + 1, quantity: Math.floor(Math.random() * 5) + 1 }
            ],
            total: Math.floor(Math.random() * 500) + 20
          });
        } else if (endpoint.includes('auth/login')) {
          requestBody = JSON.stringify({
            email: `user${i}@example.com`,
            password: 'password123'
          });
        } else {
          requestBody = JSON.stringify({
            data: `Sample data for ${endpoint}`,
            timestamp: timestamp.toISOString()
          });
        }
      }

      // Generate response body based on status code
      let responseBody = null;
      if (status >= 200 && status < 300) {
        if (method === 'GET') {
          if (endpoint.includes('users')) {
            responseBody = JSON.stringify({
              id: i,
              name: `User ${i}`,
              email: `user${i}@example.com`,
              createdAt: timestamp.toISOString()
            });
          } else if (endpoint.includes('products')) {
            responseBody = JSON.stringify({
              id: i,
              name: `Product ${i}`,
              price: Math.floor(Math.random() * 1000) + 10,
              inStock: Math.random() > 0.3
            });
          } else {
            responseBody = JSON.stringify({
              success: true,
              data: `Response data for ${endpoint}`,
              timestamp: timestamp.toISOString()
            });
          }
        } else {
          responseBody = JSON.stringify({
            success: true,
            message: 'Operation completed successfully',
            id: i
          });
        }
      } else if (status >= 400 && status < 500) {
        const errorMessages = {
          400: 'Bad Request - Invalid input data',
          401: 'Unauthorized - Invalid credentials',
          403: 'Forbidden - Insufficient permissions',
          404: 'Not Found - Resource does not exist',
          422: 'Unprocessable Entity - Validation failed',
          429: 'Too Many Requests - Rate limit exceeded'
        };
        responseBody = JSON.stringify({
          error: {
            code: status,
            message: errorMessages[status] || 'Client Error',
            timestamp: timestamp.toISOString()
          }
        });
      } else {
        responseBody = JSON.stringify({
          error: {
            code: status,
            message: 'Internal Server Error',
            timestamp: timestamp.toISOString()
          }
        });
      }

      sampleLogs.push({
        api_key_id: apiKeyIds[Math.floor(Math.random() * apiKeyIds.length)],
        method,
        endpoint,
        status,
        latency_ms: latency,
        timestamp,
        request_body: requestBody,
        response_body: responseBody
      });
    }

    // Sort by timestamp to make the data more realistic
    sampleLogs.sort((a, b) => a.timestamp - b.timestamp);

    await queryInterface.bulkInsert('request_logs', sampleLogs, {});
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.bulkDelete('request_logs', null, {});
  }
};