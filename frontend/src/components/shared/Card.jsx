import React from 'react'
import { motion } from 'framer-motion'

const Card = ({
  children,
  title,
  subtitle,
  className = '',
  hoverable = true,
  clickable = false,
  onClick,
  loading = false,
  padding = 'default'
}) => {
  const paddingClasses = {
    none: '',
    sm: 'p-4',
    default: 'p-6',
    lg: 'p-8'
  }

  if (loading) {
    return (
      <div className={`bg-white rounded-lg shadow-md ${paddingClasses[padding]} ${className}`}>
        <div className="animate-pulse">
          {title && <div className="h-6 bg-gray-200 rounded w-3/4 mb-4"></div>}
          {subtitle && <div className="h-4 bg-gray-200 rounded w-1/2 mb-4"></div>}
          <div className="space-y-3">
            <div className="h-4 bg-gray-200 rounded"></div>
            <div className="h-4 bg-gray-200 rounded w-5/6"></div>
            <div className="h-4 bg-gray-200 rounded w-4/6"></div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      whileHover={hoverable ? { 
        y: -2, 
        boxShadow: '0 10px 25px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)' 
      } : {}}
      whileTap={clickable ? { scale: 0.98 } : {}}
      className={`
        bg-white rounded-lg shadow-md transition-all duration-200
        ${paddingClasses[padding]}
        ${clickable ? 'cursor-pointer' : ''}
        ${className}
      `}
      onClick={onClick}
    >
      {(title || subtitle) && (
        <div className="mb-4">
          {title && (
            <motion.h3 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.1 }}
              className="text-lg font-semibold text-gray-900"
            >
              {title}
            </motion.h3>
          )}
          {subtitle && (
            <motion.p 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="text-sm text-gray-600 mt-1"
            >
              {subtitle}
            </motion.p>
          )}
        </div>
      )}
      
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: title || subtitle ? 0.3 : 0.1 }}
      >
        {children}
      </motion.div>
    </motion.div>
  )
}

// Card variants for specific use cases
export const StatCard = ({ 
  title, 
  value, 
  change, 
  changeType = 'positive',
  icon,
  className = '' 
}) => {
  const changeColors = {
    positive: 'text-green-600',
    negative: 'text-red-600',
    neutral: 'text-gray-600'
  }

  return (
    <Card className={className} hoverable>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
          {change && (
            <p className={`text-sm mt-1 ${changeColors[changeType]}`}>
              {change}
            </p>
          )}
        </div>
        {icon && (
          <motion.div 
            whileHover={{ scale: 1.1, rotate: 5 }}
            className="text-gray-400"
          >
            {icon}
          </motion.div>
        )}
      </div>
    </Card>
  )
}

export const ActionCard = ({ 
  title, 
  description, 
  action, 
  icon,
  className = '' 
}) => {
  return (
    <Card className={className} hoverable clickable>
      <div className="flex items-start space-x-4">
        {icon && (
          <motion.div 
            whileHover={{ scale: 1.1 }}
            className="flex-shrink-0 text-blue-500"
          >
            {icon}
          </motion.div>
        )}
        <div className="flex-1">
          <h4 className="text-lg font-medium text-gray-900">{title}</h4>
          {description && (
            <p className="text-gray-600 mt-1">{description}</p>
          )}
          {action && (
            <div className="mt-4">
              {action}
            </div>
          )}
        </div>
      </div>
    </Card>
  )
}

export default Card