const { sequelize } = require('../config/database');
const ApiKey = require('./ApiKey');
const RequestLog = require('./RequestLog');
const Alert = require('./Alert');
const RateLimitRule = require('./RateLimitRule');
const ServiceHealth = require('./ServiceHealth');
const ExternalApi = require('./ExternalApi');
const ExternalApiLog = require('./ExternalApiLog');

// Define associations
ApiKey.hasMany(RequestLog, {
  foreignKey: 'api_key_id',
  as: 'requestLogs'
});

RequestLog.belongsTo(ApiKey, {
  foreignKey: 'api_key_id',
  as: 'apiKey'
});

// External API associations
ExternalApi.hasMany(ExternalApiLog, {
  foreignKey: 'external_api_id',
  as: 'logs'
});

ExternalApiLog.belongsTo(ExternalApi, {
  foreignKey: 'external_api_id',
  as: 'externalApi'
});

// Export all models and sequelize instance
module.exports = {
  sequelize,
  ApiKey,
  RequestLog,
  Alert,
  RateLimitRule,
  ServiceHealth,
  ExternalApi,
  ExternalApiLog
};