import React from 'react'
import { ModelStatus } from '../../services/predictionsService'
import LoadingSpinner from '../shared/LoadingSpinner'
import Button from '../shared/Button'

interface ModelStatusPanelProps {
  modelStatus: ModelStatus | null
  loading: boolean
  training: boolean
  onTrainService: (service: string) => void
  onRetrainAll: () => void
}

const ModelStatusPanel: React.FC<ModelStatusPanelProps> = ({
  modelStatus,
  loading,
  training,
  onTrainService,
  onRetrainAll
}) => {
  if (loading) {
    return (
      <div className="bg-white shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">ML Model Status</h3>
        <div className="flex items-center justify-center h-32">
          <LoadingSpinner size="md" />
        </div>
      </div>
    )
  }

  if (!modelStatus || Object.keys(modelStatus).length === 0) {
    return (
      <div className="bg-white shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">ML Model Status</h3>
        <div className="flex items-center justify-center h-32">
          <div className="text-center">
            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
            </svg>
            <p className="mt-2 text-sm text-gray-500">No model status available</p>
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

  const getModelStatusColor = (trained: boolean) => {
    return trained ? 'text-green-600 bg-green-100' : 'text-gray-600 bg-gray-100'
  }

  const getAccuracyColor = (accuracy: number | null) => {
    if (!accuracy) return 'text-gray-600'
    if (accuracy >= 0.8) return 'text-green-600'
    if (accuracy >= 0.6) return 'text-yellow-600'
    return 'text-red-600'
  }

  const formatAccuracy = (accuracy: number | null) => {
    return accuracy ? `${(accuracy * 100).toFixed(1)}%` : 'N/A'
  }

  const formatLastTrained = (lastTrained: string | null) => {
    if (!lastTrained) return 'Never'
    return new Date(lastTrained).toLocaleString()
  }

  return (
    <div className="bg-white shadow rounded-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-medium text-gray-900">ML Model Status</h3>
        <Button
          onClick={onRetrainAll}
          loading={training}
          disabled={training}
          size="sm"
          variant="primary"
        >
          Retrain All Models
        </Button>
      </div>

      <div className="space-y-6">
        {Object.entries(modelStatus).map(([service, status]) => (
          <div key={service} className="border border-gray-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-4">
              <h4 className="font-medium text-gray-900">{getServiceDisplayName(service)}</h4>
              <Button
                onClick={() => onTrainService(service)}
                loading={training}
                disabled={training}
                size="sm"
                variant="secondary"
              >
                Train Models
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* LSTM Model */}
              <div className="bg-gray-50 rounded-lg p-3">
                <div className="flex items-center justify-between mb-2">
                  <h5 className="text-sm font-medium text-gray-700">LSTM Model</h5>
                  <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getModelStatusColor(status.lstm_trained || false)}`}>
                    {status.lstm_trained ? 'Trained' : 'Not Trained'}
                  </span>
                </div>
                
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Accuracy</span>
                    <span className={`font-medium ${getAccuracyColor(null)}`}>
                      {formatAccuracy(null)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Last Trained</span>
                    <span className="text-gray-900 text-xs">
                      {formatLastTrained(status.last_training)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Prophet Model */}
              <div className="bg-gray-50 rounded-lg p-3">
                <div className="flex items-center justify-between mb-2">
                  <h5 className="text-sm font-medium text-gray-700">Prophet Model</h5>
                  <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getModelStatusColor(status.prophet_trained || false)}`}>
                    {status.prophet_trained ? 'Trained' : 'Not Trained'}
                  </span>
                </div>
                
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Accuracy</span>
                    <span className={`font-medium ${getAccuracyColor(null)}`}>
                      {formatAccuracy(null)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Last Trained</span>
                    <span className="text-gray-900 text-xs">
                      {formatLastTrained(status.last_training)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Overall Model Health */}
            <div className="mt-3 pt-3 border-t border-gray-200">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Model Health</span>
                <div className="flex items-center">
                  <div className={`w-3 h-3 rounded-full mr-2 ${
                    status.lstm_trained && status.prophet_trained ? 'bg-green-400' :
                    status.lstm_trained || status.prophet_trained ? 'bg-yellow-400' : 'bg-red-400'
                  }`}></div>
                  <span className="text-sm font-medium text-gray-900">
                    {status.lstm_trained && status.prophet_trained ? 'Excellent' :
                     status.lstm_trained || status.prophet_trained ? 'Partial' : 'Needs Training'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Overall Statistics */}
      <div className="mt-6 pt-4 border-t border-gray-200">
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="text-2xl font-bold text-gray-900">
              {Object.keys(modelStatus).length}
            </div>
            <div className="text-sm text-gray-500">Services</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-green-600">
              {Object.values(modelStatus).filter(s => s.lstm_trained && s.prophet_trained).length}
            </div>
            <div className="text-sm text-gray-500">Fully Trained</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-blue-600">
              {Object.values(modelStatus).filter(s => s.lstm_trained || s.prophet_trained).length}
            </div>
            <div className="text-sm text-gray-500">Partially Trained</div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ModelStatusPanel