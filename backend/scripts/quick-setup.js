#!/usr/bin/env node

/**
 * Quick Database Setup Script
 * Creates essential tables if they don't exist
 */

const { sequelize } = require('../config/database');

async function quickSetup() {
  try {
    console.log('🔧 Quick Database Setup Starting...');
    
    // Test connection
    await sequelize.authenticate();
    console.log('✅ Database connection established');
    
    // Create essential tables
    console.log('📊 Creating essential tables...');
    
    // Create API Keys table
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS api_keys (
        id INT AUTO_INCREMENT PRIMARY KEY,
        client_name VARCHAR(255) NOT NULL,
        api_key VARCHAR(255) UNIQUE NOT NULL,
        rate_limit INT DEFAULT 1000,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    
    // Create Request Logs table
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS request_logs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        method VARCHAR(10) NOT NULL,
        endpoint VARCHAR(500) NOT NULL,
        status INT NOT NULL,
        latency_ms INT NOT NULL,
        client_name VARCHAR(255),
        api_key VARCHAR(255),
        request_body TEXT,
        response_body TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_timestamp (timestamp),
        INDEX idx_endpoint (endpoint(100)),
        INDEX idx_status (status),
        INDEX idx_client (client_name)
      )
    `);
    
    // Create Rate Limits table
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS rate_limits (
        id INT AUTO_INCREMENT PRIMARY KEY,
        api_key VARCHAR(255) NOT NULL,
        endpoint VARCHAR(500),
        requests_count INT DEFAULT 0,
        window_start TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_api_key (api_key),
        INDEX idx_window (window_start)
      )
    `);
    
    // Create External APIs table
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS external_apis (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        base_url VARCHAR(500) NOT NULL,
        description TEXT,
        auth_type ENUM('none', 'api_key', 'bearer_token', 'basic_auth') DEFAULT 'none',
        auth_config TEXT,
        headers TEXT,
        timeout INT DEFAULT 10000,
        rate_limit INT DEFAULT 60,
        status ENUM('active', 'inactive', 'error', 'unknown') DEFAULT 'unknown',
        last_error TEXT,
        last_checked TIMESTAMP NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_name (name),
        INDEX idx_status (status),
        INDEX idx_created (created_at)
      )
    `);
    
    // Create External API Logs table
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS external_api_logs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        external_api_id INT NOT NULL,
        method VARCHAR(10) DEFAULT 'GET',
        endpoint VARCHAR(500) NOT NULL,
        status_code INT,
        response_time INT DEFAULT 0,
        success BOOLEAN DEFAULT FALSE,
        error_message TEXT,
        request_headers TEXT,
        response_headers TEXT,
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (external_api_id) REFERENCES external_apis(id) ON DELETE CASCADE,
        INDEX idx_external_api (external_api_id),
        INDEX idx_timestamp (timestamp),
        INDEX idx_success (success),
        INDEX idx_status_code (status_code)
      )
    `);
    
    // Insert sample API key if none exist
    const [apiKeys] = await sequelize.query('SELECT COUNT(*) as count FROM api_keys');
    if (apiKeys[0].count === 0) {
      console.log('📝 Creating sample API key...');
      await sequelize.query(`
        INSERT INTO api_keys (client_name, api_key, rate_limit) 
        VALUES ('Demo Client', 'demo-api-key-12345', 1000)
      `);
    }
    
    // Insert sample request logs if none exist
    const [logs] = await sequelize.query('SELECT COUNT(*) as count FROM request_logs');
    if (logs[0].count === 0) {
      console.log('📝 Creating sample request logs...');
      const sampleLogs = [
        {
          method: 'GET',
          endpoint: '/api/users',
          status: 200,
          latency_ms: 45,
          client_name: 'Demo Client'
        },
        {
          method: 'POST',
          endpoint: '/api/users',
          status: 201,
          latency_ms: 120,
          client_name: 'Demo Client'
        },
        {
          method: 'GET',
          endpoint: '/api/products',
          status: 200,
          latency_ms: 67,
          client_name: 'Demo Client'
        },
        {
          method: 'DELETE',
          endpoint: '/api/users/123',
          status: 404,
          latency_ms: 23,
          client_name: 'Demo Client'
        }
      ];
      
      for (const log of sampleLogs) {
        await sequelize.query(`
          INSERT INTO request_logs (method, endpoint, status, latency_ms, client_name, api_key) 
          VALUES (?, ?, ?, ?, ?, 'demo-api-key-12345')
        `, {
          replacements: [log.method, log.endpoint, log.status, log.latency_ms, log.client_name]
        });
      }
    }
    
    // Insert sample external APIs if none exist
    const [externalApis] = await sequelize.query('SELECT COUNT(*) as count FROM external_apis');
    if (externalApis[0].count === 0) {
      console.log('📝 Creating sample external APIs...');
      const sampleApis = [
        {
          name: 'JSONPlaceholder API',
          base_url: 'https://jsonplaceholder.typicode.com',
          description: 'Free fake API for testing and prototyping',
          auth_type: 'none',
          timeout: 5000,
          rate_limit: 100
        },
        {
          name: 'GitHub API',
          base_url: 'https://api.github.com',
          description: 'GitHub REST API v3',
          auth_type: 'bearer_token',
          timeout: 10000,
          rate_limit: 60
        },
        {
          name: 'OpenWeatherMap API',
          base_url: 'https://api.openweathermap.org/data/2.5',
          description: 'Weather data API',
          auth_type: 'api_key',
          timeout: 8000,
          rate_limit: 1000
        }
      ];
      
      for (const api of sampleApis) {
        await sequelize.query(`
          INSERT INTO external_apis (name, base_url, description, auth_type, timeout, rate_limit, status, created_at, updated_at) 
          VALUES (?, ?, ?, ?, ?, ?, 'unknown', NOW(), NOW())
        `, {
          replacements: [api.name, api.base_url, api.description, api.auth_type, api.timeout, api.rate_limit]
        });
      }
    }

    console.log('✅ Quick setup completed successfully!');
    console.log('');
    console.log('📊 Database is ready with:');
    console.log('   - API Keys table');
    console.log('   - Request Logs table');
    console.log('   - Rate Limits table');
    console.log('   - External APIs table');
    console.log('   - External API Logs table');
    console.log('   - Sample data for testing');
    console.log('');
    
  } catch (error) {
    console.error('❌ Quick setup failed:', error.message);
    throw error;
  } finally {
    await sequelize.close();
  }
}

// Run if called directly
if (require.main === module) {
  quickSetup().catch(error => {
    console.error('Setup failed:', error);
    process.exit(1);
  });
}

module.exports = { quickSetup };