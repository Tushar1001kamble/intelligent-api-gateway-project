import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Input from '../shared/Input'

const ValidatedInput = ({
  name,
  value,
  onChange,
  onBlur,
  validationRules = [],
  validateOnChange = false,
  validateOnBlur = true,
  showValidationIcon = true,
  className = '',
  ...inputProps
}) => {
  const [errors, setErrors] = useState([])
  const [touched, setTouched] = useState(false)
  const [isValidating, setIsValidating] = useState(false)

  // Import validation function
  const validateField = async (fieldValue, rules) => {
    const { validateField: validate } = await import('../../utils/validation')
    return validate(fieldValue, rules)
  }

  const runValidation = async (fieldValue) => {
    if (!validationRules.length) return

    setIsValidating(true)
    try {
      const validationErrors = await validateField(fieldValue, validationRules)
      setErrors(validationErrors)
    } catch (error) {
      console.error('Validation error:', error)
      setErrors(['Validation failed'])
    } finally {
      setIsValidating(false)
    }
  }

  const handleChange = (e) => {
    const newValue = e.target.value
    onChange(e)

    if (validateOnChange && touched) {
      runValidation(newValue)
    }
  }

  const handleBlur = (e) => {
    setTouched(true)
    onBlur?.(e)

    if (validateOnBlur) {
      runValidation(e.target.value)
    }
  }

  // Validate when value changes externally
  useEffect(() => {
    if (touched && validateOnChange) {
      runValidation(value)
    }
  }, [value, touched, validateOnChange])

  const hasErrors = errors.length > 0
  const isValid = touched && !hasErrors && !isValidating
  const showErrors = touched && hasErrors

  // Determine input variant
  let variant = 'default'
  if (showErrors) {
    variant = 'error'
  } else if (isValid) {
    variant = 'success'
  }

  // Validation icon
  const ValidationIcon = () => {
    if (!showValidationIcon || !touched) return null

    if (isValidating) {
      return (
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="w-4 h-4 text-gray-400"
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
        >
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </motion.div>
      )
    }

    return null
  }

  return (
    <div className={className}>
      <Input
        {...inputProps}
        name={name}
        value={value}
        onChange={handleChange}
        onBlur={handleBlur}
        variant={variant}
        icon={showValidationIcon ? <ValidationIcon /> : inputProps.icon}
        iconPosition={showValidationIcon ? 'right' : inputProps.iconPosition}
      />
      
      <AnimatePresence>
        {showErrors && (
          <motion.div
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            transition={{ duration: 0.2 }}
            className="mt-1 space-y-1"
          >
            {errors.map((error, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className="text-xs text-red-600 flex items-center"
              >
                <svg className="w-3 h-3 mr-1 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {error}
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default ValidatedInput