import React from 'react'
import { GatewayRequest } from '../../types'
import { LogsSortOptions } from '../../services/logsService'

interface LogsTableProps {
  logs: GatewayRequest[]
  loading: boolean
  sort: LogsSortOptions
  onSort: (sort: LogsSortOptions) => void
  onLoadMore?: () => void
  hasMore?: boolean
}

const LogsTable: React.FC<LogsTableProps> = ({
  logs,
  loading,
  sort,
  onSort,
  onLoadMore,
  hasMore
}) => {
  const getStatusColor = (status: number) => {
    if (status >= 200 && status < 300) return 'text-green-600 bg-green-100'
    if (status >= 300 && status < 400) return 'text-blue-600 bg-blue-100'
    if (status >= 400 && status < 500) return 'text-yellow-600 bg-yellow-100'
    return 'text-red-600 bg-red-100'
  }

  const getMethodColor = (method: string) => {
    switch (method) {
      case 'GET': return 'text-blue-600 bg-blue-100'
      case 'POST': return 'text-green-600 bg-green-100'
      case 'PUT': return 'text-yellow-600 bg-yellow-100'
      case 'DELETE': return 'text-red-600 bg-red-100'
      default: return 'text-gray-600 bg-gray-100'
    }
  }

  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleString()
  }

  const formatLatency = (latency: number) => {
    if (latency < 100) return `${latency}ms`
    if (latency < 1000) return `${latency}ms`
    return `${(latency / 1000).toFixed(2)}s`
  }

  const handleSort = (field: keyof GatewayRequest) => {
    const direction = sort.field === field && sort.direction === 'asc' ? 'desc' : 'asc'
    onSort({ field, direction })
  }

  const SortIcon: React.FC<{ field: keyof GatewayRequest }> = ({ field }) => {
    if (sort.field !== field) {
      return <span className="text-gray-400">↕</span>
    }
    return sort.direction === 'asc' ? <span className="text-blue-600">↑</span> : <span className="text-blue-600">↓</span>
  }

  return (
    <div className="bg-white shadow rounded-lg overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                onClick={() => handleSort('timestamp')}
              >
                <div className="flex items-center space-x-1">
                  <span>Timestamp</span>
                  <SortIcon field="timestamp" />
                </div>
              </th>
              <th 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                onClick={() => handleSort('method')}
              >
                <div className="flex items-center space-x-1">
                  <span>Method</span>
                  <SortIcon field="method" />
                </div>
              </th>
              <th 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                onClick={() => handleSort('route')}
              >
                <div className="flex items-center space-x-1">
                  <span>Route</span>
                  <SortIcon field="route" />
                </div>
              </th>
              <th 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                onClick={() => handleSort('status')}
              >
                <div className="flex items-center space-x-1">
                  <span>Status</span>
                  <SortIcon field="status" />
                </div>
              </th>
              <th 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                onClick={() => handleSort('latency')}
              >
                <div className="flex items-center space-x-1">
                  <span>Latency</span>
                  <SortIcon field="latency" />
                </div>
              </th>
              <th 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                onClick={() => handleSort('ip')}
              >
                <div className="flex items-center space-x-1">
                  <span>IP Address</span>
                  <SortIcon field="ip" />
                </div>
              </th>
              <th 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                onClick={() => handleSort('userId')}
              >
                <div className="flex items-center space-x-1">
                  <span>User ID</span>
                  <SortIcon field="userId" />
                </div>
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {logs.map((log, index) => (
              <tr key={log.requestId || index} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {formatTimestamp(log.timestamp)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getMethodColor(log.method)}`}>
                    {log.method}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-mono">
                  {log.route}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(log.status)}`}>
                    {log.status}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  <span className={log.latency > 1000 ? 'text-red-600 font-semibold' : log.latency > 500 ? 'text-yellow-600' : 'text-green-600'}>
                    {formatLatency(log.latency)}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-mono">
                  {log.ip}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {log.userId ? (
                    <span className="text-blue-600 font-mono">{log.userId}</span>
                  ) : (
                    <span className="text-gray-400 italic">Anonymous</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {loading && (
        <div className="flex justify-center py-4">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
        </div>
      )}

      {!loading && logs.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          No request logs found
        </div>
      )}

      {hasMore && !loading && (
        <div className="text-center py-4 border-t border-gray-200">
          <button
            onClick={onLoadMore}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-blue-600 bg-blue-100 hover:bg-blue-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            Load More
          </button>
        </div>
      )}
    </div>
  )
}

export default LogsTable