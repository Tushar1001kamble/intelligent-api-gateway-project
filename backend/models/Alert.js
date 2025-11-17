const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Alert = sequelize.define('Alert', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  type: {
    type: DataTypes.ENUM('error_rate', 'latency_spike', 'traffic_spike', 'service_down'),
    allowNull: false,
    validate: {
      notEmpty: {
        msg: 'Alert type cannot be empty'
      },
      isIn: {
        args: [['error_rate', 'latency_spike', 'traffic_spike', 'service_down']],
        msg: 'Invalid alert type'
      }
    }
  },
  message: {
    type: DataTypes.TEXT,
    allowNull: false,
    validate: {
      notEmpty: {
        msg: 'Alert message cannot be empty'
      },
      len: {
        args: [1, 1000],
        msg: 'Alert message must be between 1 and 1000 characters'
      }
    }
  },
  created_at: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW
  },
  resolved: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false
  }
}, {
  tableName: 'alerts',
  timestamps: false,
  indexes: [
    {
      fields: ['created_at']
    },
    {
      fields: ['resolved']
    },
    {
      fields: ['type']
    }
  ]
});

module.exports = Alert;