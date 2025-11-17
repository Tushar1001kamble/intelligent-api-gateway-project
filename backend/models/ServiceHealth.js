const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const ServiceHealth = sequelize.define('ServiceHealth', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  service_name: {
    type: DataTypes.STRING(255),
    allowNull: false,
    validate: {
      notEmpty: {
        msg: 'Service name cannot be empty'
      },
      len: {
        args: [1, 255],
        msg: 'Service name must be between 1 and 255 characters'
      }
    }
  },
  status: {
    type: DataTypes.ENUM('up', 'down', 'warning'),
    allowNull: false,
    validate: {
      notEmpty: {
        msg: 'Service status cannot be empty'
      },
      isIn: {
        args: [['up', 'down', 'warning']],
        msg: 'Invalid service status'
      }
    }
  },
  uptime: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: false,
    validate: {
      isDecimal: {
        msg: 'Uptime must be a decimal number'
      },
      min: {
        args: [0.00],
        msg: 'Uptime cannot be negative'
      },
      max: {
        args: [100.00],
        msg: 'Uptime cannot exceed 100%'
      }
    }
  },
  latency_avg: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      isInt: {
        msg: 'Average latency must be an integer'
      },
      min: {
        args: [0],
        msg: 'Average latency cannot be negative'
      }
    }
  },
  last_checked: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW
  }
}, {
  tableName: 'service_health',
  timestamps: false,
  indexes: [
    {
      fields: ['service_name']
    },
    {
      fields: ['last_checked']
    },
    {
      fields: ['status']
    }
  ]
});

module.exports = ServiceHealth;