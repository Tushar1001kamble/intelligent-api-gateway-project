import React from 'react'
import { motion } from 'framer-motion'
import { useRateLimiting } from '../hooks/useRateLimiting'
import CurrentLimitsCard from '../components/RateLimiting/CurrentLimitsCard'
import RateLimitAdjustmentCard from '../components/RateLimiting/RateLimitAdjustmentCard'
import AIPredictionCard from '../components/RateLimiting/AIPredictionCard'
import EffectivenessMetricsCard from '../components/RateLimiting/EffectivenessMetricsCard'

const RateLimiting: React.FC = () => {
  const {
    currentLimits,
    metrics,
    predictionStats,
    predictionEffectiveness,
    systemStatus,
    loading,
    updating,
    error,
    updateGlobalRateLimit,
    rollbackRateLimit,
    refreshData
  } = useRateLimiting()

  const currentIpLimit = metrics?.currentLimits.ipLimitPerMinute || currentLimits?.defaultIpLimitPerMinute || 60
  const currentUserLimit = metrics?.currentLimits.userLimitPerMinute || currentLimits?.defaultUserLimitPerMinute || 120

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Rate Limiting</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage and monitor API rate limits with AI-powered adjustments
          </p>
        </div>
        <button
          onClick={refreshData}
          disabled={loading || updating}
          className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? 'Loading...' : 'Refresh'}
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">Error</h3>
              <div className="mt-2 text-sm text-red-700">
                <p>{error}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Current Rate Limits */}
        <CurrentLimitsCard
          currentLimits={currentLimits}
          metrics={metrics}
          loading={loading}
        />

        {/* Rate Limit Adjustments */}
        <RateLimitAdjustmentCard
          currentIpLimit={currentIpLimit}
          currentUserLimit={currentUserLimit}
          updating={updating}
          onUpdateGlobalRateLimit={updateGlobalRateLimit}
          onRollback={rollbackRateLimit}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* AI Predictions */}
        <AIPredictionCard
          predictionStats={predictionStats}
          predictionEffectiveness={predictionEffectiveness}
          loading={loading}
        />

        {/* Effectiveness Metrics */}
        <EffectivenessMetricsCard
          metrics={metrics}
          systemStatus={systemStatus}
          loading={loading}
        />
      </div>
    </motion.div>
  )
}

export default RateLimiting