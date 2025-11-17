import { useState, useEffect, useCallback } from 'react'
import { GatewayRequest } from '../types'
import { logsService, LogsFilter, LogsSortOptions } from '../services/logsService'

export interface UseLogsOptions {
  pageSize?: number
  autoRefresh?: boolean
  refreshInterval?: number
  useMockData?: boolean
}

export interface UseLogsReturn {
  logs: GatewayRequest[]
  totalCount: number
  currentPage: number
  hasMore: boolean
  loading: boolean
  error: string | null
  statistics: {
    totalRequests: number
    requestsLast24h: number
    averageLatency: number
    errorRate: number
    topRoutes: Array<{ route: string; count: number; averageLatency: number }>
    topIPs: Array<{ ip: string; count: number }>
    statusCodeDistribution: Array<{ status: number; count: number; percentage: number }>
  } | null
  filter: LogsFilter
  sort: LogsSortOptions
  setFilter: (filter: LogsFilter) => void
  setSort: (sort: LogsSortOptions) => void
  loadPage: (page: number) => void
  refresh: () => void
  clearFilter: () => void
}

export const useLogs = (options: UseLogsOptions = {}): UseLogsReturn => {
  const {
    pageSize = 50,
    autoRefresh = true,
    refreshInterval = 30000, // 30 seconds
    useMockData = false
  } = options

  const [logs, setLogs] = useState<GatewayRequest[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [statistics, setStatistics] = useState<UseLogsReturn['statistics']>(null)
  
  const [filter, setFilter] = useState<LogsFilter>({})
  const [sort, setSort] = useState<LogsSortOptions>({
    field: 'timestamp',
    direction: 'desc'
  })

  const fetchLogs = useCallback(async (page: number = 1, resetData: boolean = false) => {
    setLoading(true)
    setError(null)

    try {
      if (useMockData) {
        // Use mock data for development
        const mockLogs = logsService.generateMockLogs(pageSize)
        setLogs(resetData ? mockLogs : [...logs, ...mockLogs])
        setTotalCount(1000) // Mock total
        setHasMore(page * pageSize < 1000)
      } else {
        const response = await logsService.getRequestLogs(page, pageSize, filter, sort)
        setLogs(resetData ? response.requests : [...logs, ...response.requests])
        setTotalCount(response.totalCount)
        setHasMore(response.hasMore)
      }
      
      setCurrentPage(page)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch logs')
      console.error('Error fetching logs:', err)
    } finally {
      setLoading(false)
    }
  }, [filter, sort, pageSize, useMockData, logs])

  const fetchStatistics = useCallback(async () => {
    try {
      if (useMockData) {
        // Mock statistics
        setStatistics({
          totalRequests: 45678,
          requestsLast24h: 12345,
          averageLatency: 156,
          errorRate: 2.3,
          topRoutes: [
            { route: '/api/products', count: 15420, averageLatency: 45 },
            { route: '/api/users', count: 8930, averageLatency: 32 },
            { route: '/api/orders', count: 6750, averageLatency: 78 }
          ],
          topIPs: [
            { ip: '192.168.1.1', count: 1234 },
            { ip: '10.0.0.1', count: 987 },
            { ip: '203.0.113.5', count: 654 }
          ],
          statusCodeDistribution: [
            { status: 200, count: 38542, percentage: 84.4 },
            { status: 404, count: 3456, percentage: 7.6 },
            { status: 401, count: 2345, percentage: 5.1 },
            { status: 500, count: 1335, percentage: 2.9 }
          ]
        })
      } else {
        const stats = await logsService.getLogStatistics()
        setStatistics(stats)
      }
    } catch (err) {
      console.error('Error fetching statistics:', err)
    }
  }, [useMockData])

  const loadPage = useCallback((page: number) => {
    fetchLogs(page, page === 1)
  }, [fetchLogs])

  const refresh = useCallback(() => {
    fetchLogs(1, true)
    fetchStatistics()
  }, [fetchLogs, fetchStatistics])

  const clearFilter = useCallback(() => {
    setFilter({})
    setCurrentPage(1)
  }, [])

  // Initial load
  useEffect(() => {
    refresh()
  }, []) // Only run on mount

  // Reload when filter or sort changes
  useEffect(() => {
    if (Object.keys(filter).length > 0 || sort.field !== 'timestamp' || sort.direction !== 'desc') {
      fetchLogs(1, true)
    }
  }, [filter, sort])

  // Auto-refresh
  useEffect(() => {
    if (!autoRefresh) return

    const interval = setInterval(() => {
      if (!loading) {
        refresh()
      }
    }, refreshInterval)

    return () => clearInterval(interval)
  }, [autoRefresh, refreshInterval, loading, refresh])

  return {
    logs,
    totalCount,
    currentPage,
    hasMore,
    loading,
    error,
    statistics,
    filter,
    sort,
    setFilter,
    setSort,
    loadPage,
    refresh,
    clearFilter
  }
}