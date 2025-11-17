'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('api_keys', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },
      api_key: {
        type: Sequelize.STRING(255),
        allowNull: false,
        unique: true
      },
      client_name: {
        type: Sequelize.STRING(255),
        allowNull: false
      },
      rate_limit: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 1000
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW
      }
    });

    // Add index for api_key
    await queryInterface.addIndex('api_keys', ['api_key'], {
      unique: true,
      name: 'idx_api_keys_api_key'
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('api_keys');
  }
};