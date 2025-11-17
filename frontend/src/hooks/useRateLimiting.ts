import { useState, useEffect, useCallback } from 'react'
import { 
  RateLimitMetrics, 
  PredictionStats, 
  PredictionEffectiveness,
  RateLimitUpdateRequest,
  GlobalRateLimitUpdateRequest 
} from '../types'
import rateLimitService from '../services/rateLimitService'

interface UseRateLimitingReturn {
  // Data
  currentLimits: { defaultIpLimitPerMinute: number; defaultUserLimitPerMinute: number } | null
  metrics: RateLimitMetrics | null
  predictionStats: PredictionStats | null
  predictionEffectiveness: PredictionEffectiveness | null
  systemStatus: any | null
  
  // Loading states
  loading: boolean
  updating: boolean
  
  // Error states
  error: string | null
  
  // Actions
  updateRateLimit: (request: RateLimitUpdateRequest) => Promise<void>
  updateGlobalRateLimit: (request: GlobalRateLimitUpdateRequest) => Promise<void>
  rollbackRateLimit: (type: 'ip' | 'user') => Promise<void>
  refreshData: () => Promise<void>
}

export const useRateLimiting = (autoRefresh = true, refreshInterval = 5000): UseRateLimitingReturn => {
  const [currentLimits, setCurrentLimits] = useState<{ defaultIpLimitPerMinute: number; defaultUserLimitPerMinute: number } | null>(null)
  const [metrics, setMetrics] = useState<RateLimitMetrics | null>(null)
  const [predictionStats, setPredictionStats] = useState<PredictionStats | null>(null)
  const [predictionEffectiveness, setPredictionEffectiveness] = useState<PredictionEffectiveness | null>(null)
  const [systemStatus, setSystemStatus] = useState<any | null>(null)
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchCurrentLimits = useCallback(async () => {
    try {
      const data = await rateLimitService.getCurrentRateLimits()
      setCurrentLimits({
        defaultIpLimitPerMinute: data.defaultIpLimitPerMinute,
        defaultUserLimitPerMinute: data.defaultUserLimitPerMinute
      })
    } catch (err) {
      console.error('Failed to fetch current limits:', err)
      throw err
    }
  }, [])

  const fetchMetrics = useCallback(async () => {
    try {
      const data = await rateLimitService.getRateLimitMetrics()
      setMetrics(data)
    } catch (err) {
      console.error('Failed to fetch metrics:', err)
      throw err
    }
  }, [])

  const fetchPredictionStats = useCallback(async () => {
    try {
      const data = await rateLimitService.getPredictionStats()
      setPredictionStats(data)
    } catch (err) {
      console.error('Failed to fetch prediction stats:', err)
      throw err
    }
  }, [])

  const fetchPredictionEffectiveness = useCallback(async () => {
    try {
      const data = await rateLimitService.getPredictionEffectiveness()
      setPredictionEffectiveness(data)
    } catch (err) {
      console.error('Failed to fetch prediction effectiveness:', err)
      throw err
    }
  }, [])

  const fetchSystemStatus = useCallback(async () => {
    try {
      const data = await rateLimitService.getRateLimitSystemStatus()
      setSystemStatus(data)
    } catch (err) {
      console.error('Failed to fetch system status:', err)
      throw err
    }
  }, [])

  const refreshData = useCallback(async () => {
    try {
      setError(null)
      setLoading(true)
      
      await Promise.all([
        fetchCurrentLimits(),
        fetchMetrics(),
        fetchPredictionStats(),
        fetchPredictionEffectiveness(),
        fetchSystemStatus()
      ])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch rate limiting data')
    } finally {
      setLoading(false)
    }
  }, [fetchCurrentLimits, fetchMetrics, fetchPredictionStats, fetchPredictionEffectiveness, fetchSystemStatus])

  const updateRateLimit = useCallback(async (request: RateLimitUpdateRequest) => {
    try {
      setUpdating(true)
      setError(null)
      
      await rateLimitService.updateRateLimit(request)
      
      // Refresh data after successful update
      await refreshData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update rate limit')
      throw err
    } finally {
      setUpdating(false)
    }
  }, [refreshData])

  const updateGlobalRateLimit = useCallback(async (request: GlobalRateLimitUpdateRequest) => {
    try {
      setUpdating(true)
      setError(null)
      
      await rateLimitService.updateGlobalRateLimit(request)
      
      // Refresh data after successful update
      await refreshData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update global rate limit')
      throw err
    } finally {
      setUpdating(false)
    }
  }, [refreshData])

  const rollbackRateLimit = useCallback(async (type: 'ip' | 'user') => {
    try {
      setUpdating(true)
      setError(null)
      
      await rateLimitService.rollbackRateLimit(type)
      
      // Refresh data after successful rollback
      await refreshData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to rollback rate limit')
      throw err
    } finally {
      setUpdating(false)
    }
  }, [refreshData])

  // Initial data fetch
  useEffect(() => {
    refreshData()
  }, [refreshData])

  // Auto-refresh setup
  useEffect(() => {
    if (!autoRefresh) return

    const interval = setInterval(() => {
      if (!updating) {
        refreshData()
      }
    }, refreshInterval)

    return () => clearInterval(interval)
  }, [autoRefresh, refreshInterval, updating, refreshData])

  return {
    currentLimits,
    metrics,
    predictionStats,
    predictionEffectiveness,
    systemStatus,
    loading,
    updating,
    error,
    updateRateLimit,
    updateGlobalRateLimit,
    rollbackRateLimit,
    refreshData
  }
}