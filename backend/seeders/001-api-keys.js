'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.bulkInsert('api_keys', [
      {
        api_key: 'demo_key_12345678901234567890123456789012',
        client_name: 'Demo Client',
        rate_limit: 1000,
        created_at: new Date()
      },
      {
        api_key: 'test_key_abcdefghijklmnopqrstuvwxyz123456',
        client_name: 'Test Application',
        rate_limit: 500,
        created_at: new Date()
      },
      {
        api_key: 'prod_key_98765432109876543210987654321098',
        client_name: 'Production Service',
        rate_limit: 2000,
        created_at: new Date()
      }
    ], {});
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.bulkDelete('api_keys', null, {});
  }
};