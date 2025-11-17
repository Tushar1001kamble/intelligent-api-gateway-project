import React from 'react'
import { motion } from 'framer-motion'
import { usePredictions } from '../hooks/usePredictions'
import ServicePredictionsPanel from '../components/Predictions/ServicePredictionsPanel'
import ModelStatusPanel from '../components/Predictions/ModelStatusPanel'
import PredictionChart from '../components/Predictions/PredictionChart'
import RateLimitAdjustmentHistory from '../components/Predictions/RateLimitAdjustmentHistory'
import SystemAdaptationPanel from '../components/Predictions/SystemAdaptationPanel'
import LoadingSpinner from '../components/shared/LoadingSpinner'

const Predictions: React.FC = () => {
  const {
    latestPredictions,
    predictionMetrics,
    modelStatus,
    predictionHistory,
    rateLimitAdjustmentHistory,
    loading,
    training,
    error,
    refreshPredictions,
    trainModelsForService,
    retrainAllModels
  } = usePredictions()

  if (error) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="space-y-6"
      >
        <div>
          <h1 className="text-2xl font-bold text-gray-900">AI Predictions</h1>
          <p className="mt-1 text-sm text-gray-500">
            Machine learning-powered traffic prediction and system adaptation
          </p>
        </div>

        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">Error Loading Predictions</h3>
              <div className="mt-2 text-sm text-red-700">
                <p>{error}</p>
              </div>
              <div className="mt-4">
                <button
                  onClick={refreshPredictions}
                  className="bg-red-100 px-3 py-2 rounded-md text-sm font-medium text-red-800 hover:bg-red-200"
                >
                  Retry
                </button>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">AI Predictions</h1>
          <p className="mt-1 text-sm text-gray-500">
            Machine learning-powered traffic prediction and system adaptation
          </p>
        </div>
        
        <div className="flex items-center space-x-3">
          {/* ML Status Indicator */}
          <div className="flex items-center">
            <div className={`w-3 h-3 rounded-full mr-2 ${
              predictionMetrics?.mlEnabled ? 'bg-green-400' : 'bg-red-400'
            }`}></div>
            <span className="text-sm text-gray-600">
              ML {predictionMetrics?.mlEnabled ? 'Enabled' : 'Disabled'}
            </span>
          </div>
          
          {/* Kafka Status Indicator */}
          <div className="flex items-center">
            <div className={`w-3 h-3 rounded-full mr-2 ${
              predictionMetrics?.kafkaConnected ? 'bg-green-400' : 'bg-red-400'
            }`}></div>
            <span className="text-sm text-gray-600">
              Kafka {predictionMetrics?.kafkaConnected ? 'Connected' : 'Disconnected'}
            </span>
          </div>

          {/* Refresh Button */}
          <button
            onClick={refreshPredictions}
            disabled={loading || training}
            className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
          >
            {loading ? (
              <LoadingSpinner size="sm" />
            ) : (
              <svg className="h-4 w-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            )}
            Refresh
          </button>
        </div>
      </div>

      {/* System Status Cards */}
      {predictionMetrics && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <svg className="h-6 w-6 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Active Predictions</dt>
                    <dd className="text-lg font-medium text-gray-900">{predictionMetrics.predictionsCount}</dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <svg className="h-6 w-6 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                  </svg>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Services Tracked</dt>
                    <dd className="text-lg font-medium text-gray-900">{predictionMetrics.servicesTracked.length}</dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <svg className="h-6 w-6 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Buffer Size</dt>
                    <dd className="text-lg font-medium text-gray-900">{predictionMetrics.bufferSize.toLocaleString()}</dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <svg className="h-6 w-6 text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">ML Status</dt>
                    <dd className={`text-lg font-medium ${predictionMetrics.mlEnabled ? 'text-green-600' : 'text-red-600'}`}>
                      {predictionMetrics.mlEnabled ? 'Active' : 'Inactive'}
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Service Predictions Panel */}
        <div className="lg:col-span-2">
          <ServicePredictionsPanel 
            predictions={latestPredictions}
            loading={loading}
          />
        </div>

        {/* Model Status Panel */}
        <ModelStatusPanel
          modelStatus={modelStatus}
          loading={loading}
          training={training}
          onTrainService={trainModelsForService}
          onRetrainAll={retrainAllModels}
        />

        {/* System Adaptation Panel */}
        <SystemAdaptationPanel
          predictions={latestPredictions}
          metrics={predictionMetrics}
          loading={loading}
        />
      </div>

      {/* Prediction Charts */}
      {predictionHistory.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {predictionHistory.map((serviceHistory) => (
            <PredictionChart
              key={serviceHistory.service}
              data={serviceHistory}
              width={500}
              height={250}
            />
          ))}
        </div>
      )}

      {/* Rate Limit Adjustment History */}
      <RateLimitAdjustmentHistory
        adjustmentHistory={rateLimitAdjustmentHistory}
        loading={loading}
      />
    </motion.div>
  )
}

export default Predictions