const { sequelize } = require('../config/database');
const { QueryInterface } = require('sequelize');

/**
 * Database optimization script
 * Adds composite indexes and optimizes existing queries
 */
async function optimizeDatabase() {
  const queryInterface = sequelize.getQueryInterface();
  
  try {
    console.log('Starting database optimization...');
    
    // Add composite indexes for better query performance
    
    // RequestLog optimizations - most queried table
    await queryInterface.addIndex('request_logs', {
      fields: ['timestamp', 'status'],
      name: 'idx_request_logs_timestamp_status'
    }).catch(() => console.log('Index idx_request_logs_timestamp_status already exists'));
    
    await queryInterface.addIndex('request_logs', {
      fields: ['endpoint', 'timestamp'],
      name: 'idx_request_logs_endpoint_timestamp'
    }).catch(() => console.log('Index idx_request_logs_endpoint_timestamp already exists'));
    
    await queryInterface.addIndex('request_logs', {
      fields: ['api_key_id', 'timestamp'],
      name: 'idx_request_logs_api_key_timestamp'
    }).catch(() => console.log('Index idx_request_logs_api_key_timestamp already exists'));
    
    await queryInterface.addIndex('request_logs', {
      fields: ['status', 'timestamp'],
      name: 'idx_request_logs_status_timestamp'
    }).catch(() => console.log('Index idx_request_logs_status_timestamp already exists'));
    
    // Alert optimizations
    await queryInterface.addIndex('alerts', {
      fields: ['resolved', 'created_at'],
      name: 'idx_alerts_resolved_created'
    }).catch(() => console.log('Index idx_alerts_resolved_created already exists'));
    
    await queryInterface.addIndex('alerts', {
      fields: ['type', 'created_at'],
      name: 'idx_alerts_type_created'
    }).catch(() => console.log('Index idx_alerts_type_created already exists'));
    
    // RateLimitRule optimizations
    await queryInterface.addIndex('rate_limit_rules', {
      fields: ['active', 'path'],
      name: 'idx_rate_limit_rules_active_path'
    }).catch(() => console.log('Index idx_rate_limit_rules_active_path already exists'));
    
    // ServiceHealth optimizations
    await queryInterface.addIndex('service_health', {
      fields: ['status', 'last_checked'],
      name: 'idx_service_health_status_checked'
    }).catch(() => console.log('Index idx_service_health_status_checked already exists'));
    
    // Add partial indexes for better performance on filtered queries
    
    // Index for active alerts only
    await queryInterface.addIndex('alerts', {
      fields: ['created_at'],
      name: 'idx_alerts_active_created',
      where: {
        resolved: false
      }
    }).catch(() => console.log('Partial index idx_alerts_active_created already exists'));
    
    // Index for recent request logs (last 24 hours optimization)
    await queryInterface.addIndex('request_logs', {
      fields: ['timestamp', 'endpoint'],
      name: 'idx_request_logs_recent',
      where: sequelize.literal("timestamp >= DATE_SUB(NOW(), INTERVAL 24 HOUR)")
    }).catch(() => console.log('Partial index idx_request_logs_recent already exists'));
    
    console.log('Database optimization completed successfully');
    
    // Analyze table statistics for query optimizer
    console.log('Analyzing table statistics...');
    await sequelize.query('ANALYZE TABLE api_keys, request_logs, alerts, rate_limit_rules, service_health');
    
    console.log('Table analysis completed');
    
  } catch (error) {
    console.error('Database optimization failed:', error);
    throw error;
  }
}

/**
 * Get database performance statistics
 */
async function getDatabaseStats() {
  try {
    console.log('Gathering database performance statistics...');
    
    // Table sizes
    const [tableSizes] = await sequelize.query(`
      SELECT 
        table_name,
        ROUND(((data_length + index_length) / 1024 / 1024), 2) AS 'size_mb',
        table_rows
      FROM information_schema.tables 
      WHERE table_schema = DATABASE()
      ORDER BY (data_length + index_length) DESC
    `);
    
    console.log('Table sizes:', tableSizes);
    
    // Index usage statistics
    const [indexStats] = await sequelize.query(`
      SELECT 
        table_name,
        index_name,
        cardinality,
        nullable
      FROM information_schema.statistics 
      WHERE table_schema = DATABASE()
      ORDER BY table_name, seq_in_index
    `);
    
    console.log('Index statistics:', indexStats);
    
    // Query performance insights
    const [slowQueries] = await sequelize.query(`
      SELECT 
        query_time,
        lock_time,
        rows_sent,
        rows_examined,
        sql_text
      FROM mysql.slow_log 
      WHERE start_time >= DATE_SUB(NOW(), INTERVAL 1 HOUR)
      ORDER BY query_time DESC 
      LIMIT 10
    `).catch(() => {
      console.log('Slow query log not available or not enabled');
      return [[]];
    });
    
    if (slowQueries.length > 0) {
      console.log('Recent slow queries:', slowQueries);
    }
    
  } catch (error) {
    console.error('Failed to gather database statistics:', error);
  }
}

// Run optimization if called directly
if (require.main === module) {
  optimizeDatabase()
    .then(() => getDatabaseStats())
    .then(() => {
      console.log('Database optimization and analysis completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Database optimization failed:', error);
      process.exit(1);
    });
}

module.exports = {
  optimizeDatabase,
  getDatabaseStats
};