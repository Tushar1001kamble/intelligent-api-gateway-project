import { 
  RateLimitMetrics, 
  RateLimitStatus, 
  PredictionStats, 
  PredictionEffectiveness,
  RateLimitUpdateRequest,
  GlobalRateLimitUpdateRequest
} from '../types'

class RateLimitService {
  private baseUrl = 'http://localhost:8080/admin'

  async getCurrentRateLimits(): Promise<{ defaultIpLimitPerMinute: number; defaultUserLimitPerMinute: number; windowSizeSeconds: number; algorithm: string; timestamp: number }> {
    try {
      const response = await fetch(`${this.baseUrl}/rate-limits`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
      })

      if (!response.ok) {
        throw new Error(`Failed to fetch rate limits: ${response.statusText}`)
      }

      const data = await response.json()
      
      // Handle both snake_case and camelCase responses
      return {
        defaultIpLimitPerMinute: data.defaultIpLimitPerMinute || data.default_ip_limit_per_minute || 60,
        defaultUserLimitPerMinute: data.defaultUserLimitPerMinute || data.default_user_limit_per_minute || 120,
        windowSizeSeconds: data.windowSizeSeconds || data.window_size_seconds || 60,
        algorithm: data.algorithm || 'token_bucket',
        timestamp: data.timestamp || Date.now()
      }
    } catch (error) {
      console.error('Error fetching current rate limits:', error)
      throw error
    }
  }

  async getRateLimitStatus(type: 'ip' | 'user', identifier: string): Promise<RateLimitStatus> {
    try {
      const response = await fetch(`${this.baseUrl}/rate-limits?type=${type}&identifier=${identifier}`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
      })

      if (!response.ok) {
        throw new Error(`Failed to fetch rate limit status: ${response.statusText}`)
      }

      const data = await response.json()
      return {
        key: data.key,
        remainingTokens: data.remaining_tokens,
        capacity: data.capacity,
        refillRatePerSecond: data.refill_rate_per_second,
        usagePercentage: data.usage_percentage,
        lastRefillTimestamp: data.last_refill_timestamp
      }
    } catch (error) {
      console.error('Error fetching rate limit status:', error)
      throw error
    }
  }

  async getRateLimitSystemStatus(): Promise<{ rateLimitingEnabled: boolean; algorithm: string; defaultLimits: any; features: any; timestamp: number }> {
    try {
      const response = await fetch(`${this.baseUrl}/rate-limits/status`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
      })

      if (!response.ok) {
        throw new Error(`Failed to fetch system status: ${response.statusText}`)
      }

      const data = await response.json()
      return {
        rateLimitingEnabled: data.rateLimitingEnabled || data.rate_limiting_enabled || true,
        algorithm: data.algorithm || 'redis_token_bucket',
        defaultLimits: data.defaultLimits || data.default_limits || { ipPerMinute: 60, userPerMinute: 120 },
        features: data.features || { dynamicUpdates: true, aiPredictions: true, atomicOperations: true },
        timestamp: data.timestamp || Date.now()
      }
    } catch (error) {
      console.error('Error fetching system status:', error)
      throw error
    }
  }

  async updateRateLimit(request: RateLimitUpdateRequest): Promise<{ message: string; type: string; identifier?: string; newLimitPerMinute: number; timestamp: number }> {
    try {
      const response = await fetch(`${this.baseUrl}/rate-limits`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          type: request.type,
          identifier: request.identifier,
          newLimit: request.newLimit
        })
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || `Failed to update rate limit: ${response.statusText}`)
      }

      const data = await response.json()
      return {
        message: data.message,
        type: data.type,
        identifier: data.identifier,
        newLimitPerMinute: data.new_limit_per_minute,
        timestamp: data.timestamp
      }
    } catch (error) {
      console.error('Error updating rate limit:', error)
      throw error
    }
  }

  async updateGlobalRateLimit(request: GlobalRateLimitUpdateRequest): Promise<{ message: string; type: string; newLimitPerMinute: number; timestamp: number }> {
    try {
      const response = await fetch(`${this.baseUrl}/rate-limits/global`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          type: request.type,
          newLimit: request.newLimit
        })
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || `Failed to update global rate limit: ${response.statusText}`)
      }

      const data = await response.json()
      return {
        message: data.message,
        type: data.type,
        newLimitPerMinute: data.newLimitPerMinute || data.new_limit_per_minute || request.newLimit,
        timestamp: data.timestamp
      }
    } catch (error) {
      console.error('Error updating global rate limit:', error)
      throw error
    }
  }

  async getRateLimitMetrics(): Promise<RateLimitMetrics> {
    try {
      const response = await fetch(`${this.baseUrl}/rate-limits/metrics`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
      })

      if (!response.ok) {
        throw new Error(`Failed to fetch rate limit metrics: ${response.statusText}`)
      }

      const data = await response.json()
      return {
        currentLimits: {
          userLimitPerMinute: data.current_limits.user_limit_per_minute,
          ipLimitPerMinute: data.current_limits.ip_limit_per_minute
        },
        userHistory: {
          currentLimit: data.user_history.current_limit,
          previousLimit: data.user_history.previous_limit,
          hasChanged: data.user_history.has_changed,
          changePercentage: data.user_history.change_percentage,
          updatedAt: data.user_history.updated_at
        },
        ipHistory: {
          currentLimit: data.ip_history.current_limit,
          previousLimit: data.ip_history.previous_limit,
          hasChanged: data.ip_history.has_changed,
          changePercentage: data.ip_history.change_percentage,
          updatedAt: data.ip_history.updated_at
        },
        timestamp: data.timestamp
      }
    } catch (error) {
      console.error('Error fetching rate limit metrics:', error)
      throw error
    }
  }

  async rollbackRateLimit(type: 'ip' | 'user'): Promise<{ message: string; type: string; status: string; timestamp: number }> {
    try {
      const response = await fetch(`${this.baseUrl}/rate-limits/rollback?type=${type}`, {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
        },
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || `Failed to rollback rate limit: ${response.statusText}`)
      }

      return await response.json()
    } catch (error) {
      console.error('Error rolling back rate limit:', error)
      throw error
    }
  }

  async getPredictionStats(): Promise<PredictionStats> {
    try {
      const response = await fetch(`${this.baseUrl}/predictions/stats`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
      })

      if (!response.ok) {
        throw new Error(`Failed to fetch prediction stats: ${response.statusText}`)
      }

      const data = await response.json()
      return {
        totalPredictionsProcessed: data.totalPredictionsProcessed || data.total_predictions_processed || 0,
        successfulAdjustments: data.successfulAdjustments || data.successful_adjustments || 0,
        successRate: data.successRate || data.success_rate || 0,
        activeFeedbackEntries: data.activeFeedbackEntries || data.active_feedback_entries || 0,
        duplicateDetectionEntries: data.duplicateDetectionEntries || data.duplicate_detection_entries || 0,
        timestamp: data.timestamp || Date.now()
      }
    } catch (error) {
      console.error('Error fetching prediction stats:', error)
      throw error
    }
  }

  async getPredictionEffectiveness(): Promise<PredictionEffectiveness> {
    try {
      const response = await fetch(`${this.baseUrl}/predictions/effectiveness`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
      })

      if (!response.ok) {
        throw new Error(`Failed to fetch prediction effectiveness: ${response.statusText}`)
      }

      const data = await response.json()
      return {
        totalFeedbackEntries: data.totalFeedbackEntries || data.total_feedback_entries || 0,
        averageConfidence: data.averageConfidence || data.average_confidence || 0,
        averagePredictedRps: data.averagePredictedRps || data.average_predicted_rps || 0,
        successfulAdjustments: data.successfulAdjustments || data.successful_adjustments || 0,
        timestamp: data.timestamp || Date.now()
      }
    } catch (error) {
      console.error('Error fetching prediction effectiveness:', error)
      throw error
    }
  }
}

export const rateLimitService = new RateLimitService()
export default rateLimitService