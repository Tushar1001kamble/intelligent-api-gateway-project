import React from 'react'
import { motion } from 'framer-motion'
import ServiceHealthCard from '../components/ServiceHealth/ServiceHealthCard'
import { useHealthMonitoring } from '../hooks/useHealthMonitoring'
import LoadingSpinner from '../components/shared/LoadingSpinner'

const ServiceHealth: React.FC = () => {
  const {
    services,
    isLoading,
    error,
    lastUpdate,
    refreshNow,
    isPolling,
    startPolling,
    stopPolling
  } = useHealthMonitoring({
    pollingInterval: 3000, // 3 seconds
    autoStart: true
  })

  const getOverallStatus = () => {
    if (services.length === 0) return 'unknown'
    
    const criticalCount = services.filter(s => s.status === 'critical').length
    const warningCount = services.filter(s => s.status === 'warning').length
    
    if (criticalCount > 0) return 'critical'
    if (warningCount > 0) return 'warning'
    return 'healthy'
  }

  const getOverallStatusColor = (status: string) => {
    switch (status) {
      case 'healthy':
        return 'text-green-600 bg-green-50 border-green-200'
      case 'warning':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200'
      case 'critical':
        return 'text-red-600 bg-red-50 border-red-200'
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200'
    }
  }

  const formatLastUpdate = (date: Date | null) => {
    if (!date) return 'Never'
    return date.toLocaleTimeString()
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Service Health</h1>
          <p className="mt-1 text-sm text-gray-500">
            Monitor the health and performance of all system components
          </p>
        </div>
        
        <div className="flex items-center space-x-4">
          <button
            onClick={refreshNow}
            disabled={isLoading}
            className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
          >
            {isLoading ? (
              <LoadingSpinner size="sm" className="mr-2" />
            ) : (
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            )}
            Refresh
          </button>
          
          <button
            onClick={isPolling ? stopPolling : startPolling}
            className={`inline-flex items-center px-3 py-2 border shadow-sm text-sm leading-4 font-medium rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 ${
              isPolling
                ? 'border-red-300 text-red-700 bg-red-50 hover:bg-red-100'
                : 'border-green-300 text-green-700 bg-green-50 hover:bg-green-100'
            }`}
          >
            <div className={`w-2 h-2 rounded-full mr-2 ${isPolling ? 'bg-red-500' : 'bg-gray-400'}`} />
            {isPolling ? 'Stop Monitoring' : 'Start Monitoring'}
          </button>
        </div>
      </div>

      {/* Overall Status */}
      <div className={`rounded-lg border p-4 ${getOverallStatusColor(getOverallStatus())}`}>
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold capitalize">
              System Status: {getOverallStatus()}
            </h3>
            <p className="text-sm opacity-75">
              {services.filter(s => s.status === 'healthy').length} of {services.length} services healthy
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm opacity-75">Last updated</p>
            <p className="font-medium">{formatLastUpdate(lastUpdate)}</p>
          </div>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="rounded-md bg-red-50 p-4 border border-red-200">
          <div className="flex">
            <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">
                Health Check Error
              </h3>
              <p className="mt-1 text-sm text-red-700">{error}</p>
            </div>
          </div>
        </div>
      )}

      {/* Service Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {services.length > 0 ? (
          services.map((service, index) => (
            <ServiceHealthCard
              key={service.name}
              service={service}
              index={index}
            />
          ))
        ) : (
          <div className="col-span-full flex items-center justify-center py-12">
            <div className="text-center">
              <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <h3 className="mt-2 text-sm font-medium text-gray-900">No services found</h3>
              <p className="mt-1 text-sm text-gray-500">
                {isLoading ? 'Loading service health data...' : 'Click refresh to check service health'}
              </p>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  )
}

export default ServiceHealth