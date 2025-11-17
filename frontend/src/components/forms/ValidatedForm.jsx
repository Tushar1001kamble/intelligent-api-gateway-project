import React, { useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Button from '../shared/Button'
import AlertBox from '../shared/AlertBox'
import { validateForm } from '../../utils/validation'
import { useErrorHandler } from '../../utils/errorHandling'

const ValidatedForm = ({
  children,
  validationSchema = {},
  initialValues = {},
  onSubmit,
  onValidationError,
  submitText = 'Submit',
  submitButtonProps = {},
  showSubmitButton = true,
  validateOnChange = false,
  validateOnBlur = true,
  className = '',
  ...formProps
}) => {
  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState(null)
  const [submitSuccess, setSubmitSuccess] = useState(null)

  const { handleAsyncOperation } = useErrorHandler()

  // Validate single field
  const validateField = useCallback((name, value) => {
    if (!validationSchema[name]) return []

    const fieldErrors = validateForm({ [name]: value }, { [name]: validationSchema[name] })
    return fieldErrors.errors[name] || []
  }, [validationSchema])

  // Validate entire form
  const validateAllFields = useCallback(() => {
    const { isValid, errors: allErrors } = validateForm(values, validationSchema)
    setErrors(allErrors)
    return isValid
  }, [values, validationSchema])

  // Handle field value change
  const handleFieldChange = useCallback((name, value) => {
    setValues(prev => ({ ...prev, [name]: value }))
    setSubmitError(null) // Clear submit error when user makes changes

    // Validate on change if enabled and field has been touched
    if (validateOnChange && touched[name]) {
      const fieldErrors = validateField(name, value)
      setErrors(prev => ({
        ...prev,
        [name]: fieldErrors.length > 0 ? fieldErrors : undefined
      }))
    }
  }, [validateField, validateOnChange, touched])

  // Handle field blur
  const handleFieldBlur = useCallback((name, value) => {
    setTouched(prev => ({ ...prev, [name]: true }))

    // Validate on blur if enabled
    if (validateOnBlur) {
      const fieldErrors = validateField(name, value)
      setErrors(prev => ({
        ...prev,
        [name]: fieldErrors.length > 0 ? fieldErrors : undefined
      }))
    }
  }, [validateField, validateOnBlur])

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitError(null)
    setSubmitSuccess(null)

    // Mark all fields as touched
    const allTouched = {}
    Object.keys(validationSchema).forEach(key => {
      allTouched[key] = true
    })
    setTouched(allTouched)

    // Validate form
    const isValid = validateAllFields()

    if (!isValid) {
      if (onValidationError) {
        onValidationError(errors)
      }
      return
    }

    // Submit form
    setIsSubmitting(true)
    try {
      const result = await handleAsyncOperation(
        () => onSubmit(values),
        {
          operation: () => onSubmit(values),
          showErrorToast: false // We'll handle errors manually
        }
      )

      setSubmitSuccess('Form submitted successfully!')
      
      // Reset form if submission was successful
      if (result !== false) { // Allow onSubmit to return false to prevent reset
        setValues(initialValues)
        setErrors({})
        setTouched({})
      }
    } catch (error) {
      setSubmitError(error.message || 'An error occurred while submitting the form')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Reset form
  const resetForm = useCallback(() => {
    setValues(initialValues)
    setErrors({})
    setTouched({})
    setSubmitError(null)
    setSubmitSuccess(null)
    setIsSubmitting(false)
  }, [initialValues])

  // Clone children and inject form props
  const enhancedChildren = React.Children.map(children, (child) => {
    if (!React.isValidElement(child)) return child

    // Check if child is a form field component
    const isFormField = child.props.name && (
      child.type.displayName === 'ValidatedInput' ||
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
          handleFieldBlur(name, value)
          child.props.onBlur?.(e)
        },
        error: errors[name]?.[0], // Show first error
        errors: errors[name], // All errors
        touched: touched[name],
        validationRules: validationSchema[name] || []
      })
    }

    return child
  })

  return (
    <form
      {...formProps}
      onSubmit={handleSubmit}
      className={`space-y-4 ${className}`}
      noValidate
    >
      {/* Submit alerts */}
      <AnimatePresence>
        {submitError && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <AlertBox
              type="error"
              message={submitError}
              onClose={() => setSubmitError(null)}
            />
          </motion.div>
        )}
        
        {submitSuccess && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <AlertBox
              type="success"
              message={submitSuccess}
              onClose={() => setSubmitSuccess(null)}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Form fields */}
      {enhancedChildren}

      {/* Submit button */}
      {showSubmitButton && (
        <div className="flex justify-end space-x-3 pt-4">
          <Button
            type="button"
            variant="secondary"
            onClick={resetForm}
            disabled={isSubmitting}
          >
            Reset
          </Button>
          <Button
            type="submit"
            loading={isSubmitting}
            disabled={isSubmitting}
            {...submitButtonProps}
          >
            {submitText}
          </Button>
        </div>
      )}
    </form>
  )
}

export default ValidatedForm