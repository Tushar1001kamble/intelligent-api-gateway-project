const axios = require('axios');

/**
 * Health check script for production deployment
 */
async function healthCheck() {
  const baseUrl = process.env.API_BASE_URL || 'http://localhost:5000';
  const timeout = 10000; // 10 seconds
  
  try {
    console.log('Performing health check...');
    
    const response = await axios.get(`${baseUrl}/health`, {
      timeout,
      headers: {
        'User-Agent': 'Health-Check-Script/1.0'
      }
    });
    
    if (response.status === 200 && response.data.status === 'OK') {
      console.log('✅ Health check passed');
      console.log('Server status:', response.data);
      process.exit(0);
    } else {
      console.error('❌ Health check failed - Invalid response');
      console.error('Response:', response.data);
      process.exit(1);
    }
    
  } catch (error) {
    console.error('❌ Health check failed');
    
    if (error.code === 'ECONNREFUSED') {
      console.error('Server is not running or not accessible');
    } else if (error.code === 'ENOTFOUND') {
      console.error('Server hostname could not be resolved');
    } else if (error.code === 'ETIMEDOUT') {
      console.error('Health check request timed out');
    } else {
      console.error('Error:', error.message);
    }
    
    process.exit(1);
  }
}

// Run health check if called directly
if (require.main === module) {
  healthCheck();
}

module.exports = healthCheck;