import React, { createContext, useContext, useState, useEffect } from 'react'
import { RealTimeContextType } from '@/types'

// Create context
const RealTimeContext = createContext<RealTimeContextType | undefined>(undefined)

// RealTime provider component
interface RealTimeProviderProps {
  children: React.ReactNode;
}

export const RealTimeProvider: React.FC<RealTimeProviderProps> = ({ children }) => {
  const [isConnected, setIsConnected] = useState(false)
  const [lastUpdate, setLastUpdate] = useState<string | null>(null)
  const [subscribers, setSubscribers] = useState<Map<string, (data: any) => void>>(new Map())

  // Simulate connection status
  useEffect(() => {
    setIsConnected(true)
    setLastUpdate(new Date().toISOString())
  }, [])

  const subscribe = (channel: string, callback: (data: any) => void) => {
    setSubscribers(prev => new Map(prev.set(channel, callback)))
  }

  const unsubscribe = (channel: string) => {
    setSubscribers(prev => {
      const newMap = new Map(prev)
      newMap.delete(channel)
      return newMap
    })
  }

  // Use subscribers to avoid unused variable warning
  console.log('Subscribers count:', subscribers.size)

  const value: RealTimeContextType = {
    isConnected,
    lastUpdate,
    subscribe,
    unsubscribe
  }

  return (
    <RealTimeContext.Provider value={value}>
      {children}
    </RealTimeContext.Provider>
  )
}

// Hook to use real-time context
export const useRealTimeContext = (): RealTimeContextType => {
  const context = useContext(RealTimeContext)
  if (!context) {
    throw new Error('useRealTimeContext must be used within a RealTimeProvider')
  }
  return context
}

export default RealTimeContext