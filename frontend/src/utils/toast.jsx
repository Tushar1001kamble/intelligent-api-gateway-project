import toast from 'react-hot-toast'

// Custom toast configurations with animations
const toastConfig = {
  duration: 4000,
  position: 'top-right',
  style: {
    borderRadius: '8px',
    background: '#363636',
    color: '#fff',
    fontSize: '14px',
    fontWeight: '500',
    padding: '12px 16px',
    boxShadow: '0 10px 25px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
  },
  success: {
    duration: 3000,
    iconTheme: {
      primary: '#22c55e',
      secondary: '#fff',
    },
    style: {
      background: '#f0fdf4',
      color: '#166534',
      border: '1px solid #bbf7d0',
    },
  },
  error: {
    duration: 5000,
    iconTheme: {
      primary: '#ef4444',
      secondary: '#fff',
    },
    style: {
      background: '#fef2f2',
      color: '#dc2626',
      border: '1px solid #fecaca',
    },
  },
  loading: {
    style: {
      background: '#f3f4f6',
      color: '#374151',
      border: '1px solid #d1d5db',
    },
  },
}

// Enhanced toast functions with better UX
export const showToast = {
  success: (message, options = {}) => {
    return toast.success(message, {
      ...toastConfig.success,
      ...options,
    })
  },

  error: (message, options = {}) => {
    return toast.error(message, {
      ...toastConfig.error,
      ...options,
    })
  },

  loading: (message, options = {}) => {
    return toast.loading(message, {
      ...toastConfig.loading,
      ...options,
    })
  },

  info: (message, options = {}) => {
    return toast(message, {
      ...toastConfig,
      icon: 'ℹ️',
      style: {
        ...toastConfig.style,
        background: '#eff6ff',
        color: '#1d4ed8',
        border: '1px solid #bfdbfe',
      },
      ...options,
    })
  },

  warning: (message, options = {}) => {
    return toast(message, {
      ...toastConfig,
      icon: '⚠️',
      style: {
        ...toastConfig.style,
        background: '#fffbeb',
        color: '#d97706',
        border: '1px solid #fed7aa',
      },
      ...options,
    })
  },

  // Promise-based toast for async operations
  promise: (promise, messages, options = {}) => {
    return toast.promise(
      promise,
      {
        loading: messages.loading || 'Loading...',
        success: messages.success || 'Success!',
        error: messages.error || 'Something went wrong',
      },
      {
        ...toastConfig,
        ...options,
      }
    )
  },

  // Custom toast with action button
  action: (message, actionText, actionHandler, options = {}) => {
    return toast.custom(
      (t) => (
        <div
          className={`${
            t.visible ? 'animate-enter' : 'animate-leave'
          } max-w-md w-full bg-white shadow-lg rounded-lg pointer-events-auto flex ring-1 ring-black ring-opacity-5`}
        >
          <div className="flex-1 w-0 p-4">
            <div className="flex items-start">
              <div className="ml-3 flex-1">
                <p className="text-sm font-medium text-gray-900">{message}</p>
              </div>
            </div>
          </div>
          <div className="flex border-l border-gray-200">
            <button
              onClick={() => {
                actionHandler()
                toast.dismiss(t.id)
              }}
              className="w-full border border-transparent rounded-none rounded-r-lg p-4 flex items-center justify-center text-sm font-medium text-blue-600 hover:text-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {actionText}
            </button>
          </div>
          <div className="flex border-l border-gray-200">
            <button
              onClick={() => toast.dismiss(t.id)}
              className="w-full border border-transparent rounded-none rounded-r-lg p-4 flex items-center justify-center text-sm font-medium text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-gray-500"
            >
              ✕
            </button>
          </div>
        </div>
      ),
      {
        duration: 6000,
        ...options,
      }
    )
  },

  // Dismiss specific toast
  dismiss: (toastId) => {
    toast.dismiss(toastId)
  },

  // Dismiss all toasts
  dismissAll: () => {
    toast.dismiss()
  },
}

// Utility functions for common use cases
export const apiToast = {
  // For API success responses
  success: (message = 'Operation completed successfully') => {
    showToast.success(message)
  },

  // For API error responses
  error: (error) => {
    const message = error?.response?.data?.message || error?.message || 'An error occurred'
    showToast.error(message)
  },

  // For API loading states
  loading: (message = 'Processing...') => {
    return showToast.loading(message)
  },

  // For API promise operations
  promise: (promise, messages = {}) => {
    return showToast.promise(promise, {
      loading: messages.loading || 'Processing...',
      success: messages.success || 'Operation completed successfully',
      error: (err) => messages.error || err?.response?.data?.message || 'Operation failed',
    })
  },
}

// Form validation toasts
export const formToast = {
  validationError: (message = 'Please check your input and try again') => {
    showToast.warning(message)
  },

  saveSuccess: (message = 'Changes saved successfully') => {
    showToast.success(message)
  },

  saveError: (message = 'Failed to save changes') => {
    showToast.error(message)
  },
}

export default showToast