import React from 'react'
import { TrafficPattern } from '../../services/trafficService'

interface TrafficPatternsProps {
  patterns: TrafficPattern[]
  loading?: boolean
}

const TrafficPatterns: React.FC<TrafficPatternsProps> = ({ patterns, loading }) => {
  if (loading) {
    return (
      <div className="bg-white shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Traffic Patterns</h3>
        <div className="animate-pulse space-y-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="flex items-center space-x-4">
              <div className="w-20 h-4 bg-gray-200 rounded"></div>
              <div className="flex-1 h-4 bg-gray-200 rounded"></div>
              <div className="w-16 h-4 bg-gray-200 rounded"></div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (!patterns || patterns.length === 0) {
    return (
      <div className="bg-white shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Traffic Patterns</h3>
        <div className="flex items-center justify-center h-48 text-gray-500">
          No pattern data available
        </div>
      </div>
    )
  }

  const getPatternColor = (pattern: string) => {
    switch (pattern) {
      case 'low':
        return 'bg-blue-100 text-blue-800'
      case 'normal':
        return 'bg-green-100 text-green-800'
      case 'high':
        return 'bg-yellow-100 text-yellow-800'
      case 'peak':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const getPatternIcon = (pattern: string) => {
    switch (pattern) {
      case 'low':
        return (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 17h8m0 0V9m0 8l-8-8-4 4-6-6" />
          </svg>
        )
      case 'normal':
        return (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14" />
          </svg>
        )
      case 'high':
        return (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
          </svg>
        )
      case 'peak':
        return (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
          </svg>
        )
      default:
        return null
    }
  }

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'text-green-600'
    if (confidence >= 0.6) return 'text-yellow-600'
    return 'text-red-600'
  }

  const formatRps = (rps: number) => {
    return `${rps.toFixed(1)} req/s`
  }

  return (
    <div className="bg-white shadow rounded-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-medium text-gray-900">Traffic Patterns</h3>
        <div className="text-sm text-gray-500">
          Last 24 hours analysis
        </div>
      </div>

      <div className="space-y-4">
        {patterns.map((pattern, index) => (
          <div key={index} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="flex-shrink-0">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getPatternColor(pattern.pattern)}`}>
                    {getPatternIcon(pattern.pattern)}
                    <span className="ml-1 capitalize">{pattern.pattern}</span>
                  </span>
                </div>
                <div>
                  <div className="text-sm font-medium text-gray-900">{pattern.timeWindow}</div>
                  <div className="text-sm text-gray-500">
                    {formatRps(pattern.requestsPerSecond)}
                  </div>
                </div>
              </div>
              
              <div className="text-right">
                <div className="text-sm font-medium text-gray-900">
                  Confidence
                </div>
                <div className={`text-sm font-semibold ${getConfidenceColor(pattern.confidence)}`}>
                  {(pattern.confidence * 100).toFixed(0)}%
                </div>
              </div>
            </div>

            {/* Visual indicator bar */}
            <div className="mt-3">
              <div className="flex items-center space-x-2">
                <div className="flex-1 bg-gray-200 rounded-full h-2">
                  <div 
                    className={`h-2 rounded-full transition-all duration-300 ${
                      pattern.pattern === 'low' ? 'bg-blue-500' :
                      pattern.pattern === 'normal' ? 'bg-green-500' :
                      pattern.pattern === 'high' ? 'bg-yellow-500' :
                      'bg-red-500'
                    }`}
                    style={{ 
                      width: `${Math.min((pattern.requestsPerSecond / 100) * 100, 100)}%` 
                    }}
                  ></div>
                </div>
                <div className="text-xs text-gray-500 w-16 text-right">
                  {formatRps(pattern.requestsPerSecond)}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Pattern Summary */}
      <div className="mt-6 pt-4 border-t border-gray-200">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {['low', 'normal', 'high', 'peak'].map(patternType => {
            const count = patterns.filter(p => p.pattern === patternType).length
            const avgRps = patterns
              .filter(p => p.pattern === patternType)
              .reduce((sum, p) => sum + p.requestsPerSecond, 0) / (count || 1)
            
            return (
              <div key={patternType} className="text-center">
                <div className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium mb-2 ${getPatternColor(patternType)}`}>
                  {getPatternIcon(patternType)}
                  <span className="ml-1 capitalize">{patternType}</span>
                </div>
                <div className="text-sm text-gray-900 font-medium">{count} periods</div>
                <div className="text-xs text-gray-500">
                  {count > 0 ? formatRps(avgRps) : 'No data'}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export default TrafficPatterns