import React from 'react'
import { motion } from 'framer-motion'
import { pageTransition } from '../../utils/animations'

const PageTransition = ({ children, className = '', variant = 'default' }) => {
  const variants = {
    default: pageTransition,
    slide: {
      initial: { opacity: 0, x: 100 },
      animate: { opacity: 1, x: 0 },
      exit: { opacity: 0, x: -100 },
      transition: { duration: 0.3, ease: 'easeInOut' }
    },
    fade: {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0 },
      transition: { duration: 0.3 }
    },
    scale: {
      initial: { opacity: 0, scale: 0.95 },
      animate: { opacity: 1, scale: 1 },
      exit: { opacity: 0, scale: 0.95 },
      transition: { duration: 0.3 }
    }
  }

  return (
    <motion.div
      {...variants[variant]}
      className={className}
    >
      {children}
    </motion.div>
  )
}

export default PageTransition