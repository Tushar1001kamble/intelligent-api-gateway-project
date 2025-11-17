const fs = require('fs');
const path = require('path');
const { sequelize, testConnection } = require('../config/database');

async function runMigrations() {
  try {
    console.log('Starting database migrations...');
    
    // Get all migration files
    const migrationsDir = path.join(__dirname, '../migrations');
    const migrationFiles = fs.readdirSync(migrationsDir)
      .filter(file => file.endsWith('.js'))
      .sort();
    
    console.log(`Found ${migrationFiles.length} migration files.`);
    
    // Run each migration
    for (const file of migrationFiles) {
      console.log(`Running migration: ${file}`);
      const migration = require(path.join(migrationsDir, file));
      
      try {
        await migration.up(sequelize.getQueryInterface(), sequelize.constructor);
        console.log(`✓ Migration ${file} completed successfully.`);
      } catch (error) {
        console.error(`✗ Migration ${file} failed:`, error.message);
        throw error;
      }
    }
    
    console.log('All migrations completed successfully!');
    
  } catch (error) {
    console.error('Migration failed:', error);
    throw error;
  }
}

async function runSeeders() {
  try {
    console.log('Starting database seeding...');
    
    // Get all seeder files
    const seedersDir = path.join(__dirname, '../seeders');
    const seederFiles = fs.readdirSync(seedersDir)
      .filter(file => file.endsWith('.js'))
      .sort();
    
    console.log(`Found ${seederFiles.length} seeder files.`);
    
    // Run each seeder
    for (const file of seederFiles) {
      console.log(`Running seeder: ${file}`);
      const seeder = require(path.join(seedersDir, file));
      
      try {
        await seeder.up(sequelize.getQueryInterface(), sequelize.constructor);
        console.log(`✓ Seeder ${file} completed successfully.`);
      } catch (error) {
        console.error(`✗ Seeder ${file} failed:`, error.message);
        throw error;
      }
    }
    
    console.log('All seeders completed successfully!');
    
  } catch (error) {
    console.error('Seeding failed:', error);
    throw error;
  }
}

async function setupDatabase() {
  try {
    console.log('=== Database Setup Started ===');
    
    // Test connection first
    console.log('Testing database connection...');
    const connected = await testConnection();
    if (!connected) {
      throw new Error('Failed to connect to database');
    }
    
    // Run migrations
    console.log('\n=== Running Migrations ===');
    await runMigrations();
    
    // Run seeders
    console.log('\n=== Running Seeders ===');
    await runSeeders();
    
    console.log('\n=== Database Setup Completed Successfully ===');
    
  } catch (error) {
    console.error('Database setup failed:', error);
    process.exit(1);
  } finally {
    await sequelize.close();
  }
}

// Run setup if this script is executed directly
if (require.main === module) {
  setupDatabase();
}

module.exports = { setupDatabase };