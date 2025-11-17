const { RateLimitRule, ApiKey } = require('../models');
const { extractApiKeyForRateLimit } = require('./apiKeyValidator');

// In-memory token buckets for rate limiting
// Structure: { key: { tokens: number, lastRefill: timestamp, rule: RateLimitRule } }
const tokenBuckets = new Map();
const globalBucket = { tokens: 0, lastRefill: Date.now(), rule: null };

// Throttling statistics
const throttlingStats = {
  totalThrottledToday: 0,
  totalThrottledLastHour: 0,
  topThrottledUser: null,
  throttledRequests: [],
  lastReset: Date.now()
};

/**
 * Token bucket algorithm implementation
 * @param {Object} bucket - Token bucket object
 * @param {Object} rule - Rate limiting rule
 * @returns {Object} Updated bucket
 */
function refillBucket(bucket, rule) {
  const now = Date.now();
  const timePassed = (now - bucket.lastRefill) / 1000; // Convert to seconds
  
  // Calculate tokens to add based on refill rate
  const tokensToAdd = Math.floor(timePassed * rule.limit_per_second);
  
  if (tokensToAdd > 0) {
    bucket.tokens = Math.min(rule.burst_capacity, bucket.tokens + tokensToAdd);
    bucket.lastRefill = now;
  }
  
  return bucket;
}

/**
 * Get or create token bucket for a key
 * @param {string} key - Bucket key (api_key or 'global')
 * @param {Object} rule - Rate limiting rule
 * @returns {Object} Token bucket
 */
function getBucket(key, rule) {
  if (key === 'global') {
    if (!globalBucket.rule) {
      globalBucket.rule = rule;
      globalBucket.tokens = rule.burst_capacity;
    }
    return refillBucket(globalBucket, rule);
  }
  
  if (!tokenBuckets.has(key)) {
    tokenBuckets.set(key, {
      tokens: rule.burst_capacity,
      lastRefill: Date.now(),
      rule: rule
    });
  }
  
  const bucket = tokenBuckets.get(key);
  return refillBucket(bucket, rule);
}

/**
 * Record throttling event for statistics
 * @param {string} apiKey - API key that was throttled
 * @param {string} path - Request path
 */
function recordThrottling(apiKey, path) {
  const now = Date.now();
  const oneHourAgo = now - (60 * 60 * 1000);
  const oneDayAgo = now - (24 * 60 * 60 * 1000);
  
  // Reset daily counter if needed
  if (now - throttlingStats.lastReset > (24 * 60 * 60 * 1000)) {
    throttlingStats.totalThrottledToday = 0;
    throttlingStats.lastReset = now;
  }
  
  // Update counters
  throttlingStats.totalThrottledToday++;
  
  // Add to throttled requests array
  throttlingStats.throttledRequests.push({
    apiKey,
    path,
    timestamp: now
  });
  
  // Clean old entries and count last hour
  throttlingStats.throttledRequests = throttlingStats.throttledRequests.filter(req => req.timestamp > oneDayAgo);
  throttlingStats.totalThrottledLastHour = throttlingStats.throttledRequests.filter(req => req.timestamp > oneHourAgo).length;
  
  // Update top throttled user
  const userCounts = {};
  throttlingStats.throttledRequests.forEach(req => {
    userCounts[req.apiKey] = (userCounts[req.apiKey] || 0) + 1;
  });
  
  let topUser = null;
  let maxCount = 0;
  for (const [user, count] of Object.entries(userCounts)) {
    if (count > maxCount) {
      maxCount = count;
      topUser = user;
    }
  }
  throttlingStats.topThrottledUser = topUser;
}

