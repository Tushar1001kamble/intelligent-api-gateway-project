import React, { useState } from 'react'
import { GlobalRateLimitUpdateRequest } from '../../types'
import Button from '../shared/Button'
import LoadingSpinner from '../shared/LoadingSpinner'

interface RateLimitAdjustmentCardProps {
  currentIpLimit: number
  currentUserLimit: number
  updating: boolean
  onUpdateGlobalRateLimit: (request: GlobalRateLimitUpdateRequest) => Promise<void>
  onRollback: (type: 'ip' | 'user') => Promise<void>
}

const RateLimitAdjustmentCard: React.FC<RateLimitAdjustmentCardProps> = ({
  currentIpLimit,
  currentUserLimit,
  updating,
  onUpdateGlobalRateLimit,
  onRollback
}) => {
  const [ipLimit, setIpLimit] = useState(currentIpLimit.toString())
  const [userLimit, setUserLimit] = useState(currentUserLimit.toString())
  const [error, setError] = useState<string | null>(null)

  // Update local state when props change
  React.useEffect(() => {
    setIpLimit(currentIpLimit.toString())
    setUserLimit(currentUserLimit.toString())
  }, [currentIpLimit, currentUserLimit])

  const validateLimit = (value: string): number | null => {
    const num = parseInt(value, 10)
    if (isNaN(num) || num <= 0 || num > 10000) {
      return null
    }
    return num
  }

  const handleUpdateIpLimit = async () => {
    const newLimit = validateLimit(ipLimit)
    if (!newLimit) {
      setError('IP limit must be a positive number between 1 and 10,000')
      return
    }

    if (newLimit === currentIpLimit) {
      setError('New limit must be different from current limit')
      return
    }

    try {
      setError(null)
      await onUpdateGlobalRateLimit({ type: 'ip', newLimit })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update IP limit')
    }
  }

  const handleUpdateUserLimit = async () => {
    const newLimit = validateLimit(userLimit)
    if (!newLimit) {
      setError('User limit must be a positive number between 1 and 10,000')
      return
    }

    if (newLimit === currentUserLimit) {
      setError('New limit must be different from current limit')
      return
    }

    try {
      setError(null)
      await onUpdateGlobalRateLimit({ type: 'user', newLimit })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update user limit')
    }
  }

  const handleRollbackIp = async () => {
    try {
      setError(null)
      await onRollback('ip')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to rollback IP limit')
    }
  }

  const handleRollbackUser = async () => {
    try {
      setError(null)
      await onRollback('user')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to rollback user limit')
    }
  }

  return (
    <div className="bg-white shadow rounded-lg p-6">
      <h3 className="text-lg font-medium text-gray-900 mb-4">Adjust Rate Limits</h3>
      
      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
          <p className="text-sm text-red-600">{error}</p>
        </div>
      )}

      <div className="space-y-6">
        {/* IP Rate Limit Adjustment */}
        <div className="border border-gray-200 rounded-lg p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h4 className="font-medium text-gray-900">IP Rate Limit</h4>
              <p className="text-sm text-gray-500">Current: {currentIpLimit} req/min</p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleRollbackIp}
              disabled={updating}
            >
              Rollback
            </Button>
          </div>
          
          <div className="flex items-center space-x-3">
            <div className="flex-1">
              <label htmlFor="ip-limit" className="block text-sm font-medium text-gray-700 mb-1">
                New IP Limit (req/min)
              </label>
              <input
                id="ip-limit"
                type="number"
                min="1"
                max="10000"
                value={ipLimit}
                onChange={(e) => setIpLimit(e.target.value)}
                disabled={updating}
                className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm disabled:bg-gray-100"
                placeholder="Enter new IP limit"
              />
            </div>
            <Button
              variant="primary"
              onClick={handleUpdateIpLimit}
              disabled={updating || ipLimit === currentIpLimit.toString()}
              loading={updating}
            >
              Update IP Limit
            </Button>
          </div>
        </div>

        {/* User Rate Limit Adjustment */}
        <div className="border border-gray-200 rounded-lg p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h4 className="font-medium text-gray-900">User Rate Limit</h4>
              <p className="text-sm text-gray-500">Current: {currentUserLimit} req/min</p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleRollbackUser}
              disabled={updating}
            >
              Rollback
            </Button>
          </div>
          
          <div className="flex items-center space-x-3">
            <div className="flex-1">
              <label htmlFor="user-limit" className="block text-sm font-medium text-gray-700 mb-1">
                New User Limit (req/min)
              </label>
              <input
                id="user-limit"
                type="number"
                min="1"
                max="10000"
                value={userLimit}
                onChange={(e) => setUserLimit(e.target.value)}
                disabled={updating}
                className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm disabled:bg-gray-100"
                placeholder="Enter new user limit"
              />
            </div>
            <Button
              variant="primary"
              onClick={handleUpdateUserLimit}
              disabled={updating || userLimit === currentUserLimit.toString()}
              loading={updating}
            >
              Update User Limit
            </Button>
          </div>
        </div>
      </div>

      {updating && (
        <div className="mt-4 flex items-center justify-center">
          <LoadingSpinner size="sm" />
          <span className="ml-2 text-sm text-gray-600">Updating rate limits...</span>
        </div>
      )}
    </div>
  )
}

export default RateLimitAdjustmentCard