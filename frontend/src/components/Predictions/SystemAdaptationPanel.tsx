import React from 'react'
import { PredictionData } from '../../types'
import { PredictionMetrics } from '../../services/predictionsService'
import LoadingSpinner from '../shared/LoadingSpinner'

interface SystemAdaptationPanelProps {
  predictions: Record<string, PredictionData> | null
  metrics: PredictionMetrics | null
  loading: boolean
}

interface AdaptationRecommendation {
  type: 'scale_up' | 'scale_down' | 'optimize' | 'monitor' | 'alert'
  priority: 'high' | 'medium' | 'low'
  service: string
  title: string
  description: string
  action: string
  impact: string
  confidence: number
}

const SystemAdaptationPanel: React.FC<SystemAdaptationPanelProps> = ({
  predictions,
  metrics,
  loading
}) => {
  if (loading) {
    return (
      <div className="bg-white shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">System Adaptation Recommendations</h3>
        <div className="flex items-center justify-center h-32">
          <LoadingSpinner size="md" />
        </div>
      </div>
    )
  }

  const generateRecommendations = (): AdaptationRecommendation[] => {
    const recommendations: AdaptationRecommendation[] = []

    if (!predictions) return recommendations

    // Analyze each service's predictions
    Object.entries(predictions).forEach(([service, prediction]) => {
      const serviceName = getServiceDisplayName(service)

      // High load recommendation
      if (prediction.predictedRps > 20 && prediction.scaleFlag) {
        recommendations.push({
          type: 'scale_up',
          priority: 'high',
          service,
          title: `Scale Up ${serviceName}`,
          description: `Predicted RPS of ${prediction.predictedRps.toFixed(2)} exceeds normal capacity`,
          action: `Increase rate limit to ${prediction.newRateLimit}/min and consider horizontal scaling`,
          impact: 'Prevents service degradation and maintains response times',
          confidence: prediction.confidence
        })
      }

      // Low confidence recommendation
      if (prediction.confidence < 0.6) {
        recommendations.push({
          type: 'monitor',
          priority: 'medium',
          service,
          title: `Monitor ${serviceName} Predictions`,
          description: `Low prediction confidence (${(prediction.confidence * 100).toFixed(1)}%)`,
          action: 'Increase data collection and consider model retraining',
          impact: 'Improves prediction accuracy for better system adaptation',
          confidence: prediction.confidence
        })
      }

      // Optimization opportunity
      if (prediction.predictedRps < 5 && !prediction.scaleFlag) {
        recommendations.push({
          type: 'optimize',
          priority: 'low',
          service,
          title: `Optimize ${serviceName} Resources`,
          description: `Low predicted load (${prediction.predictedRps.toFixed(2)} RPS)`,
          action: 'Consider reducing allocated resources or rate limits',
          impact: 'Optimizes resource utilization and reduces costs',
          confidence: prediction.confidence
        })
      }
    })

    // System-wide recommendations based on metrics
    if (metrics) {
      if (!metrics.kafkaConnected) {
        recommendations.push({
          type: 'alert',
          priority: 'high',
          service: 'system',
          title: 'Kafka Connection Issue',
          description: 'AI service is not connected to Kafka message broker',
          action: 'Check Kafka service status and network connectivity',
          impact: 'Critical for real-time prediction processing',
          confidence: 1.0
        })
      }

      if (!metrics.mlEnabled) {
        recommendations.push({
          type: 'alert',
          priority: 'medium',
          service: 'system',
          title: 'ML Predictions Disabled',
          description: 'Machine learning predictions are currently disabled',
          action: 'Enable ML predictions for better system adaptation',
          impact: 'Improves prediction accuracy and system responsiveness',
          confidence: 1.0
        })
      }

      if (metrics.servicesTracked.length < 3) {
        recommendations.push({
          type: 'monitor',
          priority: 'medium',
          service: 'system',
          title: 'Limited Service Coverage',
          description: `Only ${metrics.servicesTracked.length} services are being tracked`,
          action: 'Ensure all services are generating traffic for prediction analysis',
          impact: 'Provides comprehensive system-wide adaptation capabilities',
          confidence: 0.8
        })
      }
    }

    // Sort by priority and confidence
    return recommendations.sort((a, b) => {
      const priorityOrder = { high: 3, medium: 2, low: 1 }
      if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
        return priorityOrder[b.priority] - priorityOrder[a.priority]
      }
      return b.confidence - a.confidence
    })
  }

  const getServiceDisplayName = (service: string) => {
    const serviceNames: Record<string, string> = {
      'user-service': 'User Service',
      'product-service': 'Product Service',
      'order-service': 'Order Service',
      'gateway': 'API Gateway',
      'system': 'System'
    }
    return serviceNames[service] || service
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'text-red-600 bg-red-100 border-red-200'
      case 'medium': return 'text-yellow-600 bg-yellow-100 border-yellow-200'
      case 'low': return 'text-green-600 bg-green-100 border-green-200'
      default: return 'text-gray-600 bg-gray-100 border-gray-200'
    }
  }

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'scale_up':
        return (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
          </svg>
        )
      case 'scale_down':
        return (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 17h8m0 0V9m0 8l-8-8-4 4-6-6" />
          </svg>
        )
      case 'optimize':
        return (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        )
      case 'monitor':
        return (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
          </svg>
        )
      case 'alert':
        return (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
        )
      default:
        return (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        )
    }
  }

  const recommendations = generateRecommendations()

  return (
    <div className="bg-white shadow rounded-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-medium text-gray-900">System Adaptation Recommendations</h3>
        <div className="text-xs text-gray-500">
          AI-driven system optimization
        </div>
      </div>

      {recommendations.length === 0 ? (
        <div className="flex items-center justify-center h-32">
          <div className="text-center">
            <svg className="mx-auto h-12 w-12 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="mt-2 text-sm text-gray-500">System is operating optimally</p>
            <p className="text-xs text-gray-400">No immediate adaptations needed</p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {recommendations.map((recommendation, index) => (
            <div key={index} className={`border rounded-lg p-4 ${getPriorityColor(recommendation.priority)}`}>
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0 mt-1">
                  {getTypeIcon(recommendation.type)}
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-sm font-medium text-gray-900">
                      {recommendation.title}
                    </h4>
                    <div className="flex items-center space-x-2">
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getPriorityColor(recommendation.priority)}`}>
                        {recommendation.priority.toUpperCase()}
                      </span>
                      <span className="text-xs text-gray-500">
                        {(recommendation.confidence * 100).toFixed(0)}% confidence
                      </span>
                    </div>
                  </div>
                  
                  <p className="text-sm text-gray-700 mb-2">
                    {recommendation.description}
                  </p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                    <div>
                      <span className="font-medium text-gray-900">Recommended Action:</span>
                      <p className="text-gray-700 mt-1">{recommendation.action}</p>
                    </div>
                    <div>
                      <span className="font-medium text-gray-900">Expected Impact:</span>
                      <p className="text-gray-700 mt-1">{recommendation.impact}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Summary Statistics */}
      {recommendations.length > 0 && (
        <div className="mt-6 pt-4 border-t border-gray-200">
          <div className="grid grid-cols-4 gap-4 text-center">
            <div>
              <div className="text-2xl font-bold text-red-600">
                {recommendations.filter(r => r.priority === 'high').length}
              </div>
              <div className="text-sm text-gray-500">High Priority</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-yellow-600">
                {recommendations.filter(r => r.priority === 'medium').length}
              </div>
              <div className="text-sm text-gray-500">Medium Priority</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-green-600">
                {recommendations.filter(r => r.priority === 'low').length}
              </div>
              <div className="text-sm text-gray-500">Low Priority</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-blue-600">
                {(recommendations.reduce((sum, r) => sum + r.confidence, 0) / recommendations.length * 100).toFixed(0)}%
              </div>
              <div className="text-sm text-gray-500">Avg Confidence</div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default SystemAdaptationPanel