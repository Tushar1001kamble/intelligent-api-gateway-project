import React from 'react'
import { RateLimitMetrics } from '../../types'
import LoadingSpinner from '../shared/LoadingSpinner'

interface EffectivenessMetricsCardProps {
  metrics: RateLimitMetrics | null
  systemStatus: any | null
  loading: boolean
}

const EffectivenessMetricsCard: React.FC<EffectivenessMetricsCardProps> = ({
  metrics,
  systemStatus,
  loading
}) => {
  if (loading) {
    return (
      <div className="bg-white shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Rate Limiting Effectiveness</h3>
        <div className="flex items-center justify-center h-32">
          <LoadingSpinner size="md" />
        </div>
      </div>
    )
  }

  const getEffectivenessColor = (hasChanged: boolean, changePercentage: number) => {
    if (!hasChanged) return 'text-gray-600'
    return changePercentage > 0 ? 'text-green-600' : 'text-red-600'
  }

  const getEffectivenessStatus = (hasChanged: boolean, changePercentage: number) => {
    if (!hasChanged) return 'Stable'
    if (changePercentage > 20) return 'Significant Increase'
    if (changePercentage > 0) return 'Moderate Increase'
    if (changePercentage < -20) return 'Significant Decrease'
    return 'Moderate Decrease'
  }

  return (
    <div className="bg-white shadow rounded-lg p-6">
      <h3 className="text-lg font-medium text-gray-900 mb-4">Rate Limiting Effectiveness</h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* System Configuration */}
        <div className="space-y-4">
          <h4 className="font-medium text-gray-900 border-b border-gray-200 pb-2">System Configuration</h4>
          
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Rate Limiting Enabled</span>
              <span className={`font-semibold ${systemStatus?.rateLimitingEnabled ? 'text-green-600' : 'text-red-600'}`}>
                {systemStatus?.rateLimitingEnabled ? 'Yes' : 'No'}
              </span>
            </div>
            
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Algorithm</span>
              <span className="font-semibold text-gray-900">
                {systemStatus?.algorithm || 'N/A'}
              </span>
            </div>
            
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Dynamic Updates</span>
              <span className={`font-semibold ${systemStatus?.features?.dynamic_updates ? 'text-green-600' : 'text-red-600'}`}>
                {systemStatus?.features?.dynamic_updates ? 'Enabled' : 'Disabled'}
              </span>
            </div>
            
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">AI Predictions</span>
              <span className={`font-semibold ${systemStatus?.features?.ai_predictions ? 'text-green-600' : 'text-red-600'}`}>
                {systemStatus?.features?.ai_predictions ? 'Enabled' : 'Disabled'}
              </span>
            </div>
            
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Atomic Operations</span>
              <span className={`font-semibold ${systemStatus?.features?.atomic_operations ? 'text-green-600' : 'text-red-600'}`}>
                {systemStatus?.features?.atomic_operations ? 'Enabled' : 'Disabled'}
              </span>
            </div>
          </div>
        </div>

        {/* Rate Limit Changes */}
        <div className="space-y-4">
          <h4 className="font-medium text-gray-900 border-b border-gray-200 pb-2">Recent Changes</h4>
          
          <div className="space-y-4">
            {/* IP Rate Limit Changes */}
            <div className="p-3 bg-gray-50 rounded-lg">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-gray-700">IP Rate Limit</span>
                <span className={`text-sm font-semibold ${getEffectivenessColor(
                  metrics?.ipHistory.hasChanged || false, 
                  metrics?.ipHistory.changePercentage || 0
                )}`}>
                  {getEffectivenessStatus(
                    metrics?.ipHistory.hasChanged || false, 
                    metrics?.ipHistory.changePercentage || 0
                  )}
                </span>
              </div>
              
              <div className="text-xs text-gray-600 space-y-1">
                <div>Current: {metrics?.currentLimits.ipLimitPerMinute || 'N/A'} req/min</div>
                {metrics?.ipHistory.hasChanged && (
                  <>
                    <div>Previous: {metrics.ipHistory.previousLimit} req/min</div>
                    <div>Change: {metrics.ipHistory.changePercentage > 0 ? '+' : ''}{metrics.ipHistory.changePercentage.toFixed(1)}%</div>
                  </>
                )}
              </div>
            </div>

            {/* User Rate Limit Changes */}
            <div className="p-3 bg-gray-50 rounded-lg">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-gray-700">User Rate Limit</span>
                <span className={`text-sm font-semibold ${getEffectivenessColor(
                  metrics?.userHistory.hasChanged || false, 
                  metrics?.userHistory.changePercentage || 0
                )}`}>
                  {getEffectivenessStatus(
                    metrics?.userHistory.hasChanged || false, 
                    metrics?.userHistory.changePercentage || 0
                  )}
                </span>
              </div>
              
              <div className="text-xs text-gray-600 space-y-1">
                <div>Current: {metrics?.currentLimits.userLimitPerMinute || 'N/A'} req/min</div>
                {metrics?.userHistory.hasChanged && (
                  <>
                    <div>Previous: {metrics.userHistory.previousLimit} req/min</div>
                    <div>Change: {metrics.userHistory.changePercentage > 0 ? '+' : ''}{metrics.userHistory.changePercentage.toFixed(1)}%</div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Overall Status */}
      <div className="mt-6 pt-4 border-t border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="flex items-center">
              <div className={`w-3 h-3 rounded-full mr-2 ${
                systemStatus?.rateLimitingEnabled && systemStatus?.features?.ai_predictions ? 'bg-green-400' : 
                systemStatus?.rateLimitingEnabled ? 'bg-yellow-400' : 'bg-red-400'
              }`}></div>
              <span className="text-sm text-gray-600">
                System Status: {
                  systemStatus?.rateLimitingEnabled && systemStatus?.features?.ai_predictions ? 'Fully Operational' :
                  systemStatus?.rateLimitingEnabled ? 'Basic Operation' : 'Disabled'
                }
              </span>
            </div>
          </div>
          
          <div className="text-xs text-gray-400">
            Last updated: {metrics ? new Date(metrics.timestamp).toLocaleString() : 'N/A'}
          </div>
        </div>
      </div>
    </div>
  )
}

export default EffectivenessMetricsCard