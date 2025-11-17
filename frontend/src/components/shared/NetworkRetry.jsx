import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Button from './Button'
import { useErrorContext } from '../../contexts/ErrorContext'

const NetworkRetry = ({ 
  onRetry, 
  error, 
  maxRetries = 3, 
  retryDelay = 1000,
  className = '' 
}) => {
  const [retryCount, setRetryCount] = useState(0)
  const [isRetrying, setIsRetrying] = useState(false)
  const [countdown, setCountdown] = useState(0)
  const { networkStatus } = useErrorContext()

  // Auto-retry logic
  useEffect(() => {
    if (error && retryCount < maxRetries && networkStatus === 'online') {
      const delay = retryDelay * Math.pow(2, retryCount) // Exponential backoff
      setCountdown(Math.ceil(delay / 1000))
      
      const countdownInterval = setInterval(() => {
        setCountdown(prev => {
          if (prev <= 1) {
            clearInterval(countdownInterval)
            handleRetry()
            return 0
          }
          return prev - 1
        })
      }, 1000)

      return () => clearInterval(countdownInterval)
    }
  }, [error, retryCount, maxRetries, retryDelay, networkStatus])

  const handleRetry = async () => {
    if (isRetrying) return

    setIsRetrying(true)
    setRetryCount(prev => prev + 1)

    try {
      await onRetry()
      // Reset retry count on success
      setRetryCount(0)
    } catch (retryError) {
      console.error('Retry failed:', retryError)
    } finally {
      setIsRetrying(false)
    }
  }

  const handleManualRetry = () => {
    setCountdown(0)
    handleRetry()
  }

  const canRetry = retryCount < maxRetries
  const isNetworkError = !error?.status || error?.status >= 500

  if (!error || !isNetworkError) return null

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        className={`bg-red-50 border border-red-200 rounded-lg p-4 ${className}`}
      >
        <div className="flex items-start">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          
          <div className="ml-3 flex-1">
            <h3 className="text-sm font-medium text-red-800">
              Connection Error
            </h3>
            
            <div className="mt-1 text-sm text-red-700">
              <p>
                {networkStatus === 'offline' 
                  ? 'You appear to be offline. Please check your internet connection.'
                  : 'Unable to connect to the server. This may be a temporary issue.'
                }
              </p>
              
              {retryCount > 0 && (
                <p className="mt-1">
                  Retry attempt {retryCount} of {maxRetries}
                </p>
              )}
            </div>

            <div className="mt-3 flex items-center space-x-3">
              {canRetry && networkStatus === 'online' && (
                <>
                  {countdown > 0 ? (
                    <div className="flex items-center space-x-2">
                      <motion.div
                        className="w-4 h-4 border-2 border-red-300 border-t-red-600 rounded-full"
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                      />
                      <span className="text-sm text-red-600">
                        Retrying in {countdown}s...
                      </span>
                    </div>
                  ) : (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={handleManualRetry}
                      loading={isRetrying}
                      disabled={isRetrying}
                    >
                      {isRetrying ? 'Retrying...' : 'Retry Now'}
                    </Button>
                  )}
                </>
              )}

              {!canRetry && (
                <div className="text-sm text-red-600">
                  Maximum retry attempts reached. Please refresh the page or try again later.
                </div>
              )}

              {networkStatus === 'offline' && (
                <div className="text-sm text-red-600">
                  Waiting for connection to be restored...
                </div>
              )}
            </div>

            {/* Retry progress indicator */}
            {canRetry && retryCount > 0 && (
              <div className="mt-3">
                <div className="flex justify-between text-xs text-red-600 mb-1">
                  <span>Retry Progress</span>
                  <span>{retryCount}/{maxRetries}</span>
                </div>
                <div className="w-full bg-red-200 rounded-full h-1">
                  <motion.div
                    className="bg-red-500 h-1 rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${(retryCount / maxRetries) * 100}%` }}
                    transition={{ duration: 0.3 }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  )
}

// Hook for network retry functionality
export const useNetworkRetry = (operation, options = {}) => {
  const { maxRetries = 3, retryDelay = 1000, onError } = options
  const [error, setError] = useState(null)
  const [retryCount, setRetryCount] = useState(0)
  const [isRetrying, setIsRetrying] = useState(false)
  const { networkStatus } = useErrorContext()

  const executeWithRetry = async (...args) => {
    setError(null)
    setRetryCount(0)

    const attemptOperation = async (attempt = 0) => {
      try {
        const result = await operation(...args)
        setError(null)
        setRetryCount(0)
        return result
      } catch (err) {
        setError(err)
        setRetryCount(attempt + 1)

        const isNetworkError = !err.status || err.status >= 500
        const canRetry = attempt < maxRetries && isNetworkError && networkStatus === 'online'

        if (canRetry) {
          const delay = retryDelay * Math.pow(2, attempt)
          await new Promise(resolve => setTimeout(resolve, delay))
          return attemptOperation(attempt + 1)
        } else {
          if (onError) onError(err)
          throw err
        }
      }
    }

    return attemptOperation()
  }

  const manualRetry = async () => {
    if (isRetrying) return

    setIsRetrying(true)
    try {
      return await executeWithRetry()
    } finally {
      setIsRetrying(false)
    }
  }

  return {
    executeWithRetry,
    manualRetry,
    error,
    retryCount,
    isRetrying,
    canRetry: retryCount < maxRetries,
    NetworkRetryComponent: (props) => (
      <NetworkRetry
        {...props}
        error={error}
        onRetry={manualRetry}
        maxRetries={maxRetries}
        retryDelay={retryDelay}
      />
    )
  }
}

export default NetworkRetry