import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { healthService } from '../healthService'

// Mock fetch globally
const mockFetch = vi.fn()
global.fetch = mockFetch

describe('HealthService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Mock AbortSignal.timeout
    global.AbortSignal = {
      timeout: vi.fn(() => ({} as AbortSignal))
    } as any
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('checkServiceHealth', () => {
    it('returns healthy status for successful response', async () => {
      const mockService = {
        name: 'Test Service',
        url: 'http://localhost:8080/health',
        expectedInstances: 1
      }

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ status: 'UP' })
      })

      const result = await healthService.checkServiceHealth(mockService)

      expect(result.name).toBe('Test Service')
      expect(result.status).toBe('healthy')
      expect(result.instances).toBe(1)
      expect(typeof result.responseTime).toBe('number')
      expect(typeof result.uptime).toBe('number')
      expect(result.lastChecked).toBeDefined()
    })

    it('returns critical status for failed response', async () => {
      const mockService = {
        name: 'Test Service',
        url: 'http://localhost:8080/health',
        expectedInstances: 1
      }

      mockFetch.mockRejectedValueOnce(new Error('Network error'))

      const result = await healthService.checkServiceHealth(mockService)

      expect(result.status).toBe('critical')
      expect(typeof result.responseTime).toBe('number')
    })

    it('returns warning status for OUT_OF_SERVICE', async () => {
      const mockService = {
        name: 'Test Service',
        url: 'http://localhost:8080/health',
        expectedInstances: 1
      }

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ status: 'OUT_OF_SERVICE' })
      })

      const result = await healthService.checkServiceHealth(mockService)

      expect(result.status).toBe('warning')
    })

    it('returns critical status for DOWN status', async () => {
      const mockService = {
        name: 'Test Service',
        url: 'http://localhost:8080/health',
        expectedInstances: 1
      }

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ status: 'DOWN' })
      })

      const result = await healthService.checkServiceHealth(mockService)

      expect(result.status).toBe('critical')
    })

    it('handles non-ok HTTP responses', async () => {
      const mockService = {
        name: 'Test Service',
        url: 'http://localhost:8080/health',
        expectedInstances: 1
      }

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500
      })

      const result = await healthService.checkServiceHealth(mockService)

      expect(result.status).toBe('critical')
    })
  })

  describe('checkAllServices', () => {
    it('checks all configured services', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({ status: 'UP' })
      })

      const results = await healthService.checkAllServices()

      expect(results).toHaveLength(7) // 7 services configured
      expect(results.every(result => result.name)).toBe(true)
      expect(results.every(result => typeof result.status === 'string')).toBe(true)
    })

    it('handles individual service failures gracefully', async () => {
      // First call succeeds, second fails
      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ status: 'UP' })
        })
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValue({
          ok: true,
          json: async () => ({ status: 'UP' })
        })

      const results = await healthService.checkAllServices()

      expect(results).toHaveLength(7)
      // Should still return results for all services, even if some fail
      expect(results.every(result => result.name)).toBe(true)
    })
  })

  describe('checkRedisHealth', () => {
    it('returns healthy status when Redis component is UP', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          status: 'UP',
          components: {
            redis: { status: 'UP' }
          }
        })
      })

      const result = await healthService.checkRedisHealth()

      expect(result.name).toBe('Redis Cache')
      expect(result.status).toBe('healthy')
    })

    it('returns critical status when Redis component is DOWN', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          status: 'UP',
          components: {
            redis: { status: 'DOWN' }
          }
        })
      })

      const result = await healthService.checkRedisHealth()

      expect(result.status).toBe('critical')
    })

    it('returns warning status when Redis component is missing', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          status: 'UP',
          components: {}
        })
      })

      const result = await healthService.checkRedisHealth()

      expect(result.status).toBe('warning')
    })
  })

  describe('checkKafkaHealth', () => {
    it('returns healthy status when Kafka component is UP', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          status: 'UP',
          components: {
            kafka: { status: 'UP' }
          }
        })
      })

      const result = await healthService.checkKafkaHealth()

      expect(result.name).toBe('Kafka Message Queue')
      expect(result.status).toBe('healthy')
    })

    it('returns critical status when Kafka component is DOWN', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          status: 'UP',
          components: {
            kafka: { status: 'DOWN' }
          }
        })
      })

      const result = await healthService.checkKafkaHealth()

      expect(result.status).toBe('critical')
    })

    it('handles network errors gracefully', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'))

      const result = await healthService.checkKafkaHealth()

      expect(result.status).toBe('critical')
      expect(result.responseTime).toBe(5000)
      expect(result.instances).toBe(0)
    })
  })
})