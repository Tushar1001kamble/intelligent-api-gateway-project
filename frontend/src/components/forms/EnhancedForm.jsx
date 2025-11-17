import React, { useState, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Button from '../shared/Button'
import AlertBox from '../shared/AlertBox'
import { useFormValidation } from '../../utils/validation'
import { useErrorContext } from '../../contexts/ErrorContext'
import { useLoadingContext } from '../../contexts/LoadingContext'

const EnhancedForm = ({
  children,
  validationSchema = {},
  initialValues = {},
  onSubmit,
  onValidationError,
  submitText = 'Submit',
  submitButtonProps = {},
  showSubmitButton = true,
  validateOnChange = true,
  validateOnBlur = true,
  autoSave = false,
  autoSaveDelay = 2000,
  className = '',
  formId,
  ...formProps
}) => {
  const formRef = useRef(null)
  const autoSaveTimeoutRef = useRef(null)
  const [submitAttempts, setSubmitAttempts] = useState(0)
  const [lastSaveTime, setLastSaveTime] = useState(null)
  const [isDirty, setIsDirty] = useState(false)

  const { handleError } = useErrorContext()
  const { executeWithLoading, isLoading } = useLoadingContext()

  const {
    values,
    errors,
    touched,
    isSubmitting,
    setValue,
    setFieldTouched,
    validateAll,
    reset,
    handleSubmit: formHandleSubmit,
    isValid
  } = useFormValidation(initialValues, validationSchema)

  // Auto-save functionality
  const performAutoSave = useCallback(async () => {
    if (!autoSave || !isDirty || !isValid) return

    try {
      await executeWithLoading(
        `autosave-${formId}`,
        async () => {
          if (onSubmit) {
            await onSubmit(values, { isAutoSave: true })
          }
        },
        { message: 'Auto-saving...', showGlobal: false }
      )
      
      setLastSaveTime(new Date())
      setIsDirty(false)
    } catch (error) {
      // Don't show error toast for auto-save failures
      console.warn('Auto-save failed:', error)
    }
  }, [autoSave, isDirty, isValid, values, onSubmit, executeWithLoading, formId])

  // Handle field changes with auto-save
  const handleFieldChange = useCallback((name, value) => {
    setValue(name, value)
    setIsDirty(true)

    // Clear auto-save timeout and set new one
    if (autoSaveTimeoutRef.current) {
      clearTimeout(autoSaveTimeoutRef.current)
    }

    if (autoSave) {
      autoSaveTimeoutRef.current = setTimeout(performAutoSave, autoSaveDelay)
    }
  }, [setValue, autoSave, performAutoSave, autoSaveDelay])

  // Enhanced form submission
  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitAttempts(prev => prev + 1)

    try {
      await formHandleSubmit(async (formValues) => {
        await executeWithLoading(
          `submit-${formId}`,
          async () => {
            const result = await onSubmit(formValues, { 
              isAutoSave: false,
              submitAttempt: submitAttempts + 1
            })
            
            // Reset form state on successful submission
            if (result !== false) {
              setIsDirty(false)
              setSubmitAttempts(0)
              setLastSaveTime(new Date())
            }
            
            return result
          },
          { message: 'Submitting form...', showGlobal: false }
        )
      })
    } catch (error) {
      handleError(error, {
        context: 'form_submission',
        formId,
        submitAttempt: submitAttempts + 1,
        formValues: values
      })
    }
  }

  // Handle validation errors
  const handleValidationErrors = useCallback((validationErrors) => {
    if (onValidationError) {
      onValidationError(validationErrors)
    }

    // Focus first field with error
    const firstErrorField = Object.keys(validationErrors)[0]
    if (firstErrorField && formRef.current) {
      const fieldElement = formRef.current.querySelector(`[name="${firstErrorField}"]`)
      if (fieldElement) {
        fieldElement.focus()
      }
    }
  }, [onValidationError])

  // Reset form with confirmation if dirty
  const handleReset = useCallback(() => {
    if (isDirty) {
      const confirmed = window.confirm('You have unsaved changes. Are you sure you want to reset the form?')
      if (!confirmed) return
    }

    reset()
    setIsDirty(false)
    setSubmitAttempts(0)
    setLastSaveTime(null)

    // Clear auto-save timeout
    if (autoSaveTimeoutRef.current) {
      clearTimeout(autoSaveTimeoutRef.current)
    }
  }, [isDirty, reset])

  // Cleanup auto-save timeout on unmount
  React.useEffect(() => {
    return () => {
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current)
      }
    }
  }, [])

  // Enhanced children with form context
  const enhancedChildren = React.Children.map(children, (child) => {
    if (!React.isValidElement(child)) return child

    // Check if child is a form field component
    const isFormField = child.props.name && (
      child.type.displayName === 'ValidatedInput' ||
      child.type.displayName === 'EnhancedInput' ||
      child.props.onChange ||
      child.props.value !== undefined
    )

    if (isFormField) {
      const { name } = child.props
      return React.cloneElement(child, {
        value: values[name] || '',
        onChange: (e) => {
          const value = e.target ? e.target.value : e
          handleFieldChange(name, value)
          child.props.onChange?.(e)
        },
        onBlur: (e) => {
          const value = e.target ? e.target.value : e
          setFieldTouched(name, true)
          child.props.onBlur?.(e)
        },
        error: errors[name]?.[0],
        errors: errors[name],
        touched: touched[name],
        validationRules: validationSchema[name] || [],
        disabled: child.props.disabled || isLoading(`submit-${formId}`),
        'aria-invalid': !!errors[name],
        'aria-describedby': errors[name] ? `${name}-error` : undefined
      })
    }

    return child
  })

  const isFormLoading = isLoading(`submit-${formId}`) || isLoading(`autosave-${formId}`)

  return (
    <form
      {...formProps}
      ref={formRef}
      onSubmit={handleSubmit}
      className={`space-y-4 ${className}`}
      noValidate
      aria-label={formProps['aria-label'] || 'Form'}
    >
      {/* Form status indicators */}
      <div className="flex items-center justify-between text-sm text-gray-500">
        <div className="flex items-center space-x-4">
          {isDirty && (
            <span className="flex items-center text-amber-600">
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
              Unsaved changes
            </span>
          )}
          
          {lastSaveTime && (
            <span className="text-green-600">
              Last saved: {lastSaveTime.toLocaleTimeString()}
            </span>
          )}
          
          {isLoading(`autosave-${formId}`) && (
            <span className="flex items-center text-blue-600">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                className="w-4 h-4 mr-1"
              >
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              </motion.div>
              Auto-saving...
            </span>
          )}
        </div>

        {submitAttempts > 0 && (
          <span className="text-gray-400">
            Attempt {submitAttempts}
          </span>
        )}
      </div>

      {/* Form validation summary */}
      <AnimatePresence>
        {Object.keys(errors).length > 0 && submitAttempts > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <AlertBox
              type="error"
              message={`Please fix ${Object.keys(errors).length} error${Object.keys(errors).length > 1 ? 's' : ''} before submitting.`}
              showIcon={true}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Form fields */}
      <div className="space-y-4">
        {enhancedChildren}
      </div>

      {/* Submit button */}
      {showSubmitButton && (
        <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200">
          <Button
            type="button"
            variant="secondary"
            onClick={handleReset}
            disabled={isFormLoading}
          >
            Reset
          </Button>
          <Button
            type="submit"
            loading={isLoading(`submit-${formId}`)}
            disabled={isFormLoading || (!isValid && submitAttempts > 0)}
            {...submitButtonProps}
          >
            {submitText}
          </Button>
        </div>
      )}

      {/* Accessibility improvements */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {isFormLoading && 'Form is being processed'}
        {Object.keys(errors).length > 0 && `Form has ${Object.keys(errors).length} validation errors`}
      </div>
    </form>
  )
}

export default EnhancedForm