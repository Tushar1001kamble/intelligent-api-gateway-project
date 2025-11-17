import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useLoadingContext } from '@/contexts/LoadingContext'
import LoadingSpinner from './LoadingSpinner'

interface LoadingIndicatorProps {
  overlay?: boolean;
}

const LoadingIndicator: React.FC<LoadingIndicatorProps> = ({ overlay = false }) => {
  const { isLoading, loadingMessage } = useLoadingContext()

  if (!isLoading) {
    return null
  }

  const content = (
    <div className="flex flex-col items-center justify-center space-y-4">
      <LoadingSpinner size="lg" color="blue" />
      {loadingMessage && (
        <p className="text-sm text-gray-600 font-medium">{loadingMessage}</p>
      )}
    </div>
  )

  if (overlay) {
    return (
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-white bg-opacity-80 flex items-center justify-center z-50"
        >
          {content}
        </motion.div>
      </AnimatePresence>
    )
  }

  return content
}

export default LoadingIndicator