import React from 'react'
import { RateLimitAdjustmentHistory } from '../../services/predictionsService'
import LoadingSpinner from '../shared/LoadingSpinner'

interface RateLimitAdjustmentHistoryProps {
  adjustmentHistory: RateLimitAdjustmentHistory[]
  loading: boolean
}

const RateLimitAdjustmentHistoryComponent: React.FC<RateLimitAdjustmentHistoryProps> = ({
  adjustmentHistory,
  loading
}) => {
  if (loading) {
    return (
      <div className="bg-white shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Rate Limit Adjustment History</h3>
        <div className="flex items-center justify-center h-32">
          <LoadingSpinner size="md" />
        </div>
      </div>
    )
  }

  if (!adjustmentHistory || adjustmentHistory.length === 0) {
    return (
      <div className="bg-white shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Rate Limit Adjustment History</h3>
        <div className="flex items-center justify-center h-32">
          <div className="text-center">
            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="mt-2 text-sm text-gray-500">No adjustment history available</p>
          </div>
        </div>
      </div>
    )
  }

  const getServiceDisplayName = (service: string) => {
    const serviceNames: Record<string, string> = {
      'user-service': 'User Service',
      'product-service': 'Product Service',
      'order-service': 'Order Service',
      'gateway': 'API Gateway'
    }
    return serviceNames[service] || service
  }

  const getAdjustmentType = (oldLimit: number, newLimit: number) => {
    if (newLimit > oldLimit) return { type: 'increase', color: 'text-green-600 bg-green-100', icon: '↗' }
    if (newLimit < oldLimit) return { type: 'decrease', color: 'text-red-600 bg-red-100', icon: '↘' }
    return { type: 'maintain', color: 'text-gray-600 bg-gray-100', icon: '→' }
  }

  const getEffectivenessColor = (effectiveness: number | undefined) => {
    if (!effectiveness) return 'text-gray-600'
    if (effectiveness >= 0.8) return 'text-green-600'
    if (effectiveness >= 0.6) return 'text-yellow-600'
    return 'text-red-600'
  }

  const formatEffectiveness = (effectiveness: number | undefined) => {
    return effectiveness ? `${(effectiveness * 100).toFixed(1)}%` : 'Pending'
  }

  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleString()
  }

  const formatPercentageChange = (oldValue: number, newValue: number) => {
    const change = ((newValue - oldValue) / oldValue) * 100
    return `${change > 0 ? '+' : ''}${change.toFixed(1)}%`
  }

  return (
    <div className="bg-white shadow rounded-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-medium text-gray-900">Rate Limit Adjustment History</h3>
        <div className="text-xs text-gray-500">
          AI-driven adjustments and effectiveness
        </div>
      </div>

      <div className="space-y-6">
        {adjustmentHistory.map((serviceHistory) => (
          <div key={serviceHistory.service} className="border border-gray-200 rounded-lg p-4">
            <h4 className="font-medium text-gray-900 mb-4">
              {getServiceDisplayName(serviceHistory.service)}
            </h4>

            <div className="space-y-3">
              {serviceHistory.adjustments.map((adjustment, index) => {
                const adjustmentType = getAdjustmentType(adjustment.old_limit, adjustment.new_limit)
                
                return (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-4">
                      {/* Adjustment Type Icon */}
                      <div className={`flex items-center justify-center w-8 h-8 rounded-full ${adjustmentType.color}`}>
                        <span className="text-sm font-bold">{adjustmentType.icon}</span>
                      </div>

                      {/* Adjustment Details */}
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="text-sm font-medium text-gray-900">
                            {adjustment.old_limit} → {adjustment.new_limit} req/min
                          </span>
                          <span className={`text-xs px-2 py-1 rounded ${adjustmentType.color}`}>
                            {formatPercentageChange(adjustment.old_limit, adjustment.new_limit)}
                          </span>
                        </div>
                        <div className="text-xs text-gray-500 mt-1">
                          {formatTimestamp(adjustment.timestamp)}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-6 text-sm">
                      {/* Predicted RPS */}
                      <div className="text-center">
                        <div className="text-gray-600">Predicted RPS</div>
                        <div className="font-medium text-blue-600">
                          {adjustment.predicted_rps.toFixed(2)}
                        </div>
                      </div>

                      {/* Confidence */}
                      <div className="text-center">
                        <div className="text-gray-600">Confidence</div>
                        <div className="font-medium text-purple-600">
                          {(adjustment.confidence * 100).toFixed(1)}%
                        </div>
                      </div>

                      {/* Effectiveness */}
                      <div className="text-center">
                        <div className="text-gray-600">Effectiveness</div>
                        <div className={`font-medium ${getEffectivenessColor(adjustment.effectiveness)}`}>
                          {formatEffectiveness(adjustment.effectiveness)}
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Service Summary */}
            <div className="mt-4 pt-3 border-t border-gray-200">
              <div className="grid grid-cols-3 gap-4 text-center text-sm">
                <div>
                  <div className="font-medium text-gray-900">
                    {serviceHistory.adjustments.length}
                  </div>
                  <div className="text-gray-500">Total Adjustments</div>
                </div>
                <div>
                  <div className="font-medium text-green-600">
                    {serviceHistory.adjustments.filter(a => a.new_limit > a.old_limit).length}
                  </div>
                  <div className="text-gray-500">Increases</div>
                </div>
                <div>
                  <div className="font-medium text-blue-600">
                    {serviceHistory.adjustments
                      .filter(a => a.effectiveness)
                      .reduce((sum, a) => sum + (a.effectiveness || 0), 0) / 
                     serviceHistory.adjustments.filter(a => a.effectiveness).length * 100 || 0}%
                  </div>
                  <div className="text-gray-500">Avg Effectiveness</div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Overall Statistics */}
      <div className="mt-6 pt-4 border-t border-gray-200">
        <div className="grid grid-cols-4 gap-4 text-center">
          <div>
            <div className="text-2xl font-bold text-gray-900">
              {adjustmentHistory.reduce((sum, s) => sum + s.adjustments.length, 0)}
            </div>
            <div className="text-sm text-gray-500">Total Adjustments</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-green-600">
              {adjustmentHistory.reduce((sum, s) => 
                sum + s.adjustments.filter(a => a.new_limit > a.old_limit).length, 0
              )}
            </div>
            <div className="text-sm text-gray-500">Rate Increases</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-red-600">
              {adjustmentHistory.reduce((sum, s) => 
                sum + s.adjustments.filter(a => a.new_limit < a.old_limit).length, 0
              )}
            </div>
            <div className="text-sm text-gray-500">Rate Decreases</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-blue-600">
              {(() => {
                const allAdjustments = adjustmentHistory.flatMap(s => s.adjustments)
                const effectiveAdjustments = allAdjustments.filter(a => a.effectiveness)
                return effectiveAdjustments.length > 0 
                  ? (effectiveAdjustments.reduce((sum, a) => sum + (a.effectiveness || 0), 0) / effectiveAdjustments.length * 100).toFixed(1)
                  : 0
              })()}%
            </div>
            <div className="text-sm text-gray-500">Overall Effectiveness</div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default RateLimitAdjustmentHistoryComponent