'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('service_health', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },
      service_name: {
        type: Sequelize.STRING(255),
        allowNull: false
      },
      status: {
        type: Sequelize.ENUM('up', 'down', 'warning'),
        allowNull: false
      },
      uptime: {
        type: Sequelize.DECIMAL(5, 2),
        allowNull: false
      },
      latency_avg: {
        type: Sequelize.INTEGER,
        allowNull: false
      },
      last_checked: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW
      }
    });

    // Add indexes
    await queryInterface.addIndex('service_health', ['service_name'], {
      name: 'idx_service_health_service_name'
    });
    await queryInterface.addIndex('service_health', ['last_checked'], {
      name: 'idx_service_health_last_checked'
    });
    await queryInterface.addIndex('service_health', ['status'], {
      name: 'idx_service_health_status'
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('service_health');
  }
};