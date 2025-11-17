import { TrafficMetrics } from '../types'

export interface TrafficTimeSeriesData {
  timestamp: string
  requestsPerSecond: number
  averageLatency: number
  errorRate: number
}

export interface ServiceTrafficBreakdown {
  service: string
  requestCount: number
  percentage: number
  averageLatency: number
  errorRate: number
}

export interface TrafficPattern {
  timeWindow: string
  pattern: 'low' | 'normal' | 'high' | 'peak'
  requestsPerSecond: number
  confidence: number
}

class TrafficService {
  private baseUrl = 'http://localhost:8080/admin'

  async getTrafficMetrics(): Promise<TrafficMetrics> {
    try {
      const response = await fetch(`${this.baseUrl}/traffic/metrics`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
      })

      if (!response.ok) {
        throw new Error(`Failed to fetch traffic metrics: ${response.statusText}`)
      }

      const data = await response.json()
      return {
        totalRequests: data.total_requests,
        requestsPerSecond: data.requests_per_second,
        averageLatency: data.average_latency,
        errorRate: data.error_rate,
        topRoutes: data.top_routes.map((route: any) => ({
          route: route.route,
          count: route.count,
          averageLatency: route.average_latency
        }))
      }
    } catch (error) {
      console.error('Error fetching traffic metrics:', error)
      throw error
    }
  }

  async getTrafficTimeSeries(
    startTime: string,
    endTime: string,
    interval: '1m' | '5m' | '15m' | '1h' = '5m'
  ): Promise<TrafficTimeSeriesData[]> {
    try {
      const params = new URLSearchParams({
        startTime,
        endTime,
        interval
      })

      const response = await fetch(`${this.baseUrl}/traffic/timeseries?${params}`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
      })

      if (!response.ok) {
        throw new Error(`Failed to fetch traffic time series: ${response.statusText}`)
      }

      const data = await response.json()
      return data.timeseries.map((point: any) => ({
        timestamp: point.timestamp,
        requestsPerSecond: point.requests_per_second,
        averageLatency: point.average_latency,
        errorRate: point.error_rate
      }))
    } catch (error) {
      console.error('Error fetching traffic time series:', error)
      throw error
    }
  }

  async getServiceBreakdown(): Promise<ServiceTrafficBreakdown[]> {
    try {
      const response = await fetch(`${this.baseUrl}/traffic/services`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
      })

      if (!response.ok) {
        throw new Error(`Failed to fetch service breakdown: ${response.statusText}`)
      }

      const data = await response.json()
      return data.services.map((service: any) => ({
        service: service.service,
        requestCount: service.request_count,
        percentage: service.percentage,
        averageLatency: service.average_latency,
        errorRate: service.error_rate
      }))
    } catch (error) {
      console.error('Error fetching service breakdown:', error)
      throw error
    }
  }

  async getTrafficPatterns(): Promise<TrafficPattern[]> {
    try {
      const response = await fetch(`${this.baseUrl}/traffic/patterns`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
      })

      if (!response.ok) {
        throw new Error(`Failed to fetch traffic patterns: ${response.statusText}`)
      }

      const data = await response.json()
      return data.patterns.map((pattern: any) => ({
        timeWindow: pattern.time_window,
        pattern: pattern.pattern,
        requestsPerSecond: pattern.requests_per_second,
        confidence: pattern.confidence
      }))
    } catch (error) {
      console.error('Error fetching traffic patterns:', error)
      throw error
    }
  }

  // Mock data generators for development
  generateMockTrafficMetrics(): TrafficMetrics {
    return {
      totalRequests: Math.floor(Math.random() * 100000) + 50000,
      requestsPerSecond: Math.floor(Math.random() * 100) + 20,
      averageLatency: Math.floor(Math.random() * 200) + 50,
      errorRate: Math.random() * 5, // 0-5% error rate
      topRoutes: [
        { route: '/api/products', count: 15420, averageLatency: 45 },
        { route: '/api/users', count: 8930, averageLatency: 32 },
        { route: '/api/orders', count: 6750, averageLatency: 78 },
        { route: '/api/auth/login', count: 4320, averageLatency: 25 },
        { route: '/api/auth/register', count: 1890, averageLatency: 67 }
      ]
    }
  }

  generateMockTimeSeries(hours: number = 24): TrafficTimeSeriesData[] {
    const data: TrafficTimeSeriesData[] = []
    const now = new Date()
    const interval = 5 * 60 * 1000 // 5 minutes in milliseconds

    for (let i = 0; i < (hours * 60) / 5; i++) {
      const timestamp = new Date(now.getTime() - i * interval)
      
      // Simulate daily traffic patterns
      const hour = timestamp.getHours()
      let baseRps = 20
      
      // Higher traffic during business hours
      if (hour >= 9 && hour <= 17) {
        baseRps = 60 + Math.sin((hour - 9) / 8 * Math.PI) * 30
      } else if (hour >= 18 && hour <= 22) {
        baseRps = 40 + Math.random() * 20
      }

      data.push({
        timestamp: timestamp.toISOString(),
        requestsPerSecond: Math.max(1, baseRps + (Math.random() - 0.5) * 20),
        averageLatency: 50 + Math.random() * 100,
        errorRate: Math.random() * 3
      })
    }

    return data.reverse() // Chronological order
  }

  generateMockServiceBreakdown(): ServiceTrafficBreakdown[] {
    const services = [
      { name: 'User Service', base: 25 },
      { name: 'Product Service', base: 40 },
      { name: 'Order Service', base: 20 },
      { name: 'Auth Service', base: 15 }
    ]

    const total = services.reduce((sum, service) => sum + service.base, 0)

    return services.map(service => ({
      service: service.name,
      requestCount: Math.floor(Math.random() * 10000) + 5000,
      percentage: (service.base / total) * 100,
      averageLatency: Math.floor(Math.random() * 100) + 30,
      errorRate: Math.random() * 2
    }))
  }

  generateMockTrafficPatterns(): TrafficPattern[] {
    const patterns: TrafficPattern[] = []
    const now = new Date()

    // Generate patterns for the last 24 hours in 4-hour windows
    for (let i = 0; i < 6; i++) {
      const windowStart = new Date(now.getTime() - (i + 1) * 4 * 60 * 60 * 1000)
      const windowEnd = new Date(now.getTime() - i * 4 * 60 * 60 * 1000)
      
      const hour = windowStart.getHours()
      let pattern: 'low' | 'normal' | 'high' | 'peak'
      let rps: number

      if (hour >= 2 && hour <= 6) {
        pattern = 'low'
        rps = 10 + Math.random() * 10
      } else if (hour >= 9 && hour <= 11 || hour >= 14 && hour <= 16) {
        pattern = 'peak'
        rps = 80 + Math.random() * 40
      } else if (hour >= 12 && hour <= 13 || hour >= 19 && hour <= 21) {
        pattern = 'high'
        rps = 50 + Math.random() * 30
      } else {
        pattern = 'normal'
        rps = 25 + Math.random() * 25
      }

      patterns.push({
        timeWindow: `${windowStart.toLocaleTimeString()} - ${windowEnd.toLocaleTimeString()}`,
        pattern,
        requestsPerSecond: rps,
        confidence: 0.7 + Math.random() * 0.3
      })
    }

    return patterns.reverse()
  }
}

export const trafficService = new TrafficService()
export default trafficService