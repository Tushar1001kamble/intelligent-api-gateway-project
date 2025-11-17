const fs = require('fs');
const path = require('path');
const { sequelize } = require('../config/database');

async function runSeeders() {
  try {
    console.log('Starting database seeding...');
    
    // Test database connection first
    await sequelize.authenticate();
    console.log('Database connection established successfully.');
    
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
    process.exit(1);
  } finally {
    await sequelize.close();
  }
}

// Run seeders if this script is executed directly
if (require.main === module) {
  runSeeders();
}

module.exports = { runSeeders };