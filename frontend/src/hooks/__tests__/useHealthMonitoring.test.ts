import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'
import { useHealthMonitoring } from '../useHealthMonitoring'
import healthService from '../../services/healthService'

// Mock the health service
vi.mock('../../services/healthService', () => ({
  default: {
    checkAllServices: vi.fn(),
    checkRedisHealth: vi.fn(),
    checkKafkaHealth: vi.fn(),
  }
}))

const mockHealthService = healthService as any

describe('useHealthMonitoring', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
    
    // Setup default mock responses
    mockHealthService.checkAllServices.mockResolvedValue([
      {
        name: 'API Gateway',
        status: 'healthy',
        uptime: 99.5,
        responseTime: 100,
        instances: 1,
        lastChecked: new Date().toISOString()
      },
      {
        name: 'Redis Cache',
        status: 'healthy',
        uptime: 99.0,
        responseTime: 50,
        instances: 1,
        lastChecked: new Date().toISOString()
      }
    ])
    
    mockHealthService.checkRedisHealth.mockResolvedValue({
      name: 'Redis Cache',
      status: 'healthy',
      uptime: 99.0,
      responseTime: 50,
      instances: 1,
      lastChecked: new Date().toISOString()
    })
    
    mockHealthService.checkKafkaHealth.mockResolvedValue({
      name: 'Kafka Message Queue',
      status: 'healthy',
      uptime: 98.5,
      responseTime: 75,
      instances: 1,
      lastChecked: new Date().toISOString()
    })
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('initializes with default values', () => {
    const { result } = renderHook(() => useHealthMonitoring({ autoStart: false }))

    expect(result.current.services).toEqual([])
    expect(result.current.isLoading).toBe(false)
    expect(result.current.error).toBe(null)
    expect(result.current.lastUpdate).toBe(null)
    expect(result.current.isPolling).toBe(false)
  })

  it('starts polling automatically by default', async () => {
    renderHook(() => useHealthMonitoring())

    await waitFor(() => {
      expect(mockHealthService.checkAllServices).toHaveBeenCalled()
      expect(mockHealthService.checkRedisHealth).toHaveBeenCalled()
      expect(mockHealthService.checkKafkaHealth).toHaveBeenCalled()
    })
  })

  it('does not start polling when autoStart is false', () => {
    renderHook(() => useHealthMonitoring({ autoStart: false }))

    expect(mockHealthService.checkAllServices).not.toHaveBeenCalled()
  })

  it('fetches health data and updates state', async () => {
    const { result } = renderHook(() => useHealthMonitoring({ autoStart: false }))

    await act(async () => {
      await result.current.refreshNow()
    })

    expect(result.current.services).toHaveLength(2)
    expect(result.current.services[0].name).toBe('API Gateway')
    expect(result.current.lastUpdate).toBeInstanceOf(Date)
    expect(result.current.error).toBe(null)
  })

  it('handles errors gracefully', async () => {
    mockHealthService.checkAllServices.mockRejectedValueOnce(new Error('Network error'))

    const { result } = renderHook(() => useHealthMonitoring({ autoStart: false }))

    await act(async () => {
      await result.current.refreshNow()
    })

    expect(result.current.error).toBe('Network error')
    expect(result.current.services).toEqual([])
  })

  it('starts and stops polling correctly', async () => {
    const { result } = renderHook(() => useHealthMonitoring({ 
      autoStart: false, 
      pollingInterval: 1000 
    }))

    // Start polling
    act(() => {
      result.current.startPolling()
    })

    expect(result.current.isPolling).toBe(true)

    // Wait for initial fetch
    await waitFor(() => {
      expect(mockHealthService.checkAllServices).toHaveBeenCalled()
    })

    // Advance timer and check if polling continues
    vi.clearAllMocks()
    act(() => {
      vi.advanceTimersByTime(1000)
    })

    await waitFor(() => {
      expect(mockHealthService.checkAllServices).toHaveBeenCalled()
    })

    // Stop polling
    act(() => {
      result.current.stopPolling()
    })

    expect(result.current.isPolling).toBe(false)

    // Advance timer and ensure no more calls
    vi.clearAllMocks()
    act(() => {
      vi.advanceTimersByTime(1000)
    })

    expect(mockHealthService.checkAllServices).not.toHaveBeenCalled()
  })

  it('replaces Redis and Kafka entries with specialized health checks', async () => {
    mockHealthService.checkAllServices.mockResolvedValueOnce([
      {
        name: 'API Gateway',
        status: 'healthy',
        uptime: 99.5,
        responseTime: 100,
        instances: 1,
        lastChecked: new Date().toISOString()
      },
      {
        name: 'Redis Cache',
        status: 'warning', // This should be replaced
        uptime: 95.0,
        responseTime: 200,
        instances: 1,
        lastChecked: new Date().toISOString()
      },
      {
        name: 'Kafka Message Queue',
        status: 'critical', // This should be replaced
        uptime: 90.0,
        responseTime: 300,
        instances: 1,
        lastChecked: new Date().toISOString()
      }
    ])

    const { result } = renderHook(() => useHealthMonitoring({ autoStart: false }))

    await act(async () => {
      await result.current.refreshNow()
    })

    const redisService = result.current.services.find(s => s.name === 'Redis Cache')
    const kafkaService = result.current.services.find(s => s.name === 'Kafka Message Queue')

    // Should use specialized health check results, not the original ones
    expect(redisService?.status).toBe('healthy') // From checkRedisHealth
    expect(redisService?.responseTime).toBe(50) // From checkRedisHealth
    
    expect(kafkaService?.status).toBe('healthy') // From checkKafkaHealth
    expect(kafkaService?.responseTime).toBe(75) // From checkKafkaHealth
  })

  it('sets loading state during refresh', async () => {
    const { result } = renderHook(() => useHealthMonitoring({ autoStart: false }))

    const refreshPromise = act(async () => {
      const promise = result.current.refreshNow()
      expect(result.current.isLoading).toBe(true)
      await promise
    })

    await refreshPromise
    expect(result.current.isLoading).toBe(false)
  })

  it('cleans up interval on unmount', () => {
    const clearIntervalSpy = vi.spyOn(global, 'clearInterval')
    
    const { unmount } = renderHook(() => useHealthMonitoring({ pollingInterval: 1000 }))

    unmount()

    expect(clearIntervalSpy).toHaveBeenCalled()
  })
})