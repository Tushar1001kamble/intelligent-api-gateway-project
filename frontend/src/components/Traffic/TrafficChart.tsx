import React, { useMemo } from 'react'
import { TrafficTimeSeriesData } from '../../services/trafficService'

interface TrafficChartProps {
  data: TrafficTimeSeriesData[]
  metric: 'requestsPerSecond' | 'averageLatency' | 'errorRate'
  title: string
  height?: number
  color?: string
}

const TrafficChart: React.FC<TrafficChartProps> = ({
  data,
  metric,
  title,
  height = 200,
  color = '#3B82F6'
}) => {
  const chartData = useMemo(() => {
    if (!data || data.length === 0) return { points: [], maxValue: 0, minValue: 0 }

    const values = data.map(d => d[metric])
    const maxValue = Math.max(...values)
    const minValue = Math.min(...values)
    const range = maxValue - minValue || 1

    const points = data.map((d, index) => {
      const x = (index / (data.length - 1)) * 100
      const y = ((d[metric] - minValue) / range) * 100
      return { x, y: 100 - y, value: d[metric], timestamp: d.timestamp }
    })

    return { points, maxValue, minValue }
  }, [data, metric])

  const formatValue = (value: number) => {
    switch (metric) {
      case 'requestsPerSecond':
        return `${value.toFixed(1)} req/s`
      case 'averageLatency':
        return `${value.toFixed(0)}ms`
      case 'errorRate':
        return `${value.toFixed(1)}%`
      default:
        return value.toString()
    }
  }

  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString()
  }

  if (!data || data.length === 0) {
    return (
      <div className="bg-white shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">{title}</h3>
        <div className="flex items-center justify-center h-48 text-gray-500">
          No data available
        </div>
      </div>
    )
  }

  // Create SVG path for the line
  const pathData = chartData.points
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`)
    .join(' ')

  // Create area path (fill under the line)
  const areaData = `${pathData} L ${chartData.points[chartData.points.length - 1]?.x || 0} 100 L 0 100 Z`

  return (
    <div className="bg-white shadow rounded-lg p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-medium text-gray-900">{title}</h3>
        <div className="text-right">
          <div className="text-sm text-gray-500">Current</div>
          <div className="text-lg font-semibold text-gray-900">
            {formatValue(chartData.points[chartData.points.length - 1]?.value || 0)}
          </div>
        </div>
      </div>

      <div className="relative" style={{ height }}>
        <svg
          width="100%"
          height="100%"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0"
        >
          {/* Grid lines */}
          <defs>
            <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
              <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#f3f4f6" strokeWidth="0.5"/>
            </pattern>
          </defs>
          <rect width="100" height="100" fill="url(#grid)" />

          {/* Area under the curve */}
          <path
            d={areaData}
            fill={color}
            fillOpacity="0.1"
          />

          {/* Main line */}
          <path
            d={pathData}
            fill="none"
            stroke={color}
            strokeWidth="0.5"
            vectorEffect="non-scaling-stroke"
          />

          {/* Data points */}
          {chartData.points.map((point, index) => (
            <circle
              key={index}
              cx={point.x}
              cy={point.y}
              r="0.5"
              fill={color}
              vectorEffect="non-scaling-stroke"
            >
              <title>
                {formatTimestamp(point.timestamp)}: {formatValue(point.value)}
              </title>
            </circle>
          ))}
        </svg>

        {/* Y-axis labels */}
        <div className="absolute left-0 top-0 h-full flex flex-col justify-between text-xs text-gray-500 -ml-12">
          <span>{formatValue(chartData.maxValue)}</span>
          <span>{formatValue((chartData.maxValue + chartData.minValue) / 2)}</span>
          <span>{formatValue(chartData.minValue)}</span>
        </div>

        {/* X-axis labels */}
        <div className="absolute bottom-0 left-0 w-full flex justify-between text-xs text-gray-500 -mb-6">
          <span>{formatTimestamp(data[0]?.timestamp || '')}</span>
          <span>{formatTimestamp(data[Math.floor(data.length / 2)]?.timestamp || '')}</span>
          <span>{formatTimestamp(data[data.length - 1]?.timestamp || '')}</span>
        </div>
      </div>

      {/* Legend */}
      <div className="mt-6 flex items-center justify-between text-sm text-gray-500">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: color }}></div>
            <span>
              {metric === 'requestsPerSecond' ? 'Requests/sec' : 
               metric === 'averageLatency' ? 'Latency (ms)' : 
               'Error Rate (%)'}
            </span>
          </div>
        </div>
        <div>
          Max: {formatValue(chartData.maxValue)} | 
          Min: {formatValue(chartData.minValue)} | 
          Avg: {formatValue(data.reduce((sum, d) => sum + d[metric], 0) / data.length)}
        </div>
      </div>
    </div>
  )
}

export default TrafficChart