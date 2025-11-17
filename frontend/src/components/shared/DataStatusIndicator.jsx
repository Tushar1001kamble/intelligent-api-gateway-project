import React from 'react'
import { motion } from 'framer-motion'
import { useRealTime } from '../../contexts/RealTimeContext'

const DataStatusIndicator = ({ 
  dataKey, 
  showDetails = false, 
  className = '',
  size = 'sm' 
}) => {
  const { getSystemStatus, isOnline, pollingEnabled } = useRealTime()
  
  const systemStatus = getSystemStatus()
  const dataStatus = dataKey ? systemStatus.dataStatus[dataKey] : null

  const getStatusColor = () => {
    if (!isOnline) return 'bg-gray-400'
    if (dataStatus?.isError) return 'bg-red-400'
    if (dataStatus?.isLoading) return 'bg-yellow-400'
    if (pollingEnabled) return 'bg-green-400'
    return 'bg-blue-400'
  }

  const getStatusText = () => {
    if (!isOnline) return 'Offline'
    if (dataStatus?.isError) return 'Error'
    if (dataStatus?.isLoading) return 'Loading'
    if (pollingEnabled) return 'Live'
    return 'Paused'
  }

  const getLastUpdated = () => {
    if (!dataStatus?.lastUpdated) return 'Never'
    const now = Date.now()
    const diff = now - dataStatus.lastUpdated
    
    if (diff < 60000) return `${Math.floor(diff / 1000)}s ago`
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`
    return `${Math.floor(diff / 3600000)}h ago`
  }

  const sizeClasses = {
    xs: 'w-2 h-2',
    sm: 'w-3 h-3',
    md: 'w-4 h-4',
    lg: 'w-5 h-5'
  }

  return (
    <div className={`flex items-center space-x-2 ${className}`}>
      <motion.div
        className={`${sizeClasses[size]} rounded-full ${getStatusColor()}`}
        animate={pollingEnabled && !dataStatus?.isError ? {
          scale: [1, 1.2, 1],
          opacity: [1, 0.7, 1]
        } : {}}
        transition={{
          duration: 2,
          repeat: Infinity,
          ease: "easeInOut"
        }}
      />
      
      {showDetails && (
        <div className="flex flex-col text-xs text-gray-600">
          <span className="font-medium">{getStatusText()}</span>
          {dataStatus && (
            <span className="text-gray-400">
              Updated {getLastUpdated()}
            </span>
          )}
        </div>
      )}
    </div>
  )
}

export default DataStatusIndicator