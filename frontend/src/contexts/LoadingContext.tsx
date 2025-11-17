import React, { createContext, useContext, useState } from 'react'
import { LoadingContextType } from '@/types'

// Create context
const LoadingContext = createContext<LoadingContextType | undefined>(undefined)

// Loading provider component
interface LoadingProviderProps {
  children: React.ReactNode;
}

export const LoadingProvider: React.FC<LoadingProviderProps> = ({ children }) => {
  const [isLoading, setIsLoading] = useState(false)
  const [loadingMessage, setLoadingMessage] = useState<string>('')

  const setLoading = (loading: boolean) => {
    setIsLoading(loading)
  }

  const value: LoadingContextType = {
    isLoading,
    setLoading,
    loadingMessage,
    setLoadingMessage
  }

  return (
    <LoadingContext.Provider value={value}>
      {children}
    </LoadingContext.Provider>
  )
}

// Hook to use loading context
export const useLoadingContext = (): LoadingContextType => {
  const context = useContext(LoadingContext)
  if (!context) {
    throw new Error('useLoadingContext must be used within a LoadingProvider')
  }
  return context
}

export default LoadingContext