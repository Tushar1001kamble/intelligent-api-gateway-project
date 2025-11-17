import { useEffect, useState } from 'react'
import { useRealTimeContext } from '@/contexts/RealTimeContext'

export function useRealTimeData<T>(channel: string, initialData?: T) {
  const { subscribe, unsubscribe, isConnected } = useRealTimeContext()
  const [data, setData] = useState<T | undefined>(initialData)
  const [lastUpdate, setLastUpdate] = useState<string | null>(null)

  useEffect(() => {
    const handleData = (newData: T) => {
      setData(newData)
      setLastUpdate(new Date().toISOString())
    }

    subscribe(channel, handleData)

    return () => {
      unsubscribe(channel)
    }
  }, [channel, subscribe, unsubscribe])

  return {
    data,
    lastUpdate,
    isConnected,
    isStale: !isConnected || (lastUpdate && Date.now() - new Date(lastUpdate).getTime() > 30000)
  }
}