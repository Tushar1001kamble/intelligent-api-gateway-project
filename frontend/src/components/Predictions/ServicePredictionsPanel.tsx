import React from 'react'
import { PredictionData } from '../../types'
import LoadingSpinner from '../shared/LoadingSpinner'

interface ServicePredictionsPanelProps {
  predictions: Record<string, PredictionData> | null
  loading: boolean
}

const ServicePredictionsPanel: React.FC<ServicePredictionsPanelProps> = ({ 
  predictions, 
  loading 
}) => {
  if (loading) {
    return (
      <div className="bg-white shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Service Predictions</h3>
        <div className="flex items-center justify-center h-32">
          <LoadingSpinner size="md" />
        </div>
      </div>
    )
  }

  if (!predictions || Object.keys(predictions).length === 0) {
    return (
      <div className="bg-white shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Service Predictions</h3>
        <div className="flex items-center justify-center h-32">
          <div className="text-center">
            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            <p className="mt-2 text-sm text-gray-500">No predictions available</p>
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

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'text-green-600 bg-green-100'
    if (confidence >= 0.6) return 'text-yellow-600 bg-yellow-100'
    return 'text-red-600 bg-red-100'
  }

  const getScaleFlagColor = (scaleFlag: boolean) => {
    return scaleFlag ? 'text-orange-600 bg-orange-100' : 'text-green-600 bg-green-100'
  }

  const formatRps = (rps: number) => rps.toFixed(2)
  const formatConfidence = (confidence: number) => `${(confidence * 100).toFixed(1)}%`
  const formatTimeWindow = (start: string, end: string) => {
    const startTime = new Date(start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    const endTime = new Date(end).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    return `${startTime} - ${endTime}`
  }

  return (
    <div className="bg-white shadow rounded-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-medium text-gray-900">Service Predictions</h3>
        <div className="text-xs text-gray-500">
          Real-time AI predictions
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {Object.entries(predictions).map(([service, prediction]) => (
          <div key={service} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-medium text-gray-900">{getServiceDisplayName(service)}</h4>
              <div className="flex items-center space-x-2">
                <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getConfidenceColor(prediction.confidence)}`}>
                  {formatConfidence(prediction.confidence)}
                </span>
                {prediction.scaleFlag && (
                  <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getScaleFlagColor(prediction.scaleFlag)}`}>
                    Scale
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-3">
              {/* Predicted RPS */}
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Predicted RPS</span>
                <span className="font-semibold text-lg text-blue-600">
                  {formatRps(prediction.predictedRps)}
                </span>
              </div>

              {/* Time Window */}
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Time Window</span>
                <span className="text-sm text-gray-900">
                  {formatTimeWindow(prediction.windowStart, prediction.windowEnd)}
                </span>
              </div>

              {/* New Rate Limit */}
              {prediction.newRateLimit && (
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Suggested Rate Limit</span>
                  <span className="font-medium text-purple-600">
                    {prediction.newRateLimit}/min
                  </span>
                </div>
              )}

              {/* Scale Flag */}
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Scaling Recommendation</span>
                <span className={`text-sm font-medium ${prediction.scaleFlag ? 'text-orange-600' : 'text-green-600'}`}>
                  {prediction.scaleFlag ? 'Scale Up' : 'Maintain'}
                </span>
              </div>
            </div>

            {/* Visual indicator bar */}
            <div className="mt-4">
              <div className="flex justify-between text-xs text-gray-500 mb-1">
                <span>Load Level</span>
                <span>{prediction.predictedRps > 20 ? 'High' : prediction.predictedRps > 10 ? 'Medium' : 'Low'}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className={`h-2 rounded-full transition-all duration-300 ${
                    prediction.predictedRps > 20 ? 'bg-red-500' : 
                    prediction.predictedRps > 10 ? 'bg-yellow-500' : 'bg-green-500'
                  }`}
                  style={{ 
                    width: `${Math.min(100, (prediction.predictedRps / 30) * 100)}%` 
                  }}
                ></div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Summary Stats */}
      <div className="mt-6 pt-4 border-t border-gray-200">
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="text-2xl font-bold text-gray-900">
              {Object.keys(predictions).length}
            </div>
            <div className="text-sm text-gray-500">Services Tracked</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-blue-600">
              {formatRps(Object.values(predictions).reduce((sum, p) => sum + p.predictedRps, 0))}
            </div>
            <div className="text-sm text-gray-500">Total Predicted RPS</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-green-600">
              {formatConfidence(Object.values(predictions).reduce((sum, p) => sum + p.confidence, 0) / Object.keys(predictions).length)}
            </div>
            <div className="text-sm text-gray-500">Avg Confidence</div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ServicePredictionsPanel