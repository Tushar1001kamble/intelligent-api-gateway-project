import React, { createContext, useContext, useReducer, useCallback } from 'react'
import { ErrorContextType } from '@/types'

// Error context state
interface ErrorState {
  errors: string[];
  globalError: string | null;
  networkStatus: 'online' | 'offline';
}

const initialState: ErrorState = {
  errors: [],
  globalError: null,
  networkStatus: 'online'
}

// Error actions
type ErrorAction = 
  | { type: 'ADD_ERROR'; payload: string }
  | { type: 'REMOVE_ERROR'; payload: number }
  | { type: 'CLEAR_ERRORS' }
  | { type: 'SET_GLOBAL_ERROR'; payload: string | null }
  | { type: 'SET_NETWORK_STATUS'; payload: 'online' | 'offline' }

// Error reducer
const errorReducer = (state: ErrorState, action: ErrorAction): ErrorState => {
  switch (action.type) {
    case 'ADD_ERROR':
      return {
        ...state,
        errors: [...state.errors, action.payload]
      }
    
    case 'REMOVE_ERROR':
      return {
        ...state,
        errors: state.errors.filter((_, index) => index !== action.payload)
      }
    
    case 'CLEAR_ERRORS':
      return {
        ...state,
        errors: []
      }
    
    case 'SET_GLOBAL_ERROR':
      return {
        ...state,
        globalError: action.payload
      }
    
    case 'SET_NETWORK_STATUS':
      return {
        ...state,
        networkStatus: action.payload
      }
    
    default:
      return state
  }
}

// Create context
const ErrorContext = createContext<ErrorContextType | undefined>(undefined)

// Error provider component
interface ErrorProviderProps {
  children: React.ReactNode;
}

export const ErrorProvider: React.FC<ErrorProviderProps> = ({ children }) => {
  const [state, dispatch] = useReducer(errorReducer, initialState)

  // Add error to state
  const addError = useCallback((error: string) => {
    dispatch({
      type: 'ADD_ERROR',
      payload: error
    })
  }, [])

  // Remove error from state
  const removeError = useCallback((index: number) => {
    dispatch({
      type: 'REMOVE_ERROR',
      payload: index
    })
  }, [])

  // Clear all errors
  const clearErrors = useCallback(() => {
    dispatch({ type: 'CLEAR_ERRORS' })
  }, [])

  // Monitor network status
  React.useEffect(() => {
    const handleOnline = () => dispatch({ type: 'SET_NETWORK_STATUS', payload: 'online' })
    const handleOffline = () => dispatch({ type: 'SET_NETWORK_STATUS', payload: 'offline' })

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    // Set initial status
    dispatch({ 
      type: 'SET_NETWORK_STATUS', 
      payload: navigator.onLine ? 'online' : 'offline' 
    })

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  const value: ErrorContextType = {
    errors: state.errors,
    addError,
    removeError,
    clearErrors
  }

  return (
    <ErrorContext.Provider value={value}>
      {children}
    </ErrorContext.Provider>
  )
}

// Hook to use error context
export const useErrorContext = (): ErrorContextType => {
  const context = useContext(ErrorContext)
  if (!context) {
    throw new Error('useErrorContext must be used within an ErrorProvider')
  }
  return context
}

export default ErrorContext