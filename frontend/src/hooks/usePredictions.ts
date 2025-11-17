import { useState, useEffect, useCallback } from 'react'
import { PredictionData } from '../types'
import predictionsService, { 
  PredictionMetrics, 
  ModelStatus, 
  ServicePrediction,
  PredictionHistory,
  RateLimitAdjustmentHistory
} from '../services/predictionsService'

interface UsePredictionsReturn {
  // Data
  latestPredictions: Record<string, PredictionData> | null
  predictionMetrics: PredictionMetrics | null
  modelStatus: ModelStatus | null
  predictionHistory: PredictionHistory[]
  rateLimitAdjustmentHistory: RateLimitAdjustmentHistory[]
  
  // Loading states
  loading: boolean
  training: boolean
  
  // Error states
  error: string | null
  
  // Actions
  refreshPredictions: () => Promise<void>
  trainModelsForService: (service: string) => Promise<void>
  retrainAllModels: () => Promise<void>
  configureMl: (enabled: boolean) => Promise<void>
  getServicePrediction: (service: string) => Promise<ServicePrediction | null>
}

export const usePredictions = (autoRefresh = true, refreshInterval = 10000): UsePredictionsReturn => {
  const [latestPredictions, setLatestPredictions] = useState<Record<string, PredictionData> | null>(null)
  const [predictionMetrics, setPredictionMetrics] = useState<PredictionMetrics | null>(null)
  const [modelStatus, setModelStatus] = useState<ModelStatus | null>(null)
  const [predictionHistory, setPredictionHistory] = useState<PredictionHistory[]>([])
  const [rateLimitAdjustmentHistory, setRateLimitAdjustmentHistory] = useState<RateLimitAdjustmentHistory[]>([])
  const [loading, setLoading] = useState(true)
  const [training, setTraining] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchLatestPredictions = useCallback(async () => {
    try {
      const data = await predictionsService.getLatestPredictions()
      setLatestPredictions(data.predictions)
    } catch (err) {
      console.error('Failed to fetch latest predictions:', err)
      throw err
    }
  }, [])

  const fetchPredictionMetrics = useCallback(async () => {
    try {
      const data = await predictionsService.getPredictionMetrics()
      setPredictionMetrics(data)
    } catch (err) {
      console.error('Failed to fetch prediction metrics:', err)
      throw err
    }
  }, [])

  const fetchModelStatus = useCallback(async () => {
    try {
      const data = await predictionsService.getModelStatus()
      setModelStatus(data.modelStatus)
    } catch (err) {
      console.error('Failed to fetch model status:', err)
      throw err
    }
  }, [])

  const fetchPredictionHistory = useCallback(async () => {
    try {
      const data = await predictionsService.getPredictionHistory()
      setPredictionHistory(data)
    } catch (err) {
      console.error('Failed to fetch prediction history:', err)
      throw err
    }
  }, [])

  const fetchRateLimitAdjustmentHistory = useCallback(async () => {
    try {
      const data = await predictionsService.getRateLimitAdjustmentHistory()
      setRateLimitAdjustmentHistory(data)
    } catch (err) {
      console.error('Failed to fetch rate limit adjustment history:', err)
      throw err
    }
  }, [])

  const refreshPredictions = useCallback(async () => {
    try {
      setError(null)
      setLoading(true)
      
      await Promise.all([
        fetchLatestPredictions(),
        fetchPredictionMetrics(),
        fetchModelStatus(),
        fetchPredictionHistory(),
        fetchRateLimitAdjustmentHistory()
      ])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch predictions data')
    } finally {
      setLoading(false)
    }
  }, [
    fetchLatestPredictions, 
    fetchPredictionMetrics, 
    fetchModelStatus, 
    fetchPredictionHistory, 
    fetchRateLimitAdjustmentHistory
  ])

  const trainModelsForService = useCallback(async (service: string) => {
    try {
      setTraining(true)
      setError(null)
      
      await predictionsService.trainModelsForService(service)
      
      // Refresh model status after training
      await fetchModelStatus()
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to train models for ${service}`)
      throw err
    } finally {
      setTraining(false)
    }
  }, [fetchModelStatus])

  const retrainAllModels = useCallback(async () => {
    try {
      setTraining(true)
      setError(null)
      
      await predictionsService.retrainAllModels()
      
      // Refresh model status after training
      await fetchModelStatus()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to retrain all models')
      throw err
    } finally {
      setTraining(false)
    }
  }, [fetchModelStatus])

  const configureMl = useCallback(async (enabled: boolean) => {
    try {
      setError(null)
      
      await predictionsService.configureMl(enabled)
      
      // Refresh metrics after configuration change
      await fetchPredictionMetrics()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to configure ML')
      throw err
    }
  }, [fetchPredictionMetrics])

  const getServicePrediction = useCallback(async (service: string): Promise<ServicePrediction | null> => {
    try {
      return await predictionsService.getServicePrediction(service)
    } catch (err) {
      console.error(`Failed to get prediction for ${service}:`, err)
      return null
    }
  }, [])

  // Initial data fetch
  useEffect(() => {
    refreshPredictions()
  }, [refreshPredictions])

  // Auto-refresh setup
  useEffect(() => {
    if (!autoRefresh) return

    const interval = setInterval(() => {
      if (!training && !loading) {
        refreshPredictions()
      }
    }, refreshInterval)

    return () => clearInterval(interval)
  }, [autoRefresh, refreshInterval, training, loading, refreshPredictions])

  return {
    latestPredictions,
    predictionMetrics,
    modelStatus,
    predictionHistory,
    rateLimitAdjustmentHistory,
    loading,
    training,
    error,
    refreshPredictions,
    trainModelsForService,
    retrainAllModels,
    configureMl,
    getServicePrediction
  }
}