/**
 * Combined rate limiting middleware with API key extraction
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
async function rateLimitMiddleware(req, res, next) {
  // First extract API key information for rate limiting
  await extractApiKeyForRateLimit(req, res, async () => {
    try {
      const requestPath = req.path;
      
      // Skip rate limiting for health check and internal endpoints
      if (requestPath === '/health' || requestPath.startsWith('/api/rate-limits') || requestPath.startsWith('/api/keys')) {
        return next();
      }
      
      // Get applicable rate limiting rules
      const rules = await RateLimitRule.findAll({
        where: { active: true }
      });
      
      // Sort by path length (descending) to match most specific paths first
      rules.sort((a, b) => b.path.length - a.path.length);
      
      if (rules.length === 0) {
        return next(); // No rate limiting rules configured
      }
      
      // Find matching rule for the request path (most specific first)
      let matchingRule = null;
      for (const rule of rules) {
        if (rule.path === '*' || requestPath.startsWith(rule.path)) {
          matchingRule = rule;
          break;
        }
      }
      
      if (!matchingRule) {
        return next(); // No matching rule found
      }
      
      // Use rate limit info from API key extraction
      const clientId = req.rateLimitInfo?.clientId || `ip_${req.ip}`;
      const clientRateLimit = req.rateLimitInfo?.rateLimit || matchingRule.limit_per_second;
      
      // Create effective rule with client-specific rate limit
      const effectiveRule = {
        ...matchingRule.toJSON(),
        limit_per_second: Math.min(clientRateLimit, matchingRule.limit_per_second)
      };
      
      // Determine bucket key based on rule type
      let bucketKey = 'global';
      if (matchingRule.per_user) {
        bucketKey = clientId;
      }
      
      // Get token bucket and check if request can proceed
      const bucket = getBucket(bucketKey, effectiveRule);
      
      if (bucket.tokens >= 1) {
        // Allow request and consume token
        bucket.tokens -= 1;
        
        // Add rate limiting headers
        res.set({
          'X-RateLimit-Limit': effectiveRule.limit_per_second.toString(),
          'X-RateLimit-Remaining': Math.floor(bucket.tokens).toString(),
          'X-RateLimit-Reset': new Date(bucket.lastRefill + 1000).toISOString(),
          'X-RateLimit-Burst': effectiveRule.burst_capacity.toString()
        });
        
        return next();
      } else {
        // Rate limit exceeded - throttle request
        recordThrottling(clientId, requestPath);
        
        // Add rate limiting headers
        res.set({
          'X-RateLimit-Limit': effectiveRule.limit_per_second.toString(),
          'X-RateLimit-Remaining': '0',
          'X-RateLimit-Reset': new Date(bucket.lastRefill + 1000).toISOString(),
          'X-RateLimit-Burst': effectiveRule.burst_capacity.toString(),
          'Retry-After': '1'
        });
        
        return res.status(429).json({
          error: {
            code: 'RATE_LIMIT_EXCEEDED',
            message: 'Rate limit exceeded. Please try again later.',
            details: {
              limit: effectiveRule.limit_per_second,
              burst: effectiveRule.burst_capacity,
              retryAfter: 1
            },
            timestamp: new Date().toISOString()
          }
        });
      }
    } catch (error) {
      global.logger?.error('Rate limiting error:', error);
      // On error, allow request to proceed to avoid blocking legitimate traffic
      return next();
    }
  });
}

/**
 * Get current throttling statistics
 * @returns {Object} Throttling statistics
 */
function getThrottlingStats() {
  return {
    totalThrottledToday: throttlingStats.totalThrottledToday,
    totalThrottledLastHour: throttlingStats.totalThrottledLastHour,
    topThrottledUser: throttlingStats.topThrottledUser,
    throttledRequestsCount: throttlingStats.throttledRequests.length
  };
}

/**
 * Get current bucket status for monitoring
 * @returns {Object} Bucket status information
 */
function getBucketStatus() {
  const buckets = {};
  
  // Global bucket
  if (globalBucket.rule) {
    buckets.global = {
      tokens: Math.floor(globalBucket.tokens),
      capacity: globalBucket.rule.burst_capacity,
      refillRate: globalBucket.rule.limit_per_second,
      lastRefill: globalBucket.lastRefill
    };
  }
  
  // User buckets
  for (const [key, bucket] of tokenBuckets.entries()) {
    buckets[key] = {
      tokens: Math.floor(bucket.tokens),
      capacity: bucket.rule.burst_capacity,
      refillRate: bucket.rule.limit_per_second,
      lastRefill: bucket.lastRefill
    };
  }
  
  return buckets;
}

/**
 * Reset all token buckets (for testing purposes)
 */
function resetBuckets() {
  tokenBuckets.clear();
  globalBucket.tokens = 0;
  globalBucket.lastRefill = Date.now();
  globalBucket.rule = null;
  
  // Reset throttling stats
  throttlingStats.totalThrottledToday = 0;
  throttlingStats.totalThrottledLastHour = 0;
  throttlingStats.topThrottledUser = null;
  throttlingStats.throttledRequests = [];
  throttlingStats.lastReset = Date.now();
}

module.exports = {
  rateLimitMiddleware,
  getThrottlingStats,
  getBucketStatus,
  resetBuckets
};