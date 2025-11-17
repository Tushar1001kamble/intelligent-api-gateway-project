import React, { useState } from 'react'
import { LogsFilter } from '../../services/logsService'

interface LogsFilterProps {
  filter: LogsFilter
  onFilterChange: (filter: LogsFilter) => void
  onClearFilter: () => void
}

const LogsFilterComponent: React.FC<LogsFilterProps> = ({
  filter,
  onFilterChange,
  onClearFilter
}) => {
  const [isExpanded, setIsExpanded] = useState(false)
  const [localFilter, setLocalFilter] = useState<LogsFilter>(filter)

  const handleInputChange = (field: keyof LogsFilter, value: string | number) => {
    const newFilter = { ...localFilter, [field]: value === '' ? undefined : value }
    setLocalFilter(newFilter)
  }

  const applyFilter = () => {
    onFilterChange(localFilter)
  }

  const clearFilter = () => {
    setLocalFilter({})
    onClearFilter()
  }

  const hasActiveFilters = Object.values(filter).some(value => value !== undefined && value !== '')

  return (
    <div className="bg-white shadow rounded-lg p-4 mb-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <h3 className="text-lg font-medium text-gray-900">Filter Logs</h3>
          {hasActiveFilters && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
              {Object.values(filter).filter(v => v !== undefined && v !== '').length} active
            </span>
          )}
        </div>
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
        >
          {isExpanded ? 'Hide Filters' : 'Show Filters'}
          <svg
            className={`ml-2 h-4 w-4 transform transition-transform ${isExpanded ? 'rotate-180' : ''}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
      </div>

      {isExpanded && (
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Date Range */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
            <input
              type="datetime-local"
              value={localFilter.startDate || ''}
              onChange={(e) => handleInputChange('startDate', e.target.value)}
              className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
            <input
              type="datetime-local"
              value={localFilter.endDate || ''}
              onChange={(e) => handleInputChange('endDate', e.target.value)}
              className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            />
          </div>

          {/* Route */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Route</label>
            <input
              type="text"
              placeholder="/api/users"
              value={localFilter.route || ''}
              onChange={(e) => handleInputChange('route', e.target.value)}
              className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            />
          </div>

          {/* Method */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Method</label>
            <select
              value={localFilter.method || ''}
              onChange={(e) => handleInputChange('method', e.target.value)}
              className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            >
              <option value="">All Methods</option>
              <option value="GET">GET</option>
              <option value="POST">POST</option>
              <option value="PUT">PUT</option>
              <option value="DELETE">DELETE</option>
              <option value="PATCH">PATCH</option>
            </select>
          </div>

          {/* Status Code */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Status Code</label>
            <select
              value={localFilter.status || ''}
              onChange={(e) => handleInputChange('status', e.target.value ? parseInt(e.target.value) : '')}
              className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            >
              <option value="">All Status Codes</option>
              <option value="200">200 - OK</option>
              <option value="201">201 - Created</option>
              <option value="400">400 - Bad Request</option>
              <option value="401">401 - Unauthorized</option>
              <option value="403">403 - Forbidden</option>
              <option value="404">404 - Not Found</option>
              <option value="429">429 - Too Many Requests</option>
              <option value="500">500 - Internal Server Error</option>
            </select>
          </div>

          {/* User ID */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">User ID</label>
            <input
              type="text"
              placeholder="user-123"
              value={localFilter.userId || ''}
              onChange={(e) => handleInputChange('userId', e.target.value)}
              className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            />
          </div>

          {/* IP Address */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">IP Address</label>
            <input
              type="text"
              placeholder="192.168.1.1"
              value={localFilter.ip || ''}
              onChange={(e) => handleInputChange('ip', e.target.value)}
              className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            />
          </div>

          {/* Latency Range */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Min Latency (ms)</label>
            <input
              type="number"
              placeholder="0"
              value={localFilter.minLatency || ''}
              onChange={(e) => handleInputChange('minLatency', e.target.value ? parseInt(e.target.value) : '')}
              className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Max Latency (ms)</label>
            <input
              type="number"
              placeholder="1000"
              value={localFilter.maxLatency || ''}
              onChange={(e) => handleInputChange('maxLatency', e.target.value ? parseInt(e.target.value) : '')}
              className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-end space-x-2">
            <button
              onClick={applyFilter}
              className="flex-1 inline-flex justify-center items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              Apply Filter
            </button>
            <button
              onClick={clearFilter}
              className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              Clear
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default LogsFilterComponent