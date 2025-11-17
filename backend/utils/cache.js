/**
 * In-memory caching utility with TTL support
 * For production, this should be replaced with Redis
 */
class MemoryCache {
  constructor() {
    this.cache = new Map();
    this.timers = new Map();
  }
  
  /**
   * Set a value in cache with optional TTL
   */
  set(key, value, ttlSeconds = 300) {
    // Clear existing timer if any
    if (this.timers.has(key)) {
      clearTimeout(this.timers.get(key));
    }
    
    // Set the value
    this.cache.set(key, {
      value,
      timestamp: Date.now(),
      ttl: ttlSeconds * 1000
    });
    
    // Set expiration timer
    const timer = setTimeout(() => {
      this.delete(key);
    }, ttlSeconds * 1000);
    
    this.timers.set(key, timer);
    
    return true;
  }
  
  /**
   * Get a value from cache
   */
  get(key) {
    const item = this.cache.get(key);
    
    if (!item) {
      return null;
    }
    
    // Check if expired
    if (Date.now() - item.timestamp > item.ttl) {
      this.delete(key);
      return null;
    }
    
    return item.value;
  }
  
  /**
   * Delete a value from cache
   */
  delete(key) {
    // Clear timer
    if (this.timers.has(key)) {
      clearTimeout(this.timers.get(key));
      this.timers.delete(key);
    }
    
    return this.cache.delete(key);
  }
  
  /**
   * Clear all cache
   */
  clear() {
    // Clear all timers
    for (const timer of this.timers.values()) {
      clearTimeout(timer);
    }
    
    this.cache.clear();
    this.timers.clear();
  }
  
  /**
   * Get cache statistics
   */
  getStats() {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys()),
      memoryUsage: process.memoryUsage()
    };
  }
  
  /**
   * Get or set pattern - fetch from cache or execute function and cache result
   */
  async getOrSet(key, fetchFunction, ttlSeconds = 300) {
    const cached = this.get(key);
    
    if (cached !== null) {
      return cached;
    }
    
    try {
      const result = await fetchFunction();
      this.set(key, result, ttlSeconds);
      return result;
    } catch (error) {
      // Don't cache errors
      throw error;
    }
  }
}

// Create singleton instance
const cache = new MemoryCache();

/**
 * Cache middleware for Express routes
 */
function cacheMiddleware(ttlSeconds = 300, keyGenerator = null) {
  return (req, res, next) => {
    // Generate cache key
    const key = keyGenerator ? keyGenerator(req) : `${req.method}:${req.originalUrl}`;
    
    // Try to get from cache
    const cached = cache.get(key);
    
    if (cached) {
      // Add cache headers
      res.set({
        'X-Cache': 'HIT',
        'Cache-Control': `public, max-age=${ttlSeconds}`
      });
      
      return res.json(cached);
    }
    
    // Store original json method
    const originalJson = res.json;
    
    // Override json method to cache response
    res.json = function(data) {
      // Cache successful responses only
      if (res.statusCode >= 200 && res.statusCode < 300) {
        cache.set(key, data, ttlSeconds);
      }
      
      // Add cache headers
      res.set({
        'X-Cache': 'MISS',
        'Cache-Control': `public, max-age=${ttlSeconds}`
      });
      
      // Call original json method
      return originalJson.call(this, data);
    };
    
    next();
  };
}

/**
 * Cache invalidation patterns
 */
class CacheInvalidator {
  
  /**
   * Invalidate cache by pattern
   */
  static invalidatePattern(pattern) {
    const keys = Array.from(cache.cache.keys());
    const regex = new RegExp(pattern);
    
    let invalidated = 0;
    for (const key of keys) {
      if (regex.test(key)) {
        cache.delete(key);
        invalidated++;
      }
    }
    
    return invalidated;
  }
  
  /**
   * Invalidate request-related caches
   */
  static invalidateRequestCaches() {
    return this.invalidatePattern('^(GET:/api/(requests|metrics|traffic|logs))');
  }
  
  /**
   * Invalidate alert-related caches
   */
  static invalidateAlertCaches() {
    return this.invalidatePattern('^(GET:/api/alerts)');
  }
  
  /**
   * Invalidate rate limit caches
   */
  static invalidateRateLimitCaches() {
    return this.invalidatePattern('^(GET:/api/rate-limits)');
  }
  
  /**
   * Invalidate health check caches
   */
  static invalidateHealthCaches() {
    return this.invalidatePattern('^(GET:/api/service-health)');
  }
}

/**
 * Application-specific cache utilities
 */
class AppCache {
  
  /**
   * Cache API key lookups (frequently accessed)
   */
  static async getApiKey(apiKey) {
    return cache.getOrSet(
      `api_key:${apiKey}`,
      async () => {
        const ApiKey = require('../models/ApiKey');
        return await ApiKey.findOne({ where: { api_key: apiKey } });
      },
      600 // 10 minutes
    );
  }
  
  /**
   * Cache rate limit rules (frequently accessed)
   */
  static async getRateLimitRules() {
    return cache.getOrSet(
      'rate_limit_rules:active',
      async () => {
        const RateLimitRule = require('../models/RateLimitRule');
        return await RateLimitRule.findAll({ where: { active: true } });
      },
      300 // 5 minutes
    );
  }
  
  /**
   * Cache service health status
   */
  static async getServiceHealth() {
    return cache.getOrSet(
      'service_health:all',
      async () => {
        const ServiceHealth = require('../models/ServiceHealth');
        return await ServiceHealth.findAll();
      },
      60 // 1 minute
    );
  }
  
  /**
   * Cache dashboard metrics
   */
  static async getDashboardMetrics(timeRange = '15m') {
    return cache.getOrSet(
      `dashboard_metrics:${timeRange}`,
      async () => {
        const QueryOptimizer = require('./queryOptimizer');
        const RequestLog = require('../models/RequestLog');
        
        const query = QueryOptimizer.getOptimizedMetricsQuery(timeRange);
        return await RequestLog.findOne(query);
      },
      30 // 30 seconds for real-time feel
    );
  }
  
  /**
   * Cache traffic analysis data
   */
  static async getTrafficAnalysis(timeRange = '1h', groupBy = 'endpoint') {
    return cache.getOrSet(
      `traffic_analysis:${timeRange}:${groupBy}`,
      async () => {
        const QueryOptimizer = require('./queryOptimizer');
        const RequestLog = require('../models/RequestLog');
        
        const query = QueryOptimizer.getOptimizedTrafficQuery(timeRange, groupBy);
        return await RequestLog.findAll(query);
      },
      120 // 2 minutes
    );
  }
}

module.exports = {
  cache,
  cacheMiddleware,
  CacheInvalidator,
  AppCache
};