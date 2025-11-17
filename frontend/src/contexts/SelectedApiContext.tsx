import React, { createContext, useContext, useState } from 'react'

interface SelectedApiContextType {
  selectedApi: string | null;
  setSelectedApi: (api: string | null) => void;
}

// Create context
const SelectedApiContext = createContext<SelectedApiContextType | undefined>(undefined)

// SelectedApi provider component
interface SelectedApiProviderProps {
  children: React.ReactNode;
}

export const SelectedApiProvider: React.FC<SelectedApiProviderProps> = ({ children }) => {
  const [selectedApi, setSelectedApi] = useState<string | null>(null)

  const value: SelectedApiContextType = {
    selectedApi,
    setSelectedApi
  }

  return (
    <SelectedApiContext.Provider value={value}>
      {children}
    </SelectedApiContext.Provider>
  )
}

// Hook to use selected API context
export const useSelectedApiContext = (): SelectedApiContextType => {
  const context = useContext(SelectedApiContext)
  if (!context) {
    throw new Error('useSelectedApiContext must be used within a SelectedApiProvider')
  }
  return context
}

export default SelectedApiContext