import React from 'react'
import { PredictionHistory } from '../../services/predictionsService'

interface PredictionChartProps {
  data: PredictionHistory
  width?: number
  height?: number
}

const PredictionChart: React.FC<PredictionChartProps> = ({ 
  data, 
  width = 400, 
  height = 200 
}) => {
  if (!data.predictions || data.predictions.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 bg-gray-50 rounded-lg">
        <p className="text-gray-500">No prediction data available</p>
      </div>
    )
  }

  const predictions = data.predictions
  
  // Validate data
  if (!predictions || predictions.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500">
        No prediction data available
      </div>
    )
  }

  const validPredictions = predictions.filter(p => 
    typeof p.predicted_rps === 'number' && 
    !isNaN(p.predicted_rps) && 
    isFinite(p.predicted_rps)
  )

  if (validPredictions.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500">
        No valid prediction data available
      </div>
    )
  }

  const maxRps = Math.max(...validPredictions.map(p => Math.max(p.predicted_rps, p.actual_rps || 0)))
  const minRps = Math.min(...validPredictions.map(p => Math.min(p.predicted_rps, p.actual_rps || 0)))
  const rpsRange = Math.max(maxRps - minRps, 1) // Ensure minimum range of 1

  const padding = 40
  const chartWidth = width - 2 * padding
  const chartHeight = height - 2 * padding

  // Generate SVG path for predicted RPS
  const predictedPath = validPredictions.map((point, index) => {
    const x = validPredictions.length > 1 
      ? padding + (index / (validPredictions.length - 1)) * chartWidth
      : padding + chartWidth / 2
    const y = padding + chartHeight - ((point.predicted_rps - minRps) / rpsRange) * chartHeight
    
    // Ensure valid coordinates
    const validX = isFinite(x) ? x : padding
    const validY = isFinite(y) ? y : padding + chartHeight / 2
    
    return `${index === 0 ? 'M' : 'L'} ${validX} ${validY}`
  }).join(' ')

  // Generate SVG path for actual RPS (if available)
  const actualPath = validPredictions.map((point, index) => {
    if (!point.actual_rps || !isFinite(point.actual_rps)) return ''
    const x = validPredictions.length > 1 
      ? padding + (index / (validPredictions.length - 1)) * chartWidth
      : padding + chartWidth / 2
    const y = padding + chartHeight - ((point.actual_rps - minRps) / rpsRange) * chartHeight
    
    // Ensure valid coordinates
    const validX = isFinite(x) ? x : padding
    const validY = isFinite(y) ? y : padding + chartHeight / 2
    
    return `${index === 0 ? 'M' : 'L'} ${validX} ${validY}`
  }).filter(path => path !== '').join(' ')

  // Generate confidence area
  const confidenceArea = validPredictions.map((point, index) => {
    const x = validPredictions.length > 1 
      ? padding + (index / (validPredictions.length - 1)) * chartWidth
      : padding + chartWidth / 2
    const centerY = padding + chartHeight - ((point.predicted_rps - minRps) / rpsRange) * chartHeight
    const confidenceRange = (point.confidence * point.predicted_rps * 0.2) // 20% of predicted value based on confidence
    const upperY = padding + chartHeight - ((point.predicted_rps + confidenceRange - minRps) / rpsRange) * chartHeight
    const lowerY = padding + chartHeight - ((point.predicted_rps - confidenceRange - minRps) / rpsRange) * chartHeight
    
    // Ensure valid coordinates
    const validX = isFinite(x) ? x : padding
    const validCenterY = isFinite(centerY) ? centerY : padding + chartHeight / 2
    const validUpperY = isFinite(upperY) ? upperY : padding + chartHeight / 2
    const validLowerY = isFinite(lowerY) ? lowerY : padding + chartHeight / 2
    
    return { x: validX, upperY: validUpperY, lowerY: validLowerY, centerY: validCenterY }
  })

  const confidencePathUpper = confidenceArea.map((point, index) => 
    `${index === 0 ? 'M' : 'L'} ${point.x} ${point.upperY}`
  ).join(' ')

  const confidencePathLower = confidenceArea.map((point, index) => 
    `${index === 0 ? 'M' : 'L'} ${point.x} ${point.lowerY}`
  ).join(' ')

  // Y-axis labels
  const yAxisLabels = [
    { value: maxRps, y: padding },
    { value: (maxRps + minRps) / 2, y: padding + chartHeight / 2 },
    { value: minRps, y: padding + chartHeight }
  ]

  // X-axis labels (show first, middle, and last timestamps)
  const xAxisLabels = validPredictions.length > 0 ? [
    { 
      label: new Date(validPredictions[0].timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), 
      x: padding 
    },
    ...(validPredictions.length > 2 ? [{
      label: new Date(validPredictions[Math.floor(validPredictions.length / 2)].timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), 
      x: padding + chartWidth / 2 
    }] : []),
    ...(validPredictions.length > 1 ? [{
      label: new Date(validPredictions[validPredictions.length - 1].timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), 
      x: padding + chartWidth 
    }] : [])
  ] : []

  return (
    <div className="bg-white p-4 rounded-lg border">
      <h4 className="text-sm font-medium text-gray-900 mb-4">
        {data.service} - Prediction Trends
      </h4>
      
      <svg width={width} height={height} className="overflow-visible">
        {/* Grid lines */}
        <defs>
          <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#f3f4f6" strokeWidth="1"/>
          </pattern>
        </defs>
        <rect width={chartWidth} height={chartHeight} x={padding} y={padding} fill="url(#grid)" />
        
        {/* Confidence area */}
        <path
          d={`${confidencePathUpper} ${confidencePathLower.split(' ').reverse().join(' ')} Z`}
          fill="rgba(59, 130, 246, 0.1)"
          stroke="none"
        />
        
        {/* Predicted RPS line */}
        <path
          d={predictedPath}
          fill="none"
          stroke="#3b82f6"
          strokeWidth="2"
          strokeDasharray="none"
        />
        
        {/* Actual RPS line (if available) */}
        {actualPath && (
          <path
            d={actualPath}
            fill="none"
            stroke="#10b981"
            strokeWidth="2"
            strokeDasharray="none"
          />
        )}
        
        {/* Data points */}
        {validPredictions.map((point, index) => {
          const x = validPredictions.length > 1 
            ? padding + (index / (validPredictions.length - 1)) * chartWidth
            : padding + chartWidth / 2
          const predictedY = padding + chartHeight - ((point.predicted_rps - minRps) / rpsRange) * chartHeight
          const actualY = point.actual_rps && isFinite(point.actual_rps) ? 
            padding + chartHeight - ((point.actual_rps - minRps) / rpsRange) * chartHeight : null
          
          // Ensure valid coordinates
          const validX = isFinite(x) ? x : padding
          const validPredictedY = isFinite(predictedY) ? predictedY : padding + chartHeight / 2
          const validActualY = actualY && isFinite(actualY) ? actualY : null
          
          return (
            <g key={index}>
              {/* Predicted point */}
              <circle
                cx={validX}
                cy={validPredictedY}
                r="3"
                fill="#3b82f6"
                stroke="white"
                strokeWidth="2"
              />
              
              {/* Actual point */}
              {validActualY && (
                <circle
                  cx={validX}
                  cy={validActualY}
                  r="3"
                  fill="#10b981"
                  stroke="white"
                  strokeWidth="2"
                />
              )}
            </g>
          )
        })}
        
        {/* Y-axis */}
        <line x1={padding} y1={padding} x2={padding} y2={padding + chartHeight} stroke="#6b7280" strokeWidth="1" />
        
        {/* X-axis */}
        <line x1={padding} y1={padding + chartHeight} x2={padding + chartWidth} y2={padding + chartHeight} stroke="#6b7280" strokeWidth="1" />
        
        {/* Y-axis labels */}
        {yAxisLabels.map((label, index) => (
          <g key={index}>
            <line x1={padding - 5} y1={label.y} x2={padding} y2={label.y} stroke="#6b7280" strokeWidth="1" />
            <text x={padding - 10} y={label.y + 4} textAnchor="end" fontSize="10" fill="#6b7280">
              {label.value.toFixed(1)}
            </text>
          </g>
        ))}
        
        {/* X-axis labels */}
        {xAxisLabels.map((label, index) => (
          <g key={index}>
            <line x1={label.x} y1={padding + chartHeight} x2={label.x} y2={padding + chartHeight + 5} stroke="#6b7280" strokeWidth="1" />
            <text x={label.x} y={padding + chartHeight + 18} textAnchor="middle" fontSize="10" fill="#6b7280">
              {label.label}
            </text>
          </g>
        ))}
        
        {/* Axis labels */}
        <text x={padding - 25} y={padding + chartHeight / 2} textAnchor="middle" fontSize="12" fill="#374151" transform={`rotate(-90, ${padding - 25}, ${padding + chartHeight / 2})`}>
          RPS
        </text>
        <text x={padding + chartWidth / 2} y={height - 5} textAnchor="middle" fontSize="12" fill="#374151">
          Time
        </text>
      </svg>
      
      {/* Legend */}
      <div className="flex items-center justify-center mt-4 space-x-6 text-sm">
        <div className="flex items-center">
          <div className="w-3 h-0.5 bg-blue-500 mr-2"></div>
          <span className="text-gray-600">Predicted RPS</span>
        </div>
        <div className="flex items-center">
          <div className="w-3 h-0.5 bg-green-500 mr-2"></div>
          <span className="text-gray-600">Actual RPS</span>
        </div>
        <div className="flex items-center">
          <div className="w-3 h-2 bg-blue-100 mr-2 rounded"></div>
          <span className="text-gray-600">Confidence Range</span>
        </div>
      </div>
    </div>
  )
}

export default PredictionChart