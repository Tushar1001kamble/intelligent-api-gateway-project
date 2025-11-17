const fs = require('fs');
const path = require('path');

/**
 * Setup script to create necessary directories and files
 */
function setup() {
  console.log('Setting up backend environment...');

  // Create logs directory
  const logsDir = path.join(__dirname, '..', 'logs');
  if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir, { recursive: true });
    console.log('Created logs directory');
  }

  // Create .env file if it doesn't exist
  const envFile = path.join(__dirname, '..', '.env');
  const envExampleFile = path.join(__dirname, '..', '.env.example');
  
  if (!fs.existsSync(envFile) && fs.existsSync(envExampleFile)) {
    fs.copyFileSync(envExampleFile, envFile);
    console.log('Created .env file from .env.example');
    console.log('Please update the .env file with your database credentials');
  }

  console.log('Backend setup completed!');
}

// Run setup if called directly
if (require.main === module) {
  setup();
}

module.exports = setup;