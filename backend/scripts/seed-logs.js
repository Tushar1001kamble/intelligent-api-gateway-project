const { sequelize } = require('../config/database');
const requestLogsSeeder = require('../seeders/004-request-logs');

async function seedLogs() {
  try {
    console.log('Starting request logs seeding...');
    
    // Test database connection first
    await sequelize.authenticate();
    console.log('Database connection established successfully.');
    
    // Run the request logs seeder
    await requestLogsSeeder.up(sequelize.getQueryInterface(), sequelize.constructor);
    console.log('✓ Request logs seeder completed successfully.');
    
  } catch (error) {
    console.error('Request logs seeding failed:', error);
    process.exit(1);
  } finally {
    await sequelize.close();
  }
}

// Run seeder
seedLogs();