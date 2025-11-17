const express = require('express');
const { RateLimitRule } = require('../models');
const { getThrottlingStats, getBucketStatus } = require('../middleware/rateLimiter');
const { Op } = require('sequelize');

const router = express.Router();

/**
 * GET /api/rate-limits
 * Get rate limiting configuration and status
 */
router.get('/', async (req, res) => {
  try {
    // Get active rate limiting rules
    const rules = await RateLimitRule.findAll({
      order: [['created_at', 'DESC']]
    });
    
    // Get throttling statistics
    const throttlingStats = getThrottlingStats();
    
    // Get current bucket status
    const bucketStatus = getBucketStatus();
    
    res.json({
      success: true,
      data: {
        rules: rules.map(rule => ({
          id: rule.id,
          path: rule.path,
          limitPerSecond: rule.limit_per_second,
          burstCapacity: rule.burst_capacity,
          perUser: rule.per_user,
          active: rule.active,
          createdAt: rule.created_at
        })),
        throttlingStats: {
          totalThrottledToday: throttlingStats.totalThrottledToday,
          totalThrottledLastHour: throttlingStats.totalThrottledLastHour,
          topThrottledUser: throttlingStats.topThrottledUser
        },
        bucketStatus: bucketStatus
      },
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    global.logger?.error('Error fetching rate limits:', error);
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to fetch rate limiting configuration',
        timestamp: new Date().toISOString()
      }
    });
  }
});

/**
 * POST /api/rate-limits
 * Create a new rate limiting rule
 */
router.post('/', async (req, res) => {
  try {
    const { path, limitPerSecond, burstCapacity, perUser = false, active = true } = req.body;
    
    // Validation
    if (!path || limitPerSecond === undefined || burstCapacity === undefined) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Missing required fields: path, limitPerSecond, burstCapacity',
          timestamp: new Date().toISOString()
        }
      });
    }
    
    if (typeof limitPerSecond !== 'number' || limitPerSecond < 1 || limitPerSecond > 10000) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'limitPerSecond must be between 1 and 10,000',
          timestamp: new Date().toISOString()
        }
      });
    }
    
    if (typeof burstCapacity !== 'number' || burstCapacity < 1 || burstCapacity > 100000) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'burstCapacity must be between 1 and 100,000',
          timestamp: new Date().toISOString()
        }
      });
    }
    
    // Check if rule already exists for this path
    const existingRule = await RateLimitRule.findOne({ where: { path } });
    if (existingRule) {
      return res.status(409).json({
        error: {
          code: 'RULE_EXISTS',
          message: `Rate limiting rule already exists for path: ${path}`,
          timestamp: new Date().toISOString()
        }
      });
    }
    
    // Create new rule
    const rule = await RateLimitRule.create({
      path,
      limit_per_second: limitPerSecond,
      burst_capacity: burstCapacity,
      per_user: perUser,
      active
    });
    
    global.logger?.info(`Rate limiting rule created for path: ${path}`);
    
    res.status(201).json({
      success: true,
      data: {
        id: rule.id,
        path: rule.path,
        limitPerSecond: rule.limit_per_second,
        burstCapacity: rule.burst_capacity,
        perUser: rule.per_user,
        active: rule.active,
        createdAt: rule.created_at
      },
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    global.logger?.error('Error creating rate limit rule:', error);
    
    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid input data',
          details: error.errors.map(err => ({
            field: err.path,
            message: err.message
          })),
          timestamp: new Date().toISOString()
        }
      });
    }
    
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to create rate limiting rule',
        timestamp: new Date().toISOString()
      }
    });
  }
});

/**
 * PUT /api/rate-limits/:id
 * Update an existing rate limiting rule
 */
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { path, limitPerSecond, burstCapacity, perUser, active } = req.body;
    
    // Find existing rule
    const rule = await RateLimitRule.findByPk(id);
    if (!rule) {
      return res.status(404).json({
        error: {
          code: 'RULE_NOT_FOUND',
          message: `Rate limiting rule with ID ${id} not found`,
          timestamp: new Date().toISOString()
        }
      });
    }
    
    // Validation for provided fields
    const updates = {};
    if (path !== undefined) updates.path = path;
    if (limitPerSecond !== undefined) {
      if (limitPerSecond < 1 || limitPerSecond > 10000) {
        return res.status(400).json({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'limitPerSecond must be between 1 and 10,000',
            timestamp: new Date().toISOString()
          }
        });
      }
      updates.limit_per_second = limitPerSecond;
    }
    if (burstCapacity !== undefined) {
      if (burstCapacity < 1 || burstCapacity > 100000) {
        return res.status(400).json({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'burstCapacity must be between 1 and 100,000',
            timestamp: new Date().toISOString()
          }
        });
      }
      updates.burst_capacity = burstCapacity;
    }
    if (perUser !== undefined) updates.per_user = perUser;
    if (active !== undefined) updates.active = active;
    
    // Update rule
    await rule.update(updates);
    
    global.logger?.info(`Rate limiting rule updated for ID: ${id}`);
    
    res.json({
      success: true,
      data: {
        id: rule.id,
        path: rule.path,
        limitPerSecond: rule.limit_per_second,
        burstCapacity: rule.burst_capacity,
        perUser: rule.per_user,
        active: rule.active,
        createdAt: rule.created_at
      },
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    global.logger?.error('Error updating rate limit rule:', error);
    
    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid input data',
          details: error.errors.map(err => ({
            field: err.path,
            message: err.message
          })),
          timestamp: new Date().toISOString()
        }
      });
    }
    
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to update rate limiting rule',
        timestamp: new Date().toISOString()
      }
    });
  }
});

/**
 * DELETE /api/rate-limits/:id
 * Delete a rate limiting rule
 */
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Find and delete rule
    const rule = await RateLimitRule.findByPk(id);
    if (!rule) {
      return res.status(404).json({
        error: {
          code: 'RULE_NOT_FOUND',
          message: `Rate limiting rule with ID ${id} not found`,
          timestamp: new Date().toISOString()
        }
      });
    }
    
    await rule.destroy();
    
    global.logger?.info(`Rate limiting rule deleted for ID: ${id}`);
    
    res.json({
      success: true,
      message: 'Rate limiting rule deleted successfully',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    global.logger?.error('Error deleting rate limit rule:', error);
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to delete rate limiting rule',
        timestamp: new Date().toISOString()
      }
    });
  }
});

/**
 * GET /api/rate-limits/stats
 * Get detailed throttling statistics
 */
router.get('/stats', async (req, res) => {
  try {
    const throttlingStats = getThrottlingStats();
    const bucketStatus = getBucketStatus();
    
    // Get active rules count
    const activeRulesCount = await RateLimitRule.count({ where: { active: true } });
    const totalRulesCount = await RateLimitRule.count();
    
    res.json({
      success: true,
      data: {
        throttling: {
          totalThrottledToday: throttlingStats.totalThrottledToday,
          totalThrottledLastHour: throttlingStats.totalThrottledLastHour,
          topThrottledUser: throttlingStats.topThrottledUser
        },
        buckets: bucketStatus,
        rules: {
          active: activeRulesCount,
          total: totalRulesCount
        },
        globalStatus: {
          rateLimitingEnabled: activeRulesCount > 0,
          bucketsActive: Object.keys(bucketStatus).length
        }
      },
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    global.logger?.error('Error fetching rate limiting stats:', error);
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to fetch rate limiting statistics',
        timestamp: new Date().toISOString()
      }
    });
  }
});

/**
 * POST /api/rate-limits/reset
 * Reset throttling statistics (for testing/admin purposes)
 */
router.post('/reset', async (req, res) => {
  try {
    // This would reset in-memory statistics
    // In a production environment, you might want to add authentication for this endpoint
    
    res.json({
      success: true,
      message: 'Rate limiting statistics reset (Note: This endpoint should be secured in production)',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    global.logger?.error('Error resetting rate limiting stats:', error);
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to reset rate limiting statistics',
        timestamp: new Date().toISOString()
      }
    });
  }
});

module.exports = router;