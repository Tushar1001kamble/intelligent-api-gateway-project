import { useState, useEffect, useCallback } from 'react'
import { TrafficMetrics } from '../types'
import { 
  trafficService, 
  TrafficTimeSeriesData, 
  ServiceTrafficBreakdown, 
  TrafficPattern 
} from '../services/trafficService'

export interface UseTrafficOptions {
  autoRefresh?: boolean
  refreshInterval?: number
  timeWindow?: '1h' | '6h' | '24h' | '7d'
  useMockData?: boolean
}

export interface UseTrafficReturn {
  metrics: TrafficMetrics | null
  timeSeries: TrafficTimeSeriesData[]
  serviceBreakdown: ServiceTrafficBreakdown[]
  patterns: TrafficPattern[]
  loading: boolean
  error: string | null
  timeWindow: string
  setTimeWindow: (window: '1h' | '6h' | '24h' | '7d') => void
  refresh: () => void
}

export const useTraffic = (options: UseTrafficOptions = {}): UseTrafficReturn => {
  const {
    autoRefresh = true,
    refreshInterval = 30000, // 30 seconds
    timeWindow: initialTimeWindow = '24h',
    useMockData = false
  } = options

  const [metrics, setMetrics] = useState<TrafficMetrics | null>(null)
  const [timeSeries, setTimeSeries] = useState<TrafficTimeSeriesData[]>([])
  const [serviceBreakdown, setServiceBreakdown] = useState<ServiceTrafficBreakdown[]>([])
  const [patterns, setPatterns] = useState<TrafficPattern[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [timeWindow, setTimeWindow] = useState(initialTimeWindow)

  const getTimeRange = useCallback((window: string) => {
    const now = new Date()
    let startTime: Date
    let interval: '1m' | '5m' | '15m' | '1h' = '5m'

    switch (window) {
      case '1h':
        startTime = new Date(now.getTime() - 60 * 60 * 1000)
        interval = '1m'
        break
      case '6h':
        startTime = new Date(now.getTime() - 6 * 60 * 60 * 1000)
        interval = '5m'
        break
      case '24h':
        startTime = new Date(now.getTime() - 24 * 60 * 60 * 1000)
        interval = '15m'
        break
      case '7d':
        startTime = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
        interval = '1h'
        break
      default:
        startTime = new Date(now.getTime() - 24 * 60 * 60 * 1000)
        interval = '15m'
    }

    return {
      startTime: startTime.toISOString(),
      endTime: now.toISOString(),
      interval
    }
  }, [])

  const fetchTrafficData = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      if (useMockData) {
        // Use mock data for development
        setMetrics(trafficService.generateMockTrafficMetrics())
        
        const hours = timeWindow === '1h' ? 1 : timeWindow === '6h' ? 6 : timeWindow === '7d' ? 168 : 24
        setTimeSeries(trafficService.generateMockTimeSeries(hours))
        setServiceBreakdown(trafficService.generateMockServiceBreakdown())
        setPatterns(trafficService.generateMockTrafficPatterns())
      } else {
        // Fetch real data
        const [metricsData, serviceData, patternsData] = await Promise.all([
          trafficService.getTrafficMetrics(),
          trafficService.getServiceBreakdown(),
          trafficService.getTrafficPatterns()
        ])

        setMetrics(metricsData)
        setServiceBreakdown(serviceData)
        setPatterns(patternsData)

        // Fetch time series data
        const { startTime, endTime, interval } = getTimeRange(timeWindow)
        const timeSeriesData = await trafficService.getTrafficTimeSeries(startTime, endTime, interval)
        setTimeSeries(timeSeriesData)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch traffic data')
      console.error('Error fetching traffic data:', err)
    } finally {
      setLoading(false)
    }
  }, [timeWindow, useMockData, getTimeRange])

  const refresh = useCallback(() => {
    fetchTrafficData()
  }, [fetchTrafficData])

  // Initial load
  useEffect(() => {
    fetchTrafficData()
  }, []) // Only run on mount

  // Reload when time window changes
  useEffect(() => {
    fetchTrafficData()
  }, [timeWindow])

  // Auto-refresh
  useEffect(() => {
    if (!autoRefresh) return

    const interval = setInterval(() => {
      if (!loading) {
        fetchTrafficData()
      }
    }, refreshInterval)

    return () => clearInterval(interval)
  }, [autoRefresh, refreshInterval, loading, fetchTrafficData])

  return {
    metrics,
    timeSeries,
    serviceBreakdown,
    patterns,
    loading,
    error,
    timeWindow,
    setTimeWindow,
    refresh
  }
}