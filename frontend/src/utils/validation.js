/**
 * Comprehensive form validation utilities
 */

// Validation rule types
export const VALIDATION_RULES = {
  REQUIRED: 'required',
  MIN_LENGTH: 'minLength',
  MAX_LENGTH: 'maxLength',
  EMAIL: 'email',
  URL: 'url',
  NUMBER: 'number',
  INTEGER: 'integer',
  MIN_VALUE: 'minValue',
  MAX_VALUE: 'maxValue',
  PATTERN: 'pattern',
  CUSTOM: 'custom',
  MATCH: 'match'
}

// Pre-defined validation patterns
export const VALIDATION_PATTERNS = {
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  URL: /^https?:\/\/(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*)$/,
  PHONE: /^[\+]?[1-9][\d]{0,15}$/,
  API_KEY: /^[a-zA-Z0-9_-]{32,}$/,
  ALPHANUMERIC: /^[a-zA-Z0-9]+$/,
  ALPHA: /^[a-zA-Z]+$/,
  NUMERIC: /^\d+$/
}

// Default error messages
export const DEFAULT_ERROR_MESSAGES = {
  [VALIDATION_RULES.REQUIRED]: 'This field is required',
  [VALIDATION_RULES.MIN_LENGTH]: 'Must be at least {min} characters long',
  [VALIDATION_RULES.MAX_LENGTH]: 'Must be no more than {max} characters long',
  [VALIDATION_RULES.EMAIL]: 'Please enter a valid email address',
  [VALIDATION_RULES.URL]: 'Please enter a valid URL',
  [VALIDATION_RULES.NUMBER]: 'Please enter a valid number',
  [VALIDATION_RULES.INTEGER]: 'Please enter a valid integer',
  [VALIDATION_RULES.MIN_VALUE]: 'Must be at least {min}',
  [VALIDATION_RULES.MAX_VALUE]: 'Must be no more than {max}',
  [VALIDATION_RULES.PATTERN]: 'Invalid format',
  [VALIDATION_RULES.MATCH]: 'Fields do not match'
}

/**
 * Individual validation functions
 */
export const validators = {
  required: (value) => {
    if (value === null || value === undefined) return false
    if (typeof value === 'string') return value.trim().length > 0
    if (Array.isArray(value)) return value.length > 0
    return true
  },

  minLength: (value, min) => {
    if (!value) return true // Let required handle empty values
    return value.toString().length >= min
  },

  maxLength: (value, max) => {
    if (!value) return true
    return value.toString().length <= max
  },

  email: (value) => {
    if (!value) return true
    return VALIDATION_PATTERNS.EMAIL.test(value)
  },

  url: (value) => {
    if (!value) return true
    return VALIDATION_PATTERNS.URL.test(value)
  },

  number: (value) => {
    if (!value) return true
    return !isNaN(value) && !isNaN(parseFloat(value))
  },

  integer: (value) => {
    if (!value) return true
    return Number.isInteger(Number(value))
  },

  minValue: (value, min) => {
    if (!value) return true
    const num = Number(value)
    return !isNaN(num) && num >= min
  },

  maxValue: (value, max) => {
    if (!value) return true
    const num = Number(value)
    return !isNaN(num) && num <= max
  },

  pattern: (value, pattern) => {
    if (!value) return true
    const regex = pattern instanceof RegExp ? pattern : new RegExp(pattern)
    return regex.test(value)
  },

  match: (value, matchValue) => {
    return value === matchValue
  },

  custom: (value, validatorFn) => {
    return validatorFn(value)
  }
}

/**
 * Validate a single field against its rules
 */
export const validateField = (value, rules, allValues = {}) => {
  const errors = []

  for (const rule of rules) {
    const { type, value: ruleValue, message } = rule
    let isValid = true
    let errorMessage = message || DEFAULT_ERROR_MESSAGES[type]

    switch (type) {
      case VALIDATION_RULES.REQUIRED:
        isValid = validators.required(value)
        break

      case VALIDATION_RULES.MIN_LENGTH:
        isValid = validators.minLength(value, ruleValue)
        errorMessage = errorMessage.replace('{min}', ruleValue)
        break

      case VALIDATION_RULES.MAX_LENGTH:
        isValid = validators.maxLength(value, ruleValue)
        errorMessage = errorMessage.replace('{max}', ruleValue)
        break

      case VALIDATION_RULES.EMAIL:
        isValid = validators.email(value)
        break

      case VALIDATION_RULES.URL:
        isValid = validators.url(value)
        break

      case VALIDATION_RULES.NUMBER:
        isValid = validators.number(value)
        break

      case VALIDATION_RULES.INTEGER:
        isValid = validators.integer(value)
        break

      case VALIDATION_RULES.MIN_VALUE:
        isValid = validators.minValue(value, ruleValue)
        errorMessage = errorMessage.replace('{min}', ruleValue)
        break

      case VALIDATION_RULES.MAX_VALUE:
        isValid = validators.maxValue(value, ruleValue)
        errorMessage = errorMessage.replace('{max}', ruleValue)
        break

      case VALIDATION_RULES.PATTERN:
        isValid = validators.pattern(value, ruleValue)
        break

      case VALIDATION_RULES.MATCH:
        const matchValue = typeof ruleValue === 'string' ? allValues[ruleValue] : ruleValue
        isValid = validators.match(value, matchValue)
        break

      case VALIDATION_RULES.CUSTOM:
        isValid = validators.custom(value, ruleValue)
        break

      default:
        console.warn(`Unknown validation rule: ${type}`)
        continue
    }

    if (!isValid) {
      errors.push(errorMessage)
    }
  }

  return errors
}

/**
 * Validate entire form
 */
export const validateForm = (values, schema) => {
  const errors = {}
  let isValid = true

  for (const [fieldName, rules] of Object.entries(schema)) {
    const fieldErrors = validateField(values[fieldName], rules, values)
    
    if (fieldErrors.length > 0) {
      errors[fieldName] = fieldErrors
      isValid = false
    }
  }

  return { isValid, errors }
}

/**
 * Common validation rule builders
 */
export const rules = {
  required: (message) => ({
    type: VALIDATION_RULES.REQUIRED,
    message
  }),

  minLength: (min, message) => ({
    type: VALIDATION_RULES.MIN_LENGTH,
    value: min,
    message
  }),

  maxLength: (max, message) => ({
    type: VALIDATION_RULES.MAX_LENGTH,
    value: max,
    message
  }),

  email: (message) => ({
    type: VALIDATION_RULES.EMAIL,
    message
  }),

  url: (message) => ({
    type: VALIDATION_RULES.URL,
    message
  }),

  number: (message) => ({
    type: VALIDATION_RULES.NUMBER,
    message
  }),

  integer: (message) => ({
    type: VALIDATION_RULES.INTEGER,
    message
  }),

  minValue: (min, message) => ({
    type: VALIDATION_RULES.MIN_VALUE,
    value: min,
    message
  }),

  maxValue: (max, message) => ({
    type: VALIDATION_RULES.MAX_VALUE,
    value: max,
    message
  }),

  pattern: (pattern, message) => ({
    type: VALIDATION_RULES.PATTERN,
    value: pattern,
    message
  }),

  match: (field, message) => ({
    type: VALIDATION_RULES.MATCH,
    value: field,
    message
  }),

  custom: (validator, message) => ({
    type: VALIDATION_RULES.CUSTOM,
    value: validator,
    message
  })
}

/**
 * Pre-defined validation schemas for common forms
 */
export const commonSchemas = {
  apiKey: {
    client_name: [
      rules.required('Client name is required'),
      rules.minLength(2, 'Client name must be at least 2 characters'),
      rules.maxLength(255, 'Client name must be less than 255 characters')
    ],
    rate_limit: [
      rules.required('Rate limit is required'),
      rules.integer('Rate limit must be a whole number'),
      rules.minValue(1, 'Rate limit must be at least 1'),
      rules.maxValue(1000000, 'Rate limit cannot exceed 1,000,000')
    ]
  },

  rateLimit: {
    path: [
      rules.required('Path is required'),
      rules.pattern(/^\/.*/, 'Path must start with /')
    ],
    limit_per_second: [
      rules.required('Limit per second is required'),
      rules.integer('Must be a whole number'),
      rules.minValue(1, 'Must be at least 1')
    ],
    burst_capacity: [
      rules.required('Burst capacity is required'),
      rules.integer('Must be a whole number'),
      rules.minValue(1, 'Must be at least 1')
    ]
  },

  search: {
    query: [
      rules.minLength(2, 'Search query must be at least 2 characters'),
      rules.maxLength(100, 'Search query must be less than 100 characters')
    ]
  }
}

import React from 'react'

/**
 * Real-time validation hook
 */
export const useFormValidation = (initialValues, schema) => {
  const [values, setValues] = React.useState(initialValues)
  const [errors, setErrors] = React.useState({})
  const [touched, setTouched] = React.useState({})
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const validateSingleField = (name, value) => {
    if (schema[name]) {
      const fieldErrors = validateField(value, schema[name], values)
      setErrors(prev => ({
        ...prev,
        [name]: fieldErrors.length > 0 ? fieldErrors : undefined
      }))
      return fieldErrors.length === 0
    }
    return true
  }

  const setValue = (name, value) => {
    setValues(prev => ({ ...prev, [name]: value }))
    
    // Validate field if it has been touched
    if (touched[name]) {
      validateSingleField(name, value)
    }
  }

  const setFieldTouched = (name, isTouched = true) => {
    setTouched(prev => ({ ...prev, [name]: isTouched }))
    
    // Validate field when it becomes touched
    if (isTouched) {
      validateSingleField(name, values[name])
    }
  }

  const validateAll = () => {
    const { isValid, errors: allErrors } = validateForm(values, schema)
    setErrors(allErrors)
    
    // Mark all fields as touched
    const allTouched = {}
    Object.keys(schema).forEach(key => {
      allTouched[key] = true
    })
    setTouched(allTouched)
    
    return isValid
  }

  const reset = (newValues = initialValues) => {
    setValues(newValues)
    setErrors({})
    setTouched({})
    setIsSubmitting(false)
  }

  const handleSubmit = async (onSubmit) => {
    setIsSubmitting(true)
    
    try {
      const isValid = validateAll()
      
      if (isValid) {
        await onSubmit(values)
      }
    } catch (error) {
      console.error('Form submission error:', error)
      throw error
    } finally {
      setIsSubmitting(false)
    }
  }

  return {
    values,
    errors,
    touched,
    isSubmitting,
    setValue,
    setFieldTouched,
    validateAll,
    reset,
    handleSubmit,
    isValid: Object.keys(errors).length === 0
  }
}