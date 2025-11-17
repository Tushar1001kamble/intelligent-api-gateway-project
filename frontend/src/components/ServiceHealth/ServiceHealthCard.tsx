import React from 'react'
import { motion } from 'framer-motion'
import { ServiceHealthStatus } from '../../types'
import HealthStatusBadge from './HealthStatusBadge'

interface ServiceHealthCardProps {
  service: ServiceHealthStatus;
  index: number;
}

const ServiceHealthCard: React.FC<ServiceHealthCardProps> = ({ service, index }) => {

  const getUptimeColor = (uptime: number) => {
    if (uptime >= 99.5) return 'text-green-600'
    if (uptime >= 95) return 'text-yellow-600'
    return 'text-red-600'
  }

  const getResponseTimeColor = (responseTime: number) => {
    if (responseTime <= 100) return 'text-green-600'
    if (responseTime <= 500) return 'text-yellow-600'
    return 'text-red-600'
  }

  const formatLastChecked = (timestamp: string) => {
    const now = new Date()
    const lastChecked = new Date(timestamp)
    const diffMs = now.getTime() - lastChecked.getTime()
    const diffSeconds = Math.floor(diffMs / 1000)
    
    if (diffSeconds < 60) return `${diffSeconds}s ago`
    if (diffSeconds < 3600) return `${Math.floor(diffSeconds / 60)}m ago`
    return `${Math.floor(diffSeconds / 3600)}h ago`
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      className="bg-white shadow-sm rounded-lg border border-gray-200 p-6 hover:shadow-md transition-shadow duration-200"
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">{service.name}</h3>
        <HealthStatusBadge status={service.status} size="md" />
      </div>
      
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <span className="text-sm text-gray-500">Uptime</span>
          <span className={`text-sm font-semibold ${getUptimeColor(service.uptime)}`}>
            {service.uptime.toFixed(2)}%
          </span>
        </div>
        
        <div className="flex justify-between items-center">
          <span className="text-sm text-gray-500">Response Time</span>
          <span className={`text-sm font-semibold ${getResponseTimeColor(service.responseTime)}`}>
            {service.responseTime}ms
          </span>
        </div>
        
        <div className="flex justify-between items-center">
          <span className="text-sm text-gray-500">Instances</span>
          <span className="text-sm font-semibold text-gray-900">
            {service.instances}
          </span>
        </div>

        <div className="pt-2 border-t border-gray-100">
          <div className="flex justify-between items-center">
            <span className="text-xs text-gray-400">Last checked</span>
            <span className="text-xs text-gray-500">
              {formatLastChecked(service.lastChecked)}
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

export default ServiceHealthCard