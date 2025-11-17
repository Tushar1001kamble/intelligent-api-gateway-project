import React from 'react'
import { motion } from 'framer-motion'
import Button from './Button'
import { useRealTime } from '../../contexts/RealTimeContext'

const RefreshButton = ({ 
  size = 'sm', 
  variant = 'outline',
  className = '',
  onRefresh,
  dataKey,
  showLabel = true,
  ...props 
}) => {
  const { manualRefresh, refreshData, refreshCooldown, isAnyLoading } = useRealTime()

  const handleRefresh = async () => {
    if (onRefresh) {
      await onRefresh()
    } else if (dataKey) {
      await refreshData(dataKey)
    } else {
      await manualRefresh()
    }
  }

  const isLoading = isAnyLoading || refreshCooldown

  return (
    <Button
      onClick={handleRefresh}
      size={size}
      variant={variant}
      disabled={isLoading}
      className={`${className} ${isLoading ? 'cursor-not-allowed' : ''}`}
      icon={
        <motion.svg
          className="w-4 h-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          animate={isLoading ? { rotate: 360 } : { rotate: 0 }}
          transition={{
            duration: 1,
            repeat: isLoading ? Infinity : 0,
            ease: "linear"
          }}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
          />
        </motion.svg>
      }
      {...props}
    >
      {showLabel && (isLoading ? 'Refreshing...' : 'Refresh')}
    </Button>
  )
}

export default RefreshButton