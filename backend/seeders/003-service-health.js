'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.bulkInsert('service_health', [
      {
        service_name: 'Authentication Service',
        status: 'up',
        uptime: 99.95,
        latency_avg: 45,
        last_checked: new Date()
      },
      {
        service_name: 'Database Service',
        status: 'up',
        uptime: 99.99,
        latency_avg: 12,
        last_checked: new Date()
      },
      {
        service_name: 'Cache Service',
        status: 'warning',
        uptime: 98.50,
        latency_avg: 8,
        last_checked: new Date()
      },
      {
        service_name: 'External API Gateway',
        status: 'up',
        uptime: 99.80,
        latency_avg: 120,
        last_checked: new Date()
      }
    ], {});
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.bulkDelete('service_health', null, {});
  }
};