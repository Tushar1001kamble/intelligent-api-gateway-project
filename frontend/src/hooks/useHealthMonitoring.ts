import { useState, useEffect, useCallback, useRef } from 'react'
import { ServiceHealthStatus } from '../types'
import healthService from '../services/healthService'

interface UseHealthMonitoringOptions {
  pollingInterval?: number; // in milliseconds
  autoStart?: boolean;
}

interface UseHealthMonitoringReturn {
  services: ServiceHealthStatus[];
  isLoading: boolean;
  error: string | null;
  lastUpdate: Date | null;
  startPolling: () => void;
  stopPolling: () => void;
  refreshNow: () => Promise<void>;
  isPolling: boolean;
}

export const useHealthMonitoring = (
  options: UseHealthMonitoringOptions = {}
): UseHealthMonitoringReturn => {
  const {
    pollingInterval = 3000, // Default 3 seconds
    autoStart = true
  } = options

  const [services, setServices] = useState<ServiceHealthStatus[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null)
  const [isPolling, setIsPolling] = useState(false)

  const intervalRef = useRef<NodeJS.Timeout | null>(null)
  const mountedRef = useRef(true)

  const fetchHealthData = useCallback(async () => {
    if (!mountedRef.current) return

    try {
      setError(null)
      
      // Get health status for all services
      const healthStatuses = await healthService.checkAllServices()
      
      // Get special health checks for Redis and Kafka
      const [redisHealth, kafkaHealth] = await Promise.all([
        healthService.checkRedisHealth(),
        healthService.checkKafkaHealth()
      ])

      // Replace Redis and Kafka entries with specialized health checks
      const updatedStatuses = healthStatuses.map(service => {
        if (service.name === 'Redis Cache') return redisHealth
        if (service.name === 'Kafka Message Queue') return kafkaHealth
        return service
      })

      if (mountedRef.current) {
        setServices(updatedStatuses)
        setLastUpdate(new Date())
      }
    } catch (err) {
      if (mountedRef.current) {
        setError(err instanceof Error ? err.message : 'Failed to fetch health data')
        console.error('Health monitoring error:', err)
      }
    }
  }, [])

  const refreshNow = useCallback(async () => {
    setIsLoading(true)
    try {
      await fetchHealthData()
    } finally {
      if (mountedRef.current) {
        setIsLoading(false)
      }
    }
  }, [fetchHealthData])

  const startPolling = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
    }

    setIsPolling(true)
    
    // Initial fetch
    refreshNow()

    // Set up polling
    intervalRef.current = setInterval(() => {
      if (mountedRef.current) {
        fetchHealthData()
      }
    }, pollingInterval)
  }, [pollingInterval, refreshNow, fetchHealthData])

  const stopPolling = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
    setIsPolling(false)
  }, [])

  // Auto-start polling if enabled
  useEffect(() => {
    if (autoStart) {
      startPolling()
    }

    return () => {
      mountedRef.current = false
      stopPolling()
    }
  }, [autoStart, startPolling, stopPolling])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      mountedRef.current = false
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [])

  return {
    services,
    isLoading,
    error,
    lastUpdate,
    startPolling,
    stopPolling,
    refreshNow,
    isPolling
  }
}