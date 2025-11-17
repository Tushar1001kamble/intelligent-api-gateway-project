'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('rate_limit_rules', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },
      path: {
        type: Sequelize.STRING(500),
        allowNull: false
      },
      limit_per_second: {
        type: Sequelize.INTEGER,
        allowNull: false
      },
      burst_capacity: {
        type: Sequelize.INTEGER,
        allowNull: false
      },
      per_user: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false
      },
      active: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW
      }
    });

    // Add indexes
    await queryInterface.addIndex('rate_limit_rules', ['path'], {
      name: 'idx_rate_limit_rules_path'
    });
    await queryInterface.addIndex('rate_limit_rules', ['active'], {
      name: 'idx_rate_limit_rules_active'
    });
    await queryInterface.addIndex('rate_limit_rules', ['per_user'], {
      name: 'idx_rate_limit_rules_per_user'
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('rate_limit_rules');
  }
};