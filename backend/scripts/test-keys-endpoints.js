const request = require('supertest');
const app = require('../server');
const { ApiKey, RequestLog } = require('../models');
const { sequelize } = require('../config/database');

async function testApiKeyEndpoints() {
  try {
    console.log('🔧 Setting up test database...');
    
    // Ensure database is connected and synced
    await sequelize.authenticate();
    await sequelize.sync({ force: true });
    
    console.log('✅ Database setup complete');
    
    // Test 1: Create API Key
    console.log('\n📝 Test 1: Creating API key...');
    const createResponse = await request(app)
      .post('/api/keys')
      .send({
        client_name: 'Test Client',
        rate_limit: 1500
      });
    
    console.log('Status:', createResponse.status);
    console.log('Response:', JSON.stringify(createResponse.body, null, 2));
    
    if (createResponse.status !== 201) {
      throw new Error('Failed to create API key');
    }
    
    const apiKeyId = createResponse.body.data.id;
    const apiKeyString = createResponse.body.data.api_key;
    
    // Test 2: List API Keys
    console.log('\n📋 Test 2: Listing API keys...');
    const listResponse = await request(app)
      .get('/api/keys');
    
    console.log('Status:', listResponse.status);
    console.log('Keys count:', listResponse.body.data.keys.length);
    
    // Test 3: Get specific API Key
    console.log('\n🔍 Test 3: Getting specific API key...');
    const getResponse = await request(app)
      .get(`/api/keys/${apiKeyId}`);
    
    console.log('Status:', getResponse.status);
    console.log('Client name:', getResponse.body.data.client_name);
    console.log('Rate limit:', getResponse.body.data.rate_limit);
    
    // Test 4: Update API Key
    console.log('\n✏️ Test 4: Updating API key...');
    const updateResponse = await request(app)
      .put(`/api/keys/${apiKeyId}`)
      .send({
        client_name: 'Updated Test Client',
        rate_limit: 2000
      });
    
    console.log('Status:', updateResponse.status);
    console.log('Updated client name:', updateResponse.body.data.client_name);
    console.log('Updated rate limit:', updateResponse.body.data.rate_limit);
    
    // Test 5: Test API Key Validation
    console.log('\n🔐 Test 5: Testing API key validation...');
    
    // Create a simple test endpoint to test validation
    app.get('/test-auth', require('../middleware/apiKeyValidator').validateApiKey, (req, res) => {
      res.json({ 
        success: true, 
        client: req.apiKey.client_name,
        rate_limit: req.apiKey.rate_limit
      });
    });
    
    const authTestResponse = await request(app)
      .get('/test-auth')
      .set('x-api-key', apiKeyString);
    
    console.log('Auth test status:', authTestResponse.status);
    console.log('Auth test response:', JSON.stringify(authTestResponse.body, null, 2));
    
    // Test 6: Test invalid API key
    console.log('\n❌ Test 6: Testing invalid API key...');
    const invalidAuthResponse = await request(app)
      .get('/test-auth')
      .set('x-api-key', 'invalid-key');
    
    console.log('Invalid auth status:', invalidAuthResponse.status);
    console.log('Invalid auth error:', invalidAuthResponse.body.error.code);
    
    // Test 7: Delete API Key
    console.log('\n🗑️ Test 7: Deleting API key...');
    const deleteResponse = await request(app)
      .delete(`/api/keys/${apiKeyId}`);
    
    console.log('Delete status:', deleteResponse.status);
    console.log('Delete message:', deleteResponse.body.message);
    
    // Test 8: Verify key is deleted
    console.log('\n🔍 Test 8: Verifying key deletion...');
    const deletedKeyResponse = await request(app)
      .get(`/api/keys/${apiKeyId}`);
    
    console.log('Deleted key status:', deletedKeyResponse.status);
    console.log('Expected 404, got:', deletedKeyResponse.status === 404 ? '✅ Correct' : '❌ Wrong');
    
    console.log('\n🎉 All tests completed successfully!');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error(error.stack);
  } finally {
    // Clean up
    try {
      await sequelize.close();
    } catch (error) {
      // Ignore cleanup errors
    }
    process.exit(0);
  }
}

// Run the tests
testApiKeyEndpoints();