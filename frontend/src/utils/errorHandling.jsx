/**
 * Enhanced error handling utilities
 */

import React from 'react'
import { showToast } from './toast'

// Error types
export const ERROR_TYPES = {
  NETWORK: 'NETWORK_ERROR',
  VALIDATION: 'VALIDATION_ERROR',
  AUTHENTICATION: 'AUTHENTICATION_ERROR',
  AUTHORIZATION: 'AUTHORIZATION_ERROR',
  NOT_FOUND: 'NOT_FOUND_ERROR',
  RATE_LIMIT: 'RATE_LIMIT_ERROR',
  SERVER: 'SERVER_ERROR',
  TIMEOUT: 'TIMEOUT_ERROR',
  UNKNOWN: 'UNKNOWN_ERROR'
}

// Error severity levels
export const ERROR_SEVERITY = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical'
}

/**
 * Classify error based on status code and message
 */
export const classifyError = (error) => {
  const status = error.status || error.response?.status
  const message = error.message || error.response?.data?.message || ''

  // Network errors
  if (!status || message.toLowerCase().includes('network')) {
    return {
      type: ERROR_TYPES.NETWORK,
      severity: ERROR_SEVERITY.HIGH,
      retryable: true
    }
  }

  // HTTP status code classification
  switch (status) {
    case 400:
      return {
        type: ERROR_TYPES.VALIDATION,
        severity: ERROR_SEVERITY.LOW,
        retryable: false
      }

    case 401:
      return {
        type: ERROR_TYPES.AUTHENTICATION,
        severity: ERROR_SEVERITY.MEDIUM,
        retryable: false
      }

    case 403:
      return {
        type: ERROR_TYPES.AUTHORIZATION,
        severity: ERROR_SEVERITY.MEDIUM,
        retryable: false
      }

    case 404:
      return {
        type: ERROR_TYPES.NOT_FOUND,
        severity: ERROR_SEVERITY.LOW,
        retryable: false
      }

    case 408:
      return {
        type: ERROR_TYPES.TIMEOUT,
        severity: ERROR_SEVERITY.MEDIUM,
        retryable: true
      }

    case 429:
      return {
        type: ERROR_TYPES.RATE_LIMIT,
        severity: ERROR_SEVERITY.MEDIUM,
        retryable: true
      }

    case 500:
    case 502:
    case 503:
    case 504:
      return {
        type: ERROR_TYPES.SERVER,
        severity: ERROR_SEVERITY.HIGH,
        retryable: true
      }

    default:
      return {
        type: ERROR_TYPES.UNKNOWN,
        severity: ERROR_SEVERITY.MEDIUM,
        retryable: false
      }
  }
}

/**
 * Get user-friendly error messages
 */
export const getUserFriendlyMessage = (error) => {
  const classification = classifyError(error)
  const status = error.status || error.response?.status
  const serverMessage = error.response?.data?.message || error.message

  const messages = {
    [ERROR_TYPES.NETWORK]: 'Unable to connect to the server. Please check your internet connection and try again.',
    [ERROR_TYPES.VALIDATION]: serverMessage || 'Please check your input and try again.',
    [ERROR_TYPES.AUTHENTICATION]: 'Your session has expired. Please refresh the page and try again.',
    [ERROR_TYPES.AUTHORIZATION]: 'You don\'t have permission to perform this action.',
    [ERROR_TYPES.NOT_FOUND]: 'The requested resource was not found.',
    [ERROR_TYPES.RATE_LIMIT]: 'Too many requests. Please wait a moment and try again.',
    [ERROR_TYPES.TIMEOUT]: 'The request timed out. Please try again.',
    [ERROR_TYPES.SERVER]: 'A server error occurred. Our team has been notified.',
    [ERROR_TYPES.UNKNOWN]: 'An unexpected error occurred. Please try again.'
  }

  return {
    message: messages[classification.type],
    classification,
    originalMessage: serverMessage,
    status
  }
}

/**
 * Enhanced error handler with automatic retry and user feedback
 */
export class ErrorHandler {
  constructor(options = {}) {
    this.options = {
      maxRetries: 3,
      retryDelay: 1000,
      showToasts: true,
      logErrors: true,
      ...options
    }
  }

  /**
   * Handle error with automatic retry logic
   */
  async handleError(error, context = {}) {
    const { operation, retryCount = 0, onRetry, onError } = context
    const classification = classifyError(error)
    const userMessage = getUserFriendlyMessage(error)

    // Log error
    if (this.options.logErrors) {
      this.logError(error, context)
    }

    // Show user feedback
    if (this.options.showToasts) {
      this.showErrorToast(userMessage, classification)
    }

    // Handle retryable errors
    if (classification.retryable && retryCount < this.options.maxRetries && operation) {
      const delay = this.calculateRetryDelay(retryCount)
      
      if (this.options.showToasts) {
        showToast.info(`Retrying in ${Math.ceil(delay / 1000)} seconds...`, { duration: delay })
      }

      await this.delay(delay)

      try {
        if (onRetry) {
          onRetry(retryCount + 1)
        }
        
        return await operation()
      } catch (retryError) {
        return this.handleError(retryError, {
          ...context,
          retryCount: retryCount + 1
        })
      }
    }

    // Call error callback
    if (onError) {
      onError(error, userMessage)
    }

    throw error
  }

  /**
   * Calculate retry delay with exponential backoff
   */
  calculateRetryDelay(retryCount) {
    return this.options.retryDelay * Math.pow(2, retryCount)
  }

  /**
   * Delay utility
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms))
  }

  /**
   * Log error details
   */
  logError(error, context) {
    const errorInfo = {
      timestamp: new Date().toISOString(),
      error: error.toString(),
      stack: error.stack,
      status: error.status || error.response?.status,
      url: error.config?.url,
      method: error.config?.method,
      context,
      userAgent: navigator.userAgent,
      currentUrl: window.location.href
    }

    console.error('Error handled:', errorInfo)

    // Store in localStorage for debugging
    try {
      const errorLogs = JSON.parse(localStorage.getItem('errorLogs') || '[]')
      errorLogs.push(errorInfo)
      
      // Keep only last 50 errors
      if (errorLogs.length > 50) {
        errorLogs.splice(0, errorLogs.length - 50)
      }
      
      localStorage.setItem('errorLogs', JSON.stringify(errorLogs))
    } catch (storageError) {
      console.error('Failed to store error log:', storageError)
    }
  }

  /**
   * Show appropriate toast based on error type
   */
  showErrorToast(userMessage, classification) {
    const { message } = userMessage
    const { severity } = classification

    switch (severity) {
      case ERROR_SEVERITY.LOW:
        showToast.warning(message)
        break
      case ERROR_SEVERITY.MEDIUM:
        showToast.error(message)
        break
      case ERROR_SEVERITY.HIGH:
      case ERROR_SEVERITY.CRITICAL:
        showToast.error(message, { duration: 8000 })
        break
      default:
        showToast.error(message)
    }
  }
}

// Global error handler instance
export const globalErrorHandler = new ErrorHandler()

/**
 * React hook for error handling
 */
export const useErrorHandler = (options = {}) => {
  const errorHandler = new ErrorHandler(options)

  const handleError = React.useCallback(async (error, context = {}) => {
    return errorHandler.handleError(error, context)
  }, [errorHandler])

  const handleAsyncOperation = React.useCallback(async (operation, context = {}) => {
    try {
      return await operation()
    } catch (error) {
      return handleError(error, { ...context, operation })
    }
  }, [handleError])

  return {
    handleError,
    handleAsyncOperation,
    classifyError,
    getUserFriendlyMessage
  }
}

/**
 * Higher-order component for error handling
 */
export const withErrorHandling = (Component, errorHandlerOptions = {}) => {
  const WrappedComponent = (props) => {
    const errorHandler = useErrorHandler(errorHandlerOptions)

    return (
      <Component
        {...props}
        errorHandler={errorHandler}
      />
    )
  }

  WrappedComponent.displayName = `withErrorHandling(${Component.displayName || Component.name})`
  
  return WrappedComponent
}

/**
 * Utility to create error-safe async functions
 */
export const createSafeAsyncFunction = (asyncFn, errorHandler = globalErrorHandler) => {
  return async (...args) => {
    try {
      return await asyncFn(...args)
    } catch (error) {
      return errorHandler.handleError(error, {
        operation: () => asyncFn(...args)
      })
    }
  }
}

/**
 * Error reporting utility
 */
export const reportError = (error, context = {}) => {
  const errorInfo = {
    timestamp: new Date().toISOString(),
    error: error.toString(),
    stack: error.stack,
    context,
    userAgent: navigator.userAgent,
    currentUrl: window.location.href
  }

  // Send to error reporting service (implement based on your service)
  if (window.errorReportingService) {
    window.errorReportingService.report(errorInfo)
  }

  // Log to console in development
  if (process.env.NODE_ENV === 'development') {
    console.error('Error reported:', errorInfo)
  }
}

export default {
  ErrorHandler,
  globalErrorHandler,
  useErrorHandler,
  withErrorHandling,
  createSafeAsyncFunction,
  reportError,
  classifyError,
  getUserFriendlyMessage,
  ERROR_TYPES,
  ERROR_SEVERITY
}