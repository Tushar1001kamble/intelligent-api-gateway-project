const { Sequelize } = require('sequelize');

// Create test database connection using SQLite for validation
const testSequelize = new Sequelize({
  dialect: 'sqlite',
  storage: ':memory:',
  logging: false
});

async function validateModels() {
  try {
    console.log('=== Model Validation Started ===');
    
    // Import and initialize models
    const ApiKey = require('../models/ApiKey');
    const RequestLog = require('../models/RequestLog');
    const Alert = require('../models/Alert');
    const RateLimitRule = require('../models/RateLimitRule');
    const ServiceHealth = require('../models/ServiceHealth');

    // Override sequelize instance for validation
    ApiKey.sequelize = testSequelize;
    RequestLog.sequelize = testSequelize;
    Alert.sequelize = testSequelize;
    RateLimitRule.sequelize = testSequelize;
    ServiceHealth.sequelize = testSequelize;

    // Re-initialize models
    ApiKey.init(ApiKey.rawAttributes, { ...ApiKey.options, sequelize: testSequelize });
    RequestLog.init(RequestLog.rawAttributes, { ...RequestLog.options, sequelize: testSequelize });
    Alert.init(Alert.rawAttributes, { ...Alert.options, sequelize: testSequelize });
    RateLimitRule.init(RateLimitRule.rawAttributes, { ...RateLimitRule.options, sequelize: testSequelize });
    ServiceHealth.init(ServiceHealth.rawAttributes, { ...ServiceHealth.options, sequelize: testSequelize });

    // Set up associations
    ApiKey.hasMany(RequestLog, { foreignKey: 'api_key_id', as: 'requestLogs' });
    RequestLog.belongsTo(ApiKey, { foreignKey: 'api_key_id', as: 'apiKey' });

    // Sync database
    await testSequelize.sync({ force: true });
    console.log('✓ Database sync completed');

    // Test ApiKey model
    const apiKey = await ApiKey.create({
      api_key: 'test_key_12345678901234567890123456789012',
      client_name: 'Test Client',
      rate_limit: 1000
    });
    console.log('✓ ApiKey model validation passed');

    // Test RequestLog model
    const requestLog = await RequestLog.create({
      api_key_id: apiKey.id,
      method: 'GET',
      endpoint: '/api/test',
      status: 200,
      latency_ms: 45
    });
    console.log('✓ RequestLog model validation passed');

    // Test Alert model
    const alert = await Alert.create({
      type: 'error_rate',
      message: 'Test alert message'
    });
    console.log('✓ Alert model validation passed');

    // Test RateLimitRule model
    const rateLimitRule = await RateLimitRule.create({
      path: '/api/test/*',
      limit_per_second: 100,
      burst_capacity: 200,
      per_user: true,
      active: true
    });
    console.log('✓ RateLimitRule model validation passed');

    // Test ServiceHealth model
    const serviceHealth = await ServiceHealth.create({
      service_name: 'Test Service',
      status: 'up',
      uptime: 99.95,
      latency_avg: 45
    });
    console.log('✓ ServiceHealth model validation passed');

    // Test associations
    const apiKeyWithLogs = await ApiKey.findByPk(apiKey.id, {
      include: [{ model: RequestLog, as: 'requestLogs' }]
    });
    
    if (apiKeyWithLogs.requestLogs.length === 1) {
      console.log('✓ ApiKey -> RequestLog association validation passed');
    }

    const requestLogWithApiKey = await RequestLog.findByPk(requestLog.id, {
      include: [{ model: ApiKey, as: 'apiKey' }]
    });
    
    if (requestLogWithApiKey.apiKey.id === apiKey.id) {
      console.log('✓ RequestLog -> ApiKey association validation passed');
    }

    console.log('\n=== All Model Validations Passed Successfully ===');
    
  } catch (error) {
    console.error('Model validation failed:', error);
    process.exit(1);
  } finally {
    await testSequelize.close();
  }
}

// Run validation if this script is executed directly
if (require.main === module) {
  validateModels();
}

module.exports = { validateModels };