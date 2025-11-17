const { sequelize } = require('../config/database');
const ServiceHealth = require('../models/ServiceHealth');
const Alert = require('../models/Alert');
const { generateAlert } = require('../services/alertService');

async function testServiceHealthAndAlerts() {
  try {
    console.log('🔧 Setting up test data for service health and alerts...');
    
    // Sync database
    await sequelize.sync({ force: false });
    
    // Create test service health records
    console.log('📊 Creating service health records...');
    
    const services = [
      {
        service_name: 'api-gateway',
        status: 'up',
        uptime: 99.5,
        latency_avg: 120,
        last_checked: new Date()
      },
      {
        service_name: 'database',
        status: 'warning',
        uptime: 95.2,
        latency_avg: 300,
        last_checked: new Date()
      },
      {
        service_name: 'external-api',
        status: 'down',
        uptime: 85.0,
        latency_avg: 1000,
        last_checked: new Date()
      },
      {
        service_name: 'cache-service',
        status: 'up',
        uptime: 98.8,
        latency_avg: 50,
        last_checked: new Date()
      }
    ];
    
    for (const service of services) {
      await ServiceHealth.upsert(service, {
        conflictFields: ['service_name']
      });
      console.log(`✅ Created/updated service: ${service.service_name} (${service.status})`);
    }
    
    // Generate test alerts
    console.log('🚨 Generating test alerts...');
    
    const testAlerts = [
      {
        type: 'error_rate',
        message: 'High error rate detected: 15% (75/500 requests in last 5 minutes)'
      },
      {
        type: 'latency_spike',
        message: 'Latency spike detected: 2000ms average (3x baseline of 667ms)'
      },
      {
        type: 'traffic_spike',
        message: 'Traffic spike detected: 500 RPM (5x baseline of 100 RPM)'
      },
      {
        type: 'service_down',
        message: 'Service \'external-api\' is down'
      }
    ];
    
    for (const alertData of testAlerts) {
      const alert = await generateAlert(alertData.type, alertData.message);
      if (alert) {
        console.log(`✅ Generated alert: ${alertData.type} - ${alertData.message}`);
      } else {
        console.log(`⏭️  Skipped alert (cooldown): ${alertData.type}`);
      }
    }
    
    // Display summary
    console.log('\n📈 Summary:');
    
    const serviceCount = await ServiceHealth.count();
    const alertCount = await Alert.count();
    const unresolvedAlerts = await Alert.count({ where: { resolved: false } });
    
    console.log(`- Services monitored: ${serviceCount}`);
    console.log(`- Total alerts: ${alertCount}`);
    console.log(`- Unresolved alerts: ${unresolvedAlerts}`);
    
    // Show service status breakdown
    const statusCounts = await ServiceHealth.findAll({
      attributes: [
        'status',
        [ServiceHealth.sequelize.fn('COUNT', ServiceHealth.sequelize.col('id')), 'count']
      ],
      group: ['status'],
      raw: true
    });
    
    console.log('\n🏥 Service Status:');
    statusCounts.forEach(status => {
      console.log(`- ${status.status}: ${status.count} services`);
    });
    
    // Show alert type breakdown
    const alertTypes = await Alert.findAll({
      attributes: [
        'type',
        [Alert.sequelize.fn('COUNT', Alert.sequelize.col('id')), 'count']
      ],
      where: { resolved: false },
      group: ['type'],
      raw: true
    });
    
    console.log('\n🚨 Unresolved Alerts by Type:');
    alertTypes.forEach(alert => {
      console.log(`- ${alert.type}: ${alert.count} alerts`);
    });
    
    console.log('\n✅ Test data setup complete!');
    console.log('\n🌐 You can now test the endpoints:');
    console.log('- GET /api/service-health');
    console.log('- GET /api/service-health/api-gateway');
    console.log('- GET /api/alerts');
    console.log('- GET /api/alerts/recent');
    
  } catch (error) {
    console.error('❌ Error setting up test data:', error);
  } finally {
    await sequelize.close();
  }
}

// Run the test setup
testServiceHealthAndAlerts();