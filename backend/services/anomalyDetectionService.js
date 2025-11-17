const cron = require('node-cron');
const { Op } = require('sequelize');
const RequestLog = require('../models/RequestLog');
const { generateAlert } = require('./alertService');

class AnomalyDetectionService {
  constructor() {
    this.isRunning = false;
    this.detectionInterval = null;
    
    // Thresholds for anomaly detection
    this.thresholds = {
      errorRate: {
        warning: 5.0,  // 5% error rate
        critical: 10.0 // 10% error rate
      },
      latencySpike: {
        multiplier: 3.0,    // 3x average latency
        absoluteThreshold: 5000 // 5 seconds absolute threshold
      },
      trafficSpike: {
        multiplier: 5.0,    // 5x average traffic
        minimumRequests: 100 // Minimum requests to consider spike
      }
    };
  }
  
  /**
   * Start the anomaly detection service
   * Runs every 2 minutes
   */
  start() {
    if (this.isRunning) {
      global.logger?.warn('Anomaly detection service is already running');
      return;
    }
    
    global.logger?.info('Starting anomaly detection service');
    this.isRunning = true;
    
    // Run initial detection
    this.performAnomalyDetection();
    
    // Schedule anomaly detection every 2 minutes
    this.detectionInterval = cron.schedule('*/2 * * * *', () => {
      this.performAnomalyDetection();
    }, {
      scheduled: true
    });
    
    global.logger?.info('Anomaly detection service started - running every 2 minutes');
  }
  
  /**
   * Stop the anomaly detection service
   */
  stop() {
    if (!this.isRunning) {
      global.logger?.warn('Anomaly detection service is not running');
      return;
    }
    
    global.logger?.info('Stopping anomaly detection service');
    this.isRunning = false;
    
    if (this.detectionInterval) {
      this.detectionInterval.stop();
      this.detectionInterval = null;
    }
    
    global.logger?.info('Anomaly detection service stopped');
  }
  
  /**
   * Perform all anomaly detection checks
   */
  async performAnomalyDetection() {
    try {
      global.logger?.debug('Performing anomaly detection');
      
      // Run all detection methods in parallel
      await Promise.allSettled([
        this.detectErrorRateAnomalies(),
        this.detectLatencySpikes(),
        this.detectTrafficSpikes()
      ]);
      
    } catch (error) {
      global.logger?.error('Error during anomaly detection:', error);
    }
  }
  
  /**
   * Detect error rate anomalies
   * Requirements: 10.5 - high error rates
   */
  async detectErrorRateAnomalies() {
    try {
      const now = new Date();
      const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000);
      const fifteenMinutesAgo = new Date(now.getTime() - 15 * 60 * 1000);
      
      // Get error rate for last 5 minutes
      const recentStats = await this.getErrorRateStats(fiveMinutesAgo, now);
      
      // Get baseline error rate for last 15 minutes (excluding recent 5 minutes)
      const baselineStats = await this.getErrorRateStats(fifteenMinutesAgo, fiveMinutesAgo);
      
      if (recentStats.totalRequests < 10) {
        // Not enough data to make a determination
        return;
      }
      
      const recentErrorRate = recentStats.errorRate;
      const baselineErrorRate = baselineStats.errorRate;
      
      // Check for critical error rate
      if (recentErrorRate >= this.thresholds.errorRate.critical) {
        await generateAlert('error_rate', 
          `Critical error rate detected: ${recentErrorRate.toFixed(2)}% (${recentStats.errorCount}/${recentStats.totalRequests} requests in last 5 minutes)`);
      }
      // Check for warning error rate (only if not already critical)
      else if (recentErrorRate >= this.thresholds.errorRate.warning) {
        // Only alert if significantly higher than baseline
        if (baselineErrorRate === 0 || recentErrorRate > baselineErrorRate * 2) {
          await generateAlert('error_rate', 
            `Elevated error rate detected: ${recentErrorRate.toFixed(2)}% (${recentStats.errorCount}/${recentStats.totalRequests} requests in last 5 minutes)`);
        }
      }
      
      global.logger?.debug(`Error rate check: Recent=${recentErrorRate.toFixed(2)}%, Baseline=${baselineErrorRate.toFixed(2)}%`);
      
    } catch (error) {
      global.logger?.error('Error detecting error rate anomalies:', error);
    }
  }
  
  /**
   * Get error rate statistics for a time period
   */
  async getErrorRateStats(startTime, endTime) {
    const totalRequests = await RequestLog.count({
      where: {
        timestamp: {
          [Op.between]: [startTime, endTime]
        }
      }
    });
    
    const errorCount = await RequestLog.count({
      where: {
        timestamp: {
          [Op.between]: [startTime, endTime]
        },
        status: {
          [Op.gte]: 400
        }
      }
    });
    
    const errorRate = totalRequests > 0 ? (errorCount / totalRequests) * 100 : 0;
    
    return {
      totalRequests,
      errorCount,
      errorRate
    };
  }
  
  /**
   * Detect latency spikes
   * Requirements: 10.5 - latency spikes
   */
  async detectLatencySpikes() {
    try {
      const now = new Date();
      const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000);
      const thirtyMinutesAgo = new Date(now.getTime() - 30 * 60 * 1000);
      
      // Get recent latency stats (last 5 minutes)
      const recentLatency = await this.getLatencyStats(fiveMinutesAgo, now);
      
      // Get baseline latency stats (last 30 minutes, excluding recent 5 minutes)
      const baselineLatency = await this.getLatencyStats(thirtyMinutesAgo, fiveMinutesAgo);
      
      if (recentLatency.requestCount < 5) {
        // Not enough data to make a determination
        return;
      }
      
      const recentAvgLatency = recentLatency.avgLatency;
      const baselineAvgLatency = baselineLatency.avgLatency;
      
      // Check for absolute latency threshold
      if (recentAvgLatency >= this.thresholds.latencySpike.absoluteThreshold) {
        await generateAlert('latency_spike', 
          `High latency detected: ${recentAvgLatency}ms average (${recentLatency.requestCount} requests in last 5 minutes)`);
      }
      // Check for relative latency spike
      else if (baselineAvgLatency > 0 && recentAvgLatency > baselineAvgLatency * this.thresholds.latencySpike.multiplier) {
        await generateAlert('latency_spike', 
          `Latency spike detected: ${recentAvgLatency}ms average (${this.thresholds.latencySpike.multiplier}x baseline of ${baselineAvgLatency}ms)`);
      }
      
      global.logger?.debug(`Latency check: Recent=${recentAvgLatency}ms, Baseline=${baselineAvgLatency}ms`);
      
    } catch (error) {
      global.logger?.error('Error detecting latency spikes:', error);
    }
  }
  
  /**
   * Get latency statistics for a time period
   */
  async getLatencyStats(startTime, endTime) {
    const result = await RequestLog.findOne({
      attributes: [
        [RequestLog.sequelize.fn('AVG', RequestLog.sequelize.col('latency_ms')), 'avgLatency'],
        [RequestLog.sequelize.fn('MAX', RequestLog.sequelize.col('latency_ms')), 'maxLatency'],
        [RequestLog.sequelize.fn('COUNT', RequestLog.sequelize.col('id')), 'requestCount']
      ],
      where: {
        timestamp: {
          [Op.between]: [startTime, endTime]
        }
      },
      raw: true
    });
    
    return {
      avgLatency: Math.round(parseFloat(result.avgLatency) || 0),
      maxLatency: parseInt(result.maxLatency) || 0,
      requestCount: parseInt(result.requestCount) || 0
    };
  }
  
  /**
   * Detect traffic spikes
   * Requirements: 10.5 - traffic spikes
   */
  async detectTrafficSpikes() {
    try {
      const now = new Date();
      const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000);
      const thirtyMinutesAgo = new Date(now.getTime() - 30 * 60 * 1000);
      
      // Get recent traffic (last 5 minutes)
      const recentTraffic = await this.getTrafficStats(fiveMinutesAgo, now);
      
      // Get baseline traffic (last 30 minutes, excluding recent 5 minutes)
      const baselineTraffic = await this.getTrafficStats(thirtyMinutesAgo, fiveMinutesAgo);
      
      if (recentTraffic.requestCount < this.thresholds.trafficSpike.minimumRequests) {
        // Not enough traffic to consider a spike
        return;
      }
      
      // Calculate requests per minute
      const recentRPM = recentTraffic.requestCount / 5; // 5 minute window
      const baselineRPM = baselineTraffic.requestCount / 25; // 25 minute window
      
      // Check for traffic spike
      if (baselineRPM > 0 && recentRPM > baselineRPM * this.thresholds.trafficSpike.multiplier) {
        await generateAlert('traffic_spike', 
          `Traffic spike detected: ${recentRPM.toFixed(1)} RPM (${this.thresholds.trafficSpike.multiplier}x baseline of ${baselineRPM.toFixed(1)} RPM)`);
      }
      
      global.logger?.debug(`Traffic check: Recent=${recentRPM.toFixed(1)} RPM, Baseline=${baselineRPM.toFixed(1)} RPM`);
      
    } catch (error) {
      global.logger?.error('Error detecting traffic spikes:', error);
    }
  }
  
  /**
   * Get traffic statistics for a time period
   */
  async getTrafficStats(startTime, endTime) {
    const requestCount = await RequestLog.count({
      where: {
        timestamp: {
          [Op.between]: [startTime, endTime]
        }
      }
    });
    
    return {
      requestCount
    };
  }
  
  /**
   * Update detection thresholds
   */
  updateThresholds(newThresholds) {
    this.thresholds = {
      ...this.thresholds,
      ...newThresholds
    };
    
    global.logger?.info('Updated anomaly detection thresholds:', this.thresholds);
  }
  
  /**
   * Get current thresholds
   */
  getThresholds() {
    return { ...this.thresholds };
  }
  
  /**
   * Perform manual anomaly detection (for testing)
   */
  async runManualDetection() {
    global.logger?.info('Running manual anomaly detection');
    await this.performAnomalyDetection();
  }
}

// Create singleton instance
const anomalyDetectionService = new AnomalyDetectionService();

module.exports = anomalyDetectionService;