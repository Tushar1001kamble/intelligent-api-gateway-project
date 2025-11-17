'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.bulkInsert('rate_limit_rules', [
      {
        path: '/api/auth/*',
        limit_per_second: 10,
        burst_capacity: 20,
        per_user: true,
        active: true,
        created_at: new Date()
      },
      {
        path: '/api/search/*',
        limit_per_second: 100,
        burst_capacity: 200,
        per_user: false,
        active: true,
        created_at: new Date()
      },
      {
        path: '/api/orders/*',
        limit_per_second: 50,
        burst_capacity: 100,
        per_user: true,
        active: true,
        created_at: new Date()
      },
      {
        path: '/api/public/*',
        limit_per_second: 1000,
        burst_capacity: 2000,
        per_user: false,
        active: true,
        created_at: new Date()
      }
    ], {});
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.bulkDelete('rate_limit_rules', null, {});
  }
};