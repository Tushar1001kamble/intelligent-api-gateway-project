import React, { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Input from '../shared/Input'
import { validateField } from '../../utils/validation'

const EnhancedInput = ({
  name,
  value,
  onChange,
  onBlur,
  validationRules = [],
  validateOnChange = true,
  validateOnBlur = true,
  showValidationIcon = true,
  showValidationMessages = true,
  debounceValidation = 300,
  className = '',
  helpText,
  required,
  ...inputProps
}) => {
  const [errors, setErrors] = useState([])
  const [touched, setTouched] = useState(false)
  const [isValidating, setIsValidating] = useState(false)
  const [validationHistory, setValidationHistory] = useState([])
  const debounceTimeoutRef = useRef(null)
  const inputRef = useRef(null)

  // Debounced validation function
  const runValidation = React.useCallback(async (fieldValue) => {
    if (!validationRules.length) return

    setIsValidating(true)
    
    try {
      const validationErrors = validateField(fieldValue, validationRules)
      setErrors(validationErrors)
      
      // Add to validation history
      setValidationHistory(prev => [
        ...prev.slice(-9), // Keep last 10 validations
        {
          timestamp: Date.now(),
          value: fieldValue,
          errors: validationErrors,
          isValid: validationErrors.length === 0
        }
      ])
    } catch (error) {
      console.error('Validation error:', error)
      setErrors(['Validation failed'])
    } finally {
      setIsValidating(false)
    }
  }, [validationRules])

  // Debounced validation
  const debouncedValidation = React.useCallback((fieldValue) => {
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current)
    }

    debounceTimeoutRef.current = setTimeout(() => {
      runValidation(fieldValue)
    }, debounceValidation)
  }, [runValidation, debounceValidation])

  const handleChange = (e) => {
    const newValue = e.target.value
    onChange(e)

    if (validateOnChange && touched) {
      debouncedValidation(newValue)
    }
  }

  const handleBlur = (e) => {
    setTouched(true)
    onBlur?.(e)

    if (validateOnBlur) {
      // Cancel debounced validation and run immediately
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current)
      }
      runValidation(e.target.value)
    }
  }

  const handleFocus = () => {
    // Clear validation errors on focus to reduce anxiety
    if (errors.length > 0 && !touched) {
      setErrors([])
    }
  }

  // Validate when value changes externally
  useEffect(() => {
    if (touched && validateOnChange) {
      debouncedValidation(value)
    }
  }, [value, touched, validateOnChange, debouncedValidation])

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current)
      }
    }
  }, [])

  const hasErrors = errors.length > 0
  const isValid = touched && !hasErrors && !isValidating && value
  const showErrors = touched && hasErrors && showValidationMessages

  // Determine input variant
  let variant = 'default'
  if (showErrors) {
    variant = 'error'
  } else if (isValid) {
    variant = 'success'
  }

  // Validation icon component
  const ValidationIcon = () => {
    if (!showValidationIcon || !touched) return null

    if (isValidating) {
      return (
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="w-4 h-4 text-gray-400"
          aria-label="Validating"
        >
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </motion.div>
      )
    }

    if (isValid) {
      return (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="w-4 h-4 text-green-500"
          aria-label="Valid"
        >
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </motion.div>
      )
    }

    if (hasErrors) {
      return (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="w-4 h-4 text-red-500"
          aria-label="Invalid"
        >
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </motion.div>
      )
    }

    return null
  }

  // Get validation strength indicator
  const getValidationStrength = () => {
    if (!validationHistory.length) return null

    const recentValidations = validationHistory.slice(-5)
    const successRate = recentValidations.filter(v => v.isValid).length / recentValidations.length
    
    if (successRate >= 0.8) return 'strong'
    if (successRate >= 0.6) return 'medium'
    return 'weak'
  }

  const validationStrength = getValidationStrength()

  return (
    <div className={className}>
      <Input
        {...inputProps}
        ref={inputRef}
        name={name}
        value={value}
        onChange={handleChange}
        onBlur={handleBlur}
        onFocus={handleFocus}
        variant={variant}
        icon={showValidationIcon ? <ValidationIcon /> : inputProps.icon}
        iconPosition={showValidationIcon ? 'right' : inputProps.iconPosition}
        required={required}
        aria-invalid={hasErrors}
        aria-describedby={`${name}-help ${name}-errors`}
      />
      
      {/* Help text */}
      {helpText && (
        <div id={`${name}-help`} className="mt-1 text-xs text-gray-500">
          {helpText}
        </div>
      )}

      {/* Validation strength indicator */}
      {validationStrength && touched && !hasErrors && (
        <div className="mt-1 flex items-center space-x-2">
          <div className="flex space-x-1">
            {[1, 2, 3].map((level) => (
              <div
                key={level}
                className={`h-1 w-4 rounded-full ${
                  validationStrength === 'strong' && level <= 3
                    ? 'bg-green-500'
                    : validationStrength === 'medium' && level <= 2
                    ? 'bg-yellow-500'
                    : validationStrength === 'weak' && level <= 1
                    ? 'bg-red-500'
                    : 'bg-gray-200'
                }`}
              />
            ))}
          </div>
          <span className="text-xs text-gray-500 capitalize">
            {validationStrength} validation
          </span>
        </div>
      )}
      
      {/* Error messages */}
      <AnimatePresence>
        {showErrors && (
          <motion.div
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            transition={{ duration: 0.2 }}
            id={`${name}-errors`}
            className="mt-1 space-y-1"
            role="alert"
            aria-live="polite"
          >
            {errors.map((error, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className="text-xs text-red-600 flex items-start"
              >
                <svg className="w-3 h-3 mr-1 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>{error}</span>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Validation progress indicator */}
      {isValidating && (
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: '100%' }}
          transition={{ duration: debounceValidation / 1000 }}
          className="mt-1 h-0.5 bg-blue-200 rounded-full overflow-hidden"
        >
          <motion.div
            animate={{ x: ['0%', '100%'] }}
            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
            className="h-full w-1/3 bg-blue-500 rounded-full"
          />
        </motion.div>
      )}
    </div>
  )
}

EnhancedInput.displayName = 'EnhancedInput'

export default EnhancedInput