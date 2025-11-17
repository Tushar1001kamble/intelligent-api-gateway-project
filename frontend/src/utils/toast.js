import toast from 'react-hot-toast'

export const showToast = {
  success: (message) => toast.success(message),
  error: (message) => toast.error(message),
  info: (message) => toast(message, { icon: 'ℹ️' }),
  loading: (message) => toast.loading(message),
  promise: (promise, messages) => toast.promise(promise, messages)
}

export default showToast