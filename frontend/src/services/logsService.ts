import { GatewayRequest } from '../types'

export interface LogsFilter {
  startDate?: string
  endDate?: string
  route?: string
  method?: string
  status?: number
  userId?: string
  ip?: string
  minLatency?: number
  maxLatency?: number
}

export interface LogsResponse {
  requests: GatewayRequest[]
  totalCount: number
  page: number
  pageSize: number
  hasMore: boolean
}

export interface LogsSortOptions {
  field: keyof GatewayRequest
  direction: 'asc' | 'desc'
}

class LogsService {
  private baseUrl = 'http://localhost:8080/admin'

  async getRequestLogs(
    page: number = 1,
    pageSize: number = 50,
    filter?: LogsFilter,
    sort?: LogsSortOptions
  ): Promise<LogsResponse> {
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        pageSize: pageSize.toString()
      })

      if (filter) {
        Object.entries(filter).forEach(([key, value]) => {
          if (value !== undefined && value !== null && value !== '') {
            params.append(key, value.toString())
          }
        })
      }

      if (sort) {
        params.append('sortField', sort.field)
        params.append('sortDirection', sort.direction)
      }

      const response = await fetch(`${this.baseUrl}/logs?${params}`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
      })

      if (!response.ok) {
        throw new Error(`Failed to fetch request logs: ${response.statusText}`)
      }

      const data = await response.json()
      return {
        requests: data.requests.map((req: any) => ({
          timestamp: req.timestamp,
          ip: req.ip,
          userId: req.user_id,
          route: req.route,
          method: req.method,
          status: req.status,
          latency: req.latency_ms,
          userAgent: req.user_agent,
          requestId: req.request_id
        })),
        totalCount: data.total_count,
        page: data.page,
        pageSize: data.page_size,
        hasMore: data.has_more
      }
    } catch (error) {
      console.error('Error fetching request logs:', error)
      throw error
    }
  }

  async getRecentLogs(limit: number = 100): Promise<GatewayRequest[]> {
    try {
      const response = await fetch(`${this.baseUrl}/logs/recent?limit=${limit}`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
      })

      if (!response.ok) {
        throw new Error(`Failed to fetch recent logs: ${response.statusText}`)
      }

      const data = await response.json()
      return data.requests.map((req: any) => ({
        timestamp: req.timestamp,
        ip: req.ip,
        userId: req.user_id,
        route: req.route,
        method: req.method,
        status: req.status,
        latency: req.latency_ms,
        userAgent: req.user_agent,
        requestId: req.request_id
      }))
    } catch (error) {
      console.error('Error fetching recent logs:', error)
      throw error
    }
  }

  async getLogStatistics(): Promise<{
    totalRequests: number
    requestsLast24h: number
    averageLatency: number
    errorRate: number
    topRoutes: Array<{ route: string; count: number; averageLatency: number }>
    topIPs: Array<{ ip: string; count: number }>
    statusCodeDistribution: Array<{ status: number; count: number; percentage: number }>
  }> {
    try {
      const response = await fetch(`${this.baseUrl}/logs/statistics`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
      })

      if (!response.ok) {
        throw new Error(`Failed to fetch log statistics: ${response.statusText}`)
      }

      const data = await response.json()
      return {
        totalRequests: data.total_requests,
        requestsLast24h: data.requests_last_24h,
        averageLatency: data.average_latency,
        errorRate: data.error_rate,
        topRoutes: data.top_routes.map((route: any) => ({
          route: route.route,
          count: route.count,
          averageLatency: route.average_latency
        })),
        topIPs: data.top_ips.map((ip: any) => ({
          ip: ip.ip,
          count: ip.count
        })),
        statusCodeDistribution: data.status_code_distribution.map((status: any) => ({
          status: status.status,
          count: status.count,
          percentage: status.percentage
        }))
      }
    } catch (error) {
      console.error('Error fetching log statistics:', error)
      throw error
    }
  }

  // Mock data for development when backend is not available
  generateMockLogs(count: number = 50): GatewayRequest[] {
    const routes = ['/api/users', '/api/products', '/api/orders', '/api/auth/login', '/api/auth/register']
    const methods = ['GET', 'POST', 'PUT', 'DELETE']
    const statuses = [200, 201, 400, 401, 404, 500]
    const ips = ['192.168.1.1', '10.0.0.1', '203.0.113.5', '198.51.100.3', '172.16.0.1']
    const userIds = ['user-123', 'user-456', 'user-789', null, null] // Some requests without user

    const logs: GatewayRequest[] = []
    const now = new Date()

    for (let i = 0; i < count; i++) {
      const timestamp = new Date(now.getTime() - Math.random() * 24 * 60 * 60 * 1000) // Last 24 hours
      logs.push({
        timestamp: timestamp.toISOString(),
        ip: ips[Math.floor(Math.random() * ips.length)],
        userId: userIds[Math.floor(Math.random() * userIds.length)] || undefined,
        route: routes[Math.floor(Math.random() * routes.length)],
        method: methods[Math.floor(Math.random() * methods.length)],
        status: statuses[Math.floor(Math.random() * statuses.length)],
        latency: Math.floor(Math.random() * 1000) + 10, // 10-1010ms
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        requestId: `req-${Math.random().toString(36).substr(2, 9)}`
      })
    }

    return logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
  }
}

export const logsService = new LogsService()
export default logsService