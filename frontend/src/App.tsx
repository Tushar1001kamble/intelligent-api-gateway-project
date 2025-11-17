import React, { Suspense, lazy } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { Toaster } from 'react-hot-toast'
import { ErrorBoundary } from './components/ErrorBoundary'
import { RealTimeProvider } from './contexts/RealTimeContext'
import { ErrorProvider } from './contexts/ErrorContext'
import { LoadingProvider } from './contexts/LoadingContext'
import { SelectedApiProvider } from './contexts/SelectedApiContext'
import { AuthProvider } from './contexts/AuthContext'
import GlobalErrorHandler from './components/ErrorBoundary/GlobalErrorHandler'
import Layout from './components/Layout/Layout'
import NetworkStatus from './components/shared/NetworkStatus'
import LoadingIndicator from './components/shared/LoadingIndicator'
import LoadingSpinner from './components/shared/LoadingSpinner'
import ProtectedRoute from './components/auth/ProtectedRoute'

// Lazy load pages for code splitting and better performance
const Login = lazy(() => import('./pages/Login'))
const Register = lazy(() => import('./pages/Register'))
const Overview = lazy(() => import('./pages/Overview'))
const Logs = lazy(() => import('./pages/Logs'))
const RateLimiting = lazy(() => import('./pages/RateLimiting'))
const Traffic = lazy(() => import('./pages/Traffic'))
const Predictions = lazy(() => import('./pages/Predictions'))
const ServiceHealth = lazy(() => import('./pages/ServiceHealth'))

const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <ErrorProvider>
        <LoadingProvider>
          <AuthProvider>
            <SelectedApiProvider>
              <div className="App">
                <Routes>
                  {/* Public Routes */}
                  <Route path="/login" element={
                    <Suspense fallback={<LoadingSpinner />}>
                      <Login />
                    </Suspense>
                  } />
                  <Route path="/register" element={
                    <Suspense fallback={<LoadingSpinner />}>
                      <Register />
                    </Suspense>
                  } />

                  {/* Protected Routes */}
                  <Route path="/" element={
                    <ProtectedRoute>
                      <RealTimeProvider>
                        <Layout />
                      </RealTimeProvider>
                    </ProtectedRoute>
                  }>
                    <Route index element={<Navigate to="/overview" replace />} />

                    <Route path="overview" element={
                      <Suspense fallback={<LoadingSpinner />}>
                        <AnimatePresence mode="wait">
                          <Overview key="overview" />
                        </AnimatePresence>
                      </Suspense>
                    } />
                    <Route path="rate-limiting" element={
                      <Suspense fallback={<LoadingSpinner />}>
                        <AnimatePresence mode="wait">
                          <RateLimiting key="rate-limiting" />
                        </AnimatePresence>
                      </Suspense>
                    } />
                    <Route path="traffic" element={
                      <Suspense fallback={<LoadingSpinner />}>
                        <AnimatePresence mode="wait">
                          <Traffic key="traffic" />
                        </AnimatePresence>
                      </Suspense>
                    } />
                    <Route path="logs" element={
                      <Suspense fallback={<LoadingSpinner />}>
                        <AnimatePresence mode="wait">
                          <Logs key="logs" />
                        </AnimatePresence>
                      </Suspense>
                    } />
                    <Route path="predictions" element={
                      <Suspense fallback={<LoadingSpinner />}>
                        <AnimatePresence mode="wait">
                          <Predictions key="predictions" />
                        </AnimatePresence>
                      </Suspense>
                    } />
                    <Route path="service-health" element={
                      <Suspense fallback={<LoadingSpinner />}>
                        <AnimatePresence mode="wait">
                          <ServiceHealth key="service-health" />
                        </AnimatePresence>
                      </Suspense>
                    } />
                  </Route>

                  {/* Catch all route */}
                  <Route path="*" element={<Navigate to="/overview" replace />} />
                </Routes>
                
                {/* Global components */}
                <NetworkStatus showOfflineAlert={true} />
                <GlobalErrorHandler />
                <LoadingIndicator overlay={true} />
                <Toaster />
              </div>
            </SelectedApiProvider>
          </AuthProvider>
        </LoadingProvider>
      </ErrorProvider>
    </ErrorBoundary>
  )
}

export default App