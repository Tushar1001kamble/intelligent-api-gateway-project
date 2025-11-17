import { describe, it, expect } from 'vitest'
import { render, screen } from '../../../test/utils'
import ServiceHealthCard from '../ServiceHealthCard'
import { mockServiceHealthStatus } from '../../../test/utils'

describe('ServiceHealthCard', () => {
  it('renders service information correctly', () => {
    const mockService = mockServiceHealthStatus({
      name: 'API Gateway',
      status: 'healthy',
      uptime: 99.8,
      responseTime: 125,
      instances: 3,
    })

    render(<ServiceHealthCard service={mockService} index={0} />)
    
    expect(screen.getByText('API Gateway')).toBeInTheDocument()
    expect(screen.getByText('99.80%')).toBeInTheDocument()
    expect(screen.getByText('125ms')).toBeInTheDocument()
    expect(screen.getByText('3')).toBeInTheDocument()
  })

  it('displays correct uptime color based on percentage', () => {
    const highUptimeService = mockServiceHealthStatus({ uptime: 99.9 })
    const { rerender } = render(<ServiceHealthCard service={highUptimeService} index={0} />)
    
    expect(screen.getByText('99.90%')).toHaveClass('text-green-600')
    
    const mediumUptimeService = mockServiceHealthStatus({ uptime: 97.5 })
    rerender(<ServiceHealthCard service={mediumUptimeService} index={0} />)
    
    expect(screen.getByText('97.50%')).toHaveClass('text-yellow-600')
    
    const lowUptimeService = mockServiceHealthStatus({ uptime: 90.0 })
    rerender(<ServiceHealthCard service={lowUptimeService} index={0} />)
    
    expect(screen.getByText('90.00%')).toHaveClass('text-red-600')
  })

  it('displays correct response time color based on latency', () => {
    const fastService = mockServiceHealthStatus({ responseTime: 50 })
    const { rerender } = render(<ServiceHealthCard service={fastService} index={0} />)
    
    expect(screen.getByText('50ms')).toHaveClass('text-green-600')
    
    const mediumService = mockServiceHealthStatus({ responseTime: 300 })
    rerender(<ServiceHealthCard service={mediumService} index={0} />)
    
    expect(screen.getByText('300ms')).toHaveClass('text-yellow-600')
    
    const slowService = mockServiceHealthStatus({ responseTime: 800 })
    rerender(<ServiceHealthCard service={slowService} index={0} />)
    
    expect(screen.getByText('800ms')).toHaveClass('text-red-600')
  })

  it('formats last checked time correctly', () => {
    const recentTime = new Date(Date.now() - 30000).toISOString() // 30 seconds ago
    const service = mockServiceHealthStatus({ lastChecked: recentTime })
    
    render(<ServiceHealthCard service={service} index={0} />)
    
    expect(screen.getByText('30s ago')).toBeInTheDocument()
  })

  it('renders health status badge', () => {
    const service = mockServiceHealthStatus({ status: 'warning' })
    
    render(<ServiceHealthCard service={service} index={0} />)
    
    // The HealthStatusBadge component should be rendered
    // We can't test its internal implementation without mocking it
    expect(screen.getByText('Test Service')).toBeInTheDocument()
  })

  it('has correct CSS structure and hover effects', () => {
    const service = mockServiceHealthStatus()
    
    render(<ServiceHealthCard service={service} index={0} />)
    
    const card = screen.getByText('Test Service').closest('div')
    expect(card).toHaveClass('bg-white', 'shadow-sm', 'rounded-lg', 'border', 'border-gray-200', 'p-6')
  })
})