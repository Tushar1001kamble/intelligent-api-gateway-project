'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('alerts', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },
      type: {
        type: Sequelize.ENUM('error_rate', 'latency_spike', 'traffic_spike', 'service_down'),
        allowNull: false
      },
      message: {
        type: Sequelize.TEXT,
        allowNull: false
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW
      },
      resolved: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false
      }
    });

    // Add indexes
    await queryInterface.addIndex('alerts', ['created_at'], {
      name: 'idx_alerts_created_at'
    });
    await queryInterface.addIndex('alerts', ['resolved'], {
      name: 'idx_alerts_resolved'
    });
    await queryInterface.addIndex('alerts', ['type'], {
      name: 'idx_alerts_type'
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('alerts');
  }
};