import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { useLogs } from '../hooks/useLogs'
import LogsTable from '../components/Logs/LogsTable'
import LogsFilter from '../components/Logs/LogsFilter'
import LogsStatistics from '../components/Logs/LogsStatistics'

const Logs: React.FC = () => {
  const [realTimeEnabled, setRealTimeEnabled] = useState(true)
  
  const {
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
  } = useLogs({
    pageSize: 50,
    autoRefresh: realTimeEnabled,
    refreshInterval: 10000, // 10 seconds
    useMockData: true // Use mock data for development
  })

  const handleLoadMore = () => {
    loadPage(currentPage + 1)
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Request Logs</h1>
          <p className="mt-1 text-sm text-gray-500">
            View and filter detailed request logs from the API Gateway
          </p>
        </div>
        
        <div className="flex items-center space-x-4">
          {/* Real-time toggle */}
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700">Real-time</label>
            <button
              onClick={() => setRealTimeEnabled(!realTimeEnabled)}
              className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                realTimeEnabled ? 'bg-blue-600' : 'bg-gray-200'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                  realTimeEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Refresh button */}
          <button
            onClick={refresh}
            disabled={loading}
            className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
          >
            <svg
              className={`-ml-1 mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
            Refresh
          </button>
        </div>
      </div>

      {/* Error message */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">Error loading logs</h3>
              <div className="mt-2 text-sm text-red-700">{error}</div>
            </div>
          </div>
        </div>
      )}

      {/* Statistics */}
      <LogsStatistics statistics={statistics} loading={loading && !statistics} />

      {/* Filter */}
      <LogsFilter
        filter={filter}
        onFilterChange={setFilter}
        onClearFilter={clearFilter}
      />

      {/* Logs Table */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="text-sm text-gray-700">
            {totalCount > 0 && (
              <>
                Showing {logs.length} of {totalCount.toLocaleString()} requests
                {Object.keys(filter).length > 0 && ' (filtered)'}
              </>
            )}
          </div>
          {realTimeEnabled && (
            <div className="flex items-center space-x-2 text-sm text-green-600">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span>Live updates enabled</span>
            </div>
          )}
        </div>

        <LogsTable
          logs={logs}
          loading={loading}
          sort={sort}
          onSort={setSort}
          onLoadMore={handleLoadMore}
          hasMore={hasMore}
        />
      </div>
    </motion.div>
  )
}

export default Logs