'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('request_logs', {
      id: {
        type: Sequelize.BIGINT,
        primaryKey: true,
        autoIncrement: true
      },
      api_key_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'api_keys',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL'
      },
      method: {
        type: Sequelize.STRING(10),
        allowNull: false
      },
      endpoint: {
        type: Sequelize.STRING(500),
        allowNull: false
      },
      status: {
        type: Sequelize.INTEGER,
        allowNull: false
      },
      latency_ms: {
        type: Sequelize.INTEGER,
        allowNull: false
      },
      timestamp: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW
      },
      request_body: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      response_body: {
        type: Sequelize.TEXT,
        allowNull: true
      }
    });

    // Add indexes
    await queryInterface.addIndex('request_logs', ['timestamp'], {
      name: 'idx_request_logs_timestamp'
    });
    await queryInterface.addIndex('request_logs', ['endpoint'], {
      name: 'idx_request_logs_endpoint'
    });
    await queryInterface.addIndex('request_logs', ['status'], {
      name: 'idx_request_logs_status'
    });
    await queryInterface.addIndex('request_logs', ['api_key_id'], {
      name: 'idx_request_logs_api_key_id'
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('request_logs');
  }
};