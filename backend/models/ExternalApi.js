const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const ExternalApi = sequelize.define('ExternalApi', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING(255),
    allowNull: false,
    validate: {
      notEmpty: true,
      len: [1, 255]
    }
  },
  base_url: {
    type: DataTypes.STRING(500),
    allowNull: false,
    validate: {
      notEmpty: true,
      isUrl: true
    }
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  auth_type: {
    type: DataTypes.ENUM('none', 'api_key', 'bearer_token', 'basic_auth'),
    allowNull: false,
    defaultValue: 'none'
  },
  auth_config: {
    type: DataTypes.TEXT, // JSON string
    allowNull: true,
    defaultValue: '{}'
  },
  headers: {
    type: DataTypes.TEXT, // JSON string
    allowNull: true,
    defaultValue: '{}'
  },
  timeout: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 10000,
    validate: {
      min: 1000,
      max: 60000
    }
  },
  rate_limit: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 60, // requests per minute
    validate: {
      min: 1,
      max: 10000
    }
  },
  status: {
    type: DataTypes.ENUM('active', 'inactive', 'error', 'unknown'),
    allowNull: false,
    defaultValue: 'unknown'
  },
  last_error: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  last_checked: {
    type: DataTypes.DATE,
    allowNull: true
  },
  created_at: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW
  },
  updated_at: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW
  }
}, {
  tableName: 'external_apis',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  indexes: [
    {
      fields: ['name']
    },
    {
      fields: ['status']
    },
    {
      fields: ['created_at']
    }
  ]
});

module.exports = ExternalApi;