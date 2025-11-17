const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const ExternalApiLog = sequelize.define('ExternalApiLog', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  external_api_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'external_apis',
      key: 'id'
    },
    onDelete: 'CASCADE'
  },
  method: {
    type: DataTypes.STRING(10),
    allowNull: false,
    defaultValue: 'GET'
  },
  endpoint: {
    type: DataTypes.STRING(500),
    allowNull: false
  },
  status_code: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  response_time: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0
  },
  success: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false
  },
  error_message: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  request_headers: {
    type: DataTypes.TEXT, // JSON string
    allowNull: true
  },
  response_headers: {
    type: DataTypes.TEXT, // JSON string
    allowNull: true
  },
  timestamp: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW
  },
  created_at: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW
  }
}, {
  tableName: 'external_api_logs',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false,
  indexes: [
    {
      fields: ['external_api_id']
    },
    {
      fields: ['timestamp']
    },
    {
      fields: ['success']
    },
    {
      fields: ['status_code']
    }
  ]
});

module.exports = ExternalApiLog;