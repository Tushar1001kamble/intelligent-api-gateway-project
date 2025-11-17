import React from 'react'
import { RateLimitMetrics } from '../../types'
import LoadingSpinner from '../shared/LoadingSpinner'

interface CurrentLimitsCardProps {
  currentLimits: { defaultIpLimitPerMinute: number; defaultUserLimitPerMinute: number } | null
  metrics: RateLimitMetrics | null
  loading: boolean
}

const CurrentLimitsCard: React.FC<CurrentLimitsCardProps> = ({ currentLimits, metrics, loading }) => {
  if (loading) {
    return (
      <div className="bg-white shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Current Rate Limits</h3>
        <div className="flex items-center justify-center h-32">
          <LoadingSpinner size="md" />
        </div>
      </div>
    )
  }

  const ipLimit = metrics?.currentLimits.ipLimitPerMinute || currentLimits?.defaultIpLimitPerMinute || 60
  const userLimit = metrics?.currentLimits.userLimitPerMinute || currentLimits?.defaultUserLimitPerMinute || 120

  const getChangeIndicator = (hasChanged: boolean, changePercentage: number) => {
    if (!hasChanged) return null
    
    const isIncrease = changePercentage > 0
    const color = isIncrease ? 'text-green-600' : 'text-red-600'
    const arrow = isIncrease ? '↗' : '↘'
    
    return (
      <span className={`text-xs ${color} ml-2`}>
        {arrow} {Math.abs(changePercentage).toFixed(1)}%
      </span>
    )
  }

  return (
    <div className="bg-white shadow rounded-lg p-6">
      <h3 className="text-lg font-medium text-gray-900 mb-4">Current Rate Limits</h3>
      <div className="space-y-4">
        <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
          <div>
            <h4 className="font-medium text-gray-900">Per IP Limit</h4>
            <p className="text-sm text-gray-500">Requests per minute per IP address</p>
            {metrics?.ipHistory.updatedAt && (
              <p className="text-xs text-gray-400 mt-1">
                Last updated: {new Date(metrics.ipHistory.updatedAt).toLocaleString()}
              </p>
            )}
          </div>
          <div className="text-right">
            <div className="flex items-center">
              <span className="text-2xl font-bold text-blue-600">{ipLimit}</span>
              {metrics?.ipHistory && getChangeIndicator(metrics.ipHistory.hasChanged, metrics.ipHistory.changePercentage)}
            </div>
            <p className="text-sm text-gray-500">req/min</p>
            {metrics?.ipHistory.hasChanged && (
              <p className="text-xs text-gray-400">
                Previous: {metrics.ipHistory.previousLimit}
              </p>
            )}
          </div>
        </div>
        
        <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
          <div>
            <h4 className="font-medium text-gray-900">Per User Limit</h4>
            <p className="text-sm text-gray-500">Requests per minute per authenticated user</p>
            {metrics?.userHistory.updatedAt && (
              <p className="text-xs text-gray-400 mt-1">
                Last updated: {new Date(metrics.userHistory.updatedAt).toLocaleString()}
              </p>
            )}
          </div>
          <div className="text-right">
            <div className="flex items-center">
              <span className="text-2xl font-bold text-blue-600">{userLimit}</span>
              {metrics?.userHistory && getChangeIndicator(metrics.userHistory.hasChanged, metrics.userHistory.changePercentage)}
            </div>
            <p className="text-sm text-gray-500">req/min</p>
            {metrics?.userHistory.hasChanged && (
              <p className="text-xs text-gray-400">
                Previous: {metrics.userHistory.previousLimit}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default CurrentLimitsCard