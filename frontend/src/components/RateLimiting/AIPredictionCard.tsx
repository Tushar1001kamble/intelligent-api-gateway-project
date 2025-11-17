import React from 'react'
import { PredictionStats, PredictionEffectiveness } from '../../types'
import LoadingSpinner from '../shared/LoadingSpinner'

interface AIPredictionCardProps {
  predictionStats: PredictionStats | null
  predictionEffectiveness: PredictionEffectiveness | null
  loading: boolean
}

const AIPredictionCard: React.FC<AIPredictionCardProps> = ({
  predictionStats,
  predictionEffectiveness,
  loading
}) => {
  if (loading) {
    return (
      <div className="bg-white shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">AI Predictions & Adjustments</h3>
        <div className="flex items-center justify-center h-32">
          <LoadingSpinner size="md" />
        </div>
      </div>
    )
  }

  const formatPercentage = (value: number) => `${(value * 100).toFixed(1)}%`
  const formatNumber = (value: number) => value.toLocaleString()

  return (
    <div className="bg-white shadow rounded-lg p-6">
      <h3 className="text-lg font-medium text-gray-900 mb-4">AI Predictions & Adjustments</h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Prediction Statistics */}
        <div className="space-y-4">
          <h4 className="font-medium text-gray-900 border-b border-gray-200 pb-2">Prediction Statistics</h4>
          
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Total Predictions Processed</span>
              <span className="font-semibold text-gray-900">
                {predictionStats ? formatNumber(predictionStats.totalPredictionsProcessed) : 'N/A'}
              </span>
            </div>
            
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Successful Adjustments</span>
              <span className="font-semibold text-green-600">
                {predictionStats ? formatNumber(predictionStats.successfulAdjustments) : 'N/A'}
              </span>
            </div>
            
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Success Rate</span>
              <span className="font-semibold text-blue-600">
                {predictionStats ? formatPercentage(predictionStats.successRate) : 'N/A'}
              </span>
            </div>
            
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Active Feedback Entries</span>
              <span className="font-semibold text-gray-900">
                {predictionStats ? formatNumber(predictionStats.activeFeedbackEntries) : 'N/A'}
              </span>
            </div>
            
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Duplicate Detection Entries</span>
              <span className="font-semibold text-orange-600">
                {predictionStats ? formatNumber(predictionStats.duplicateDetectionEntries) : 'N/A'}
              </span>
            </div>
          </div>
        </div>

        {/* Prediction Effectiveness */}
        <div className="space-y-4">
          <h4 className="font-medium text-gray-900 border-b border-gray-200 pb-2">Prediction Effectiveness</h4>
          
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Total Feedback Entries</span>
              <span className="font-semibold text-gray-900">
                {predictionEffectiveness ? formatNumber(predictionEffectiveness.totalFeedbackEntries) : 'N/A'}
              </span>
            </div>
            
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Average Confidence</span>
              <span className="font-semibold text-blue-600">
                {predictionEffectiveness ? formatPercentage(predictionEffectiveness.averageConfidence) : 'N/A'}
              </span>
            </div>
            
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Average Predicted RPS</span>
              <span className="font-semibold text-purple-600">
                {predictionEffectiveness ? predictionEffectiveness.averagePredictedRps.toFixed(1) : 'N/A'}
              </span>
            </div>
            
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Successful Adjustments</span>
              <span className="font-semibold text-green-600">
                {predictionEffectiveness ? formatNumber(predictionEffectiveness.successfulAdjustments) : 'N/A'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Status Indicators */}
      <div className="mt-6 pt-4 border-t border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="flex items-center">
              <div className={`w-3 h-3 rounded-full mr-2 ${
                predictionStats && predictionStats.successRate > 0.8 ? 'bg-green-400' : 
                predictionStats && predictionStats.successRate > 0.5 ? 'bg-yellow-400' : 'bg-red-400'
              }`}></div>
              <span className="text-sm text-gray-600">
                AI System Status: {
                  predictionStats && predictionStats.successRate > 0.8 ? 'Excellent' :
                  predictionStats && predictionStats.successRate > 0.5 ? 'Good' : 'Needs Attention'
                }
              </span>
            </div>
          </div>
          
          <div className="text-xs text-gray-400">
            Last updated: {predictionStats ? new Date(predictionStats.timestamp).toLocaleString() : 'N/A'}
          </div>
        </div>
      </div>
    </div>
  )
}

export default AIPredictionCard