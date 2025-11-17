import React from 'react'
import { render, RenderOptions } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

// Create a custom render function that includes providers
const AllTheProviders: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  })

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        {children}
      </BrowserRouter>
    </QueryClientProvider>
  )
}

const customRender = (
  ui: React.ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>
) => render(ui, { wrapper: AllTheProviders, ...options })

export * from '@testing-library/react'
export { customRender as render }

// Mock data generators
export const mockServiceHealthStatus = (overrides = {}) => ({
  name: 'Test Service',
  status: 'healthy' as const,
  uptime: 99.5,
  responseTime: 150,
  instances: 2,
  lastChecked: new Date().toISOString(),
  ...overrides,
})

export const mockGatewayRequest = (overrides = {}) => ({
  timestamp: new Date().toISOString(),
  ip: '192.168.1.1',
  userId: 'user-123',
  route: '/api/test',
  method: 'GET',
  status: 200,
  latency: 100,
  userAgent: 'Mozilla/5.0',
  requestId: 'req-123',
  ...overrides,
})

export const mockPredictionData = (overrides = {}) => ({
  windowStart: new Date().toISOString(),
  windowEnd: new Date(Date.now() + 300000).toISOString(),
  service: 'test-service',
  predictedRps: 100,
  confidence: 0.85,
  scaleFlag: false,
  newRateLimit: 120,
  ...overrides,
})

export const mockRateLimitConfig = (overrides = {}) => ({
  service: 'test-service',
  ipLimit: 60,
  userLimit: 120,
  windowSize: '1m',
  lastUpdated: new Date().toISOString(),
  ...overrides,
})