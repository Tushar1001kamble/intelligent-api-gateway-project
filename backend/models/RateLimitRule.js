const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const RateLimitRule = sequelize.define('RateLimitRule', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  path: {
    type: DataTypes.STRING(500),
    allowNull: false,
    validate: {
      notEmpty: {
        msg: 'Path cannot be empty'
      },
      len: {
        args: [1, 500],
        msg: 'Path must be between 1 and 500 characters'
      }
    }
  },
  limit_per_second: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      isInt: {
        msg: 'Limit per second must be an integer'
      },
      min: {
        args: [1],
        msg: 'Limit per second must be at least 1'
      },
      max: {
        args: [10000],
        msg: 'Limit per second cannot exceed 10,000'
      }
    }
  },
  burst_capacity: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      isInt: {
        msg: 'Burst capacity must be an integer'
      },
      min: {
        args: [1],
        msg: 'Burst capacity must be at least 1'
      },
      max: {
        args: [100000],
        msg: 'Burst capacity cannot exceed 100,000'
      }
    }
  },
  per_user: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false
  },
  active: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true
  },
  created_at: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW
  }
}, {
  tableName: 'rate_limit_rules',
  timestamps: false,
  indexes: [
    {
      fields: ['path']
    },
    {
      fields: ['active']
    },
    {
      fields: ['per_user']
    }
  ]
});

module.exports = RateLimitRule;