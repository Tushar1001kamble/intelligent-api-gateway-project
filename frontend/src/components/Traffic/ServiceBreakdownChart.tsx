import React from 'react'
import { ServiceTrafficBreakdown } from '../../services/trafficService'

interface ServiceBreakdownChartProps {
  data: ServiceTrafficBreakdown[]
  loading?: boolean
}

const ServiceBreakdownChart: React.FC<ServiceBreakdownChartProps> = ({ data, loading }) => {
  if (loading) {
    return (
      <div className="bg-white shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Service Traffic Breakdown</h3>
        <div className="animate-pulse space-y-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="flex items-center space-x-4">
              <div className="w-4 h-4 bg-gray-200 rounded"></div>
              <div className="flex-1 h-4 bg-gray-200 rounded"></div>
              <div className="w-16 h-4 bg-gray-200 rounded"></div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (!data || data.length === 0) {
    return (
      <div className="bg-white shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Service Traffic Breakdown</h3>
        <div className="flex items-center justify-center h-48 text-gray-500">
          No service data available
        </div>
      </div>
    )
  }

  const colors = [
    '#3B82F6', // Blue
    '#10B981', // Green
    '#F59E0B', // Yellow
    '#EF4444', // Red
    '#8B5CF6', // Purple
    '#06B6D4', // Cyan
  ]

  const totalRequests = data.reduce((sum, service) => sum + service.requestCount, 0)

  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`
    return num.toString()
  }

  return (
    <div className="bg-white shadow rounded-lg p-6">
      <h3 className="text-lg font-medium text-gray-900 mb-6">Service Traffic Breakdown</h3>
      
      {/* Donut Chart */}
      <div className="flex items-center justify-center mb-6">
        <div className="relative w-48 h-48">
          <svg width="192" height="192" viewBox="0 0 192 192" className="transform -rotate-90">
            {data.map((service, index) => {
              const percentage = service.percentage
              const circumference = 2 * Math.PI * 80 // radius = 80
              // Calculate stroke properties for the donut segment
              
              // Calculate the starting position for this segment
              const previousPercentages = data.slice(0, index).reduce((sum, s) => sum + s.percentage, 0)
              const rotation = (previousPercentages / 100) * 360

              return (
                <circle
                  key={service.service}
                  cx="96"
                  cy="96"
                  r="80"
                  fill="transparent"
                  stroke={colors[index % colors.length]}
                  strokeWidth="16"
                  strokeDasharray={`${(percentage / 100) * circumference} ${circumference}`}
                  strokeDashoffset="0"
                  transform={`rotate(${rotation} 96 96)`}
                  className="transition-all duration-300 hover:stroke-width-20"
                >
                  <title>{service.service}: {percentage.toFixed(1)}%</title>
                </circle>
              )
            })}
          </svg>
          
          {/* Center text */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <div className="text-2xl font-bold text-gray-900">{formatNumber(totalRequests)}</div>
            <div className="text-sm text-gray-500">Total Requests</div>
          </div>
        </div>
      </div>

      {/* Legend and Details */}
      <div className="space-y-4">
        {data.map((service, index) => (
          <div key={service.service} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <div className="flex items-center space-x-3">
              <div 
                className="w-4 h-4 rounded-full"
                style={{ backgroundColor: colors[index % colors.length] }}
              ></div>
              <div>
                <div className="font-medium text-gray-900">{service.service}</div>
                <div className="text-sm text-gray-500">
                  {formatNumber(service.requestCount)} requests ({service.percentage.toFixed(1)}%)
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-sm font-medium text-gray-900">
                {service.averageLatency.toFixed(0)}ms
              </div>
              <div className="text-xs text-gray-500">
                {service.errorRate.toFixed(1)}% errors
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Summary Stats */}
      <div className="mt-6 pt-4 border-t border-gray-200">
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="text-lg font-semibold text-gray-900">
              {(data.reduce((sum, s) => sum + s.averageLatency, 0) / data.length).toFixed(0)}ms
            </div>
            <div className="text-sm text-gray-500">Avg Latency</div>
          </div>
          <div>
            <div className="text-lg font-semibold text-gray-900">
              {(data.reduce((sum, s) => sum + s.errorRate, 0) / data.length).toFixed(1)}%
            </div>
            <div className="text-sm text-gray-500">Avg Error Rate</div>
          </div>
          <div>
            <div className="text-lg font-semibold text-gray-900">
              {data.length}
            </div>
            <div className="text-sm text-gray-500">Active Services</div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ServiceBreakdownChart