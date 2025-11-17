#!/usr/bin/env node

/**
 * Production Setup Script
 * Clears sample data and prepares system for production use
 */

const { sequelize } = require('../config/database');

async function productionSetup() {
  try {
    console.log('🚀 Production Setup Starting...');
    
    // Test connection
    await sequelize.authenticate();
    console.log('✅ Database connection established');
    
    // Clear sample data
    console.log('🧹 Clearing sample data...');
    
    // Clear sample API keys (keep structure)
    await sequelize.query('DELETE FROM api_keys WHERE client_name LIKE "%Demo%"');
    console.log('   - Cleared sample API keys');
    
    // Clear all request logs (they're linked to API keys via api_key_id)
    await sequelize.query('DELETE FROM request_logs');
    console.log('   - Cleared sample request logs');
    
    // Clear sample external APIs
    await sequelize.query('DELETE FROM external_apis WHERE name IN ("JSONPlaceholder API", "GitHub API", "OpenWeatherMap API")');
    console.log('   - Cleared sample external APIs');
    
    // Clear external API logs
    await sequelize.query('DELETE FROM external_api_logs');
    console.log('   - Cleared external API logs');
    
    // Clear rate limits
    await sequelize.query('DELETE FROM rate_limits');
    console.log('   - Cleared rate limit data');
    
    // Reset auto-increment counters for clean IDs
    await sequelize.query('ALTER TABLE api_keys AUTO_INCREMENT = 1');
    await sequelize.query('ALTER TABLE request_logs AUTO_INCREMENT = 1');
    await sequelize.query('ALTER TABLE external_apis AUTO_INCREMENT = 1');
    await sequelize.query('ALTER TABLE external_api_logs AUTO_INCREMENT = 1');
    await sequelize.query('ALTER TABLE rate_limits AUTO_INCREMENT = 1');
    console.log('   - Reset ID counters');
    
    console.log('✅ Production setup completed successfully!');
    console.log('');
    console.log('🎯 System is now ready for production:');
    console.log('   - All sample data removed');
    console.log('   - Clean database with proper structure');
    console.log('   - Ready for real API monitoring');
    console.log('   - ID counters reset for clean start');
    console.log('');
    console.log('📝 Next steps:');
    console.log('   1. Add your real external APIs');
    console.log('   2. Generate production API keys');
    console.log('   3. Configure monitoring alerts');
    console.log('   4. Set up proper authentication');
    console.log('');
    
  } catch (error) {
    console.error('❌ Production setup failed:', error.message);
    throw error;
  } finally {
    await sequelize.close();
  }
}

// Run setup if this script is executed directly
if (require.main === module) {
  productionSetup().catch(error => {
    console.error('Production setup failed:', error);
    process.exit(1);
  });
}

module.exports = { productionSetup };