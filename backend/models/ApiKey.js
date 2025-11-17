const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const ApiKey = sequelize.define('ApiKey', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  api_key: {
    type: DataTypes.STRING(255),
    allowNull: false,
    unique: true,
    validate: {
      notEmpty: {
        msg: 'API key cannot be empty'
      },
      len: {
        args: [32, 255],
        msg: 'API key must be between 32 and 255 characters'
      }
    }
  },
  client_name: {
    type: DataTypes.STRING(255),
    allowNull: false,
    validate: {
      notEmpty: {
        msg: 'Client name cannot be empty'
      },
      len: {
        args: [1, 255],
        msg: 'Client name must be between 1 and 255 characters'
      }
    }
  },
  rate_limit: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 1000,
    validate: {
      isInt: {
        msg: 'Rate limit must be an integer'
      },
      min: {
        args: [1],
        msg: 'Rate limit must be at least 1'
      },
      max: {
        args: [1000000],
        msg: 'Rate limit cannot exceed 1,000,000'
      }
    }
  },
  created_at: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW
  }
}, {
  tableName: 'api_keys',
  timestamps: false,
  indexes: [
    {
      unique: true,
      fields: ['api_key']
    }
  ]
});

module.exports = ApiKey